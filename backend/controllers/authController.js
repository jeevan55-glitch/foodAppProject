
const User = require("../models/user");
const PendingRegistration = require("../models/pendingRegistration");
const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const { promisify } = require("util");

const ErrorHandler = require("../utils/errorHandler");
const Email = require("../utils/email");
const catchAsyncErrors = require("../middlewares/catchAsyncErrors");
const sendToken = require("../utils/sendToken");
const cloudinary = require("../config/cloudinary");

// Generate a hash for OTP storage
const hashOtp = (otp) =>
    crypto.createHash("sha256").update(otp).digest("hex");


// ==========================================
// SEND PHONE OTP
// ==========================================
exports.sendPhoneOtp = catchAsyncErrors(async (req, res, next) => {
    const { phoneNumber } = req.body;

    if (!/^[0-9]{10}$/.test(phoneNumber || "")) {
        return next(new ErrorHandler("Enter a valid 10-digit phone number", 400));
    }

    const existingUser = await User.findOne({ phoneNumber });

    if (existingUser) {
        return next(new ErrorHandler("This phone number is already registered", 400));
    }

    let pending = await PendingRegistration.findOne({ phoneNumber });

    if (
        pending &&
        Date.now() - pending.updatedAt.getTime() < 60000
    ) {
        return next(
            new ErrorHandler("Please wait before requesting another OTP", 429)
        );
    }

    const otp = crypto.randomInt(100000, 1000000).toString();
    const otpExpires = new Date(Date.now() + 5 * 60 * 1000);

    if (pending) {
        pending.otpHash = hashOtp(otp);
        pending.otpExpires = otpExpires;
        pending.attempts = 0;
        pending.isVerified = false;
        pending.verifiedExpires = undefined;

        await pending.save();
    } else {
        await PendingRegistration.create({
            phoneNumber,
            otpHash: hashOtp(otp),
            otpExpires,
            attempts: 0
        });
    }

    // Development-only OTP delivery
    if (process.env.OTP_MODE === "development") {
        console.log(`[DEVELOPMENT OTP] ${phoneNumber}: ${otp}`);
    } else {
        return next(
            new ErrorHandler("SMS provider is not configured", 503)
        );
    }

    res.status(200).json({
        success: true,
        message: "OTP generated. Check the backend terminal in development mode."
    });
});


// ==========================================
// VERIFY PHONE OTP
// ==========================================
exports.verifyPhoneOtp = catchAsyncErrors(async (req, res, next) => {
    const { phoneNumber, otp } = req.body;

    if (!phoneNumber || !/^[0-9]{10}$/.test(phoneNumber)) {
        return next(new ErrorHandler("Enter a valid phone number", 400));
    }

    if (!/^[0-9]{6}$/.test(otp || "")) {
        return next(new ErrorHandler("Enter a valid six-digit OTP", 400));
    }

    const pending = await PendingRegistration.findOne({ phoneNumber });

    if (!pending) {
        return next(new ErrorHandler("Request a new OTP", 400));
    }

    if (pending.isVerified && pending.verifiedExpires > Date.now()) {
        return res.status(200).json({
            success: true,
            message: "Phone number already verified"
        });
    }

    if (pending.otpExpires < Date.now()) {
        await PendingRegistration.deleteOne({ _id: pending._id });

        return next(
            new ErrorHandler("OTP has expired. Request a new one", 400)
        );
    }

    if (pending.attempts >= 5) {
        await PendingRegistration.deleteOne({ _id: pending._id });

        return next(
            new ErrorHandler("Too many incorrect attempts. Request a new OTP", 429)
        );
    }

    if (hashOtp(otp) !== pending.otpHash) {
        pending.attempts += 1;
        await pending.save();

        return next(new ErrorHandler("Incorrect OTP", 400));
    }

    const verifiedExpires = new Date(Date.now() + 10 * 60 * 1000);

    pending.isVerified = true;
    pending.verifiedExpires = verifiedExpires;
    pending.otpExpires = verifiedExpires;

    await pending.save();

    res.status(200).json({
        success: true,
        message: "Phone number verified successfully"
    });
});


// ==========================================
// REGISTER USER
// ==========================================
exports.signup = catchAsyncErrors(async (req, res, next) => {
    const {
        name,
        email,
        password,
        passwordConfirm,
        phoneNumber
    } = req.body;

    if (!name || !email || !password || !passwordConfirm || !phoneNumber) {
        return next(new ErrorHandler("Please provide all required details", 400));
    }

    if (password !== passwordConfirm) {
        return next(new ErrorHandler("Passwords do not match", 400));
    }

    if (!/^[0-9]{10}$/.test(phoneNumber)) {
        return next(new ErrorHandler("Enter a valid 10-digit phone number", 400));
    }

    const pending = await PendingRegistration.findOne({
        phoneNumber,
        isVerified: true,
        verifiedExpires: { $gt: Date.now() }
    });

    if (!pending) {
        return next(
            new ErrorHandler("Please verify your phone number before registering", 400)
        );
    }

    const existingUser = await User.findOne({
        $or: [
            { email: email.toLowerCase().trim() },
            { phoneNumber }
        ]
    });

    if (existingUser) {
        return next(new ErrorHandler("Email or phone number is already registered", 400));
    }

    let avatar = {
        public_id: "default",
        url: "/images/images.png"
    };

    if (req.body.avatar && req.body.avatar !== "/images/images.png") {
        const result = await cloudinary.uploader.upload(req.body.avatar, {
            folder: "avatars",
            width: 150,
            crop: "scale"
        });

        avatar = {
            public_id: result.public_id,
            url: result.secure_url
        };
    }

    await User.create({
        name,
        email: email.toLowerCase().trim(),
        password,
        passwordConfirm,
        phoneNumber,
        isPhoneVerified: true,
        avatar
    });

    await PendingRegistration.deleteOne({ _id: pending._id });

    res.status(201).json({
        success: true,
        message: "Registration successful. Please log in."
    });
});


// ==========================================
// LOGIN
// ==========================================
exports.login = catchAsyncErrors(async (req, res, next) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return next(new ErrorHandler("Please enter email and password", 400));
    }

    const user = await User.findOne({
        email: email.toLowerCase().trim()
    }).select("+password");

    if (!user) {
        return next(new ErrorHandler("Invalid Email or Password", 401));
    }

    const isPasswordMatched = await user.correctPassword(password, user.password);

    if (!isPasswordMatched) {
        return next(new ErrorHandler("Invalid Email or Password", 401));
    }

    if (user.isPhoneVerified !== true) {
        return next(new ErrorHandler("Please verify your phone number first", 403));
    }

    sendToken(user, 200, res);
});


// ==========================================
// PROTECT ROUTE - AUTHENTICATION MIDDLEWARE
// ==========================================
exports.protect = catchAsyncErrors(async (req, res, next) => {
    console.log("AUTH MIDDLEWARE STARTED");

    let token;

    if (
        req.headers.authorization &&
        req.headers.authorization.startsWith("Bearer ")
    ) {
        token = req.headers.authorization.split(" ")[1];
        console.log("AUTHORIZATION HEADER TOKEN FOUND");
    } else if (req.cookies && req.cookies.jwt) {
        token = req.cookies.jwt;
        console.log("JWT COOKIE FOUND");
    }

    if (!token) {
        console.log("AUTH FAILED: NO TOKEN");

        return next(
            new ErrorHandler("You are not logged in. Please log in to get access.", 401)
        );
    }

    if (!process.env.JWT_SECRET) {
        console.error("AUTH ERROR: JWT_SECRET IS NOT CONFIGURED");

        return next(
            new ErrorHandler("Authentication configuration error", 500)
        );
    }

    console.log("VERIFYING JWT...");

    const decoded = await promisify(jwt.verify)(
        token,
        process.env.JWT_SECRET
    );

    console.log("JWT VERIFIED");

    console.log("LOOKING UP USER IN DATABASE...");

    const currentUser = await User.findById(decoded.id);

    console.log("USER DATABASE LOOKUP FINISHED");

    if (!currentUser) {
        return next(
            new ErrorHandler("User no longer exists. Please log in again.", 401)
        );
    }

    if (currentUser.changedPasswordAfter(decoded.iat)) {
        return next(
            new ErrorHandler("Password recently changed. Please log in again.", 401)
        );
    }

    req.user = currentUser;

    console.log("AUTHENTICATION SUCCESSFUL");

    next();
});


// ==========================================
// GET USER PROFILE
// ==========================================
exports.getUserProfile = catchAsyncErrors(async (req, res, next) => {
    console.log("GET USER PROFILE STARTED");

    // protect middleware has already fetched the user.
    const user = req.user;

    if (!user) {
        return next(new ErrorHandler("User not found", 404));
    }

    console.log("SENDING USER PROFILE RESPONSE");

    res.status(200).json({
        success: true,
        user
    });
});


// ==========================================
// UPDATE PASSWORD
// ==========================================
exports.updatePassword = catchAsyncErrors(async (req, res, next) => {
    const { oldPassword, newPassword, newPasswordConfirm } = req.body;

    if (!oldPassword || !newPassword || !newPasswordConfirm) {
        return next(new ErrorHandler("Please provide all password fields", 400));
    }

    if (newPassword !== newPasswordConfirm) {
        return next(new ErrorHandler("New passwords do not match", 400));
    }

    const user = await User.findById(req.user.id).select("+password");

    if (!user) {
        return next(new ErrorHandler("User not found", 404));
    }

    const isMatched = await user.correctPassword(oldPassword, user.password);

    if (!isMatched) {
        return next(new ErrorHandler("Old password is incorrect", 400));
    }

    user.password = newPassword;
    user.passwordConfirm = newPasswordConfirm;

    await user.save();

    res.status(200).json({
        success: true,
        message: "Password updated successfully"
    });
});


// ==========================================
// UPDATE PROFILE
// ==========================================
exports.updateProfile = catchAsyncErrors(async (req, res, next) => {
    const newUserData = {};

    if (req.body.name !== undefined) {
        newUserData.name = req.body.name;
    }

    if (req.body.email !== undefined) {
        newUserData.email = req.body.email.toLowerCase().trim();
    }

    if (req.body.avatar && req.body.avatar !== "") {
        const user = await User.findById(req.user.id);

        if (user?.avatar?.public_id && user.avatar.public_id !== "default") {
            await cloudinary.uploader.destroy(user.avatar.public_id);
        }

        const result = await cloudinary.uploader.upload(req.body.avatar, {
            folder: "avatars",
            width: 150,
            crop: "scale"
        });

        newUserData.avatar = {
            public_id: result.public_id,
            url: result.secure_url
        };
    }

    const updatedUser = await User.findByIdAndUpdate(
        req.user.id,
        newUserData,
        {
            new: true,
            runValidators: true
        }
    );

    if (!updatedUser) {
        return next(new ErrorHandler("User not found", 404));
    }

    res.status(200).json({
        success: true,
        user: updatedUser
    });
});


// ==========================================
// FORGOT PASSWORD
// ==========================================
exports.forgotPassword = catchAsyncErrors(async (req, res, next) => {
    const email = req.body.email?.toLowerCase().trim();

    if (!email) {
        return next(new ErrorHandler("Please enter your email address", 400));
    }

    const user = await User.findOne({ email });

    if (!user) {
        return next(
            new ErrorHandler("There is no user with that email address", 404)
        );
    }

    const resetToken = user.createPasswordResetToken();

    await user.save({ validateBeforeSave: false });

    try {
        const resetURL = `${process.env.FRONTEND_URL}/users/resetPassword/${resetToken}`;

        await new Email(user, resetURL).sendPasswordReset();

        res.status(200).json({
            status: "success",
            message: "Token sent to email!"
        });
    } catch (err) {
        user.passwordResetToken = undefined;
        user.passwordResetExpires = undefined;

        await user.save({ validateBeforeSave: false });

        return next(
            new ErrorHandler("There was an error sending the email. Try again later.", 500)
        );
    }
});


// ==========================================
// RESET PASSWORD
// ==========================================
exports.resetPassword = catchAsyncErrors(async (req, res, next) => {
    const hashedToken = crypto
        .createHash("sha256")
        .update(req.params.token)
        .digest("hex");

    const user = await User.findOne({
        passwordResetToken: hashedToken,
        passwordResetExpires: { $gt: Date.now() }
    });

    if (!user) {
        return next(new ErrorHandler("Token is invalid or has expired", 400));
    }

    if (!req.body.password || !req.body.passwordConfirm) {
        return next(new ErrorHandler("Please provide both password fields", 400));
    }

    if (req.body.password !== req.body.passwordConfirm) {
        return next(new ErrorHandler("Passwords do not match", 400));
    }

    user.password = req.body.password;
    user.passwordConfirm = req.body.passwordConfirm;

    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;

    await user.save();

    sendToken(user, 200, res);
});


// ==========================================
// LOGOUT
// ==========================================
exports.logout = catchAsyncErrors(async (req, res, next) => {
    res.cookie("jwt", null, {
        expires: new Date(Date.now()),
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: process.env.NODE_ENV === "production" ? "none" : "lax"
    });

    res.status(200).json({
        success: true,
        message: "Logged out"
    });
});
