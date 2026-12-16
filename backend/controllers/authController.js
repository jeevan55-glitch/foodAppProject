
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


// Send Phone OTP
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

    // Prevent repeated OTP requests within 60 seconds
    if (
        pending &&
        Date.now() - pending.updatedAt.getTime() < 60000
    ) {
        return next(
            new ErrorHandler("Please wait before requesting another OTP", 429)
        );
    }

    // Generate a six-digit OTP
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


// Verify Phone OTP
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

        return next(new ErrorHandler("OTP has expired. Request a new one", 400));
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

    // Allow registration for 10 minutes after verification
    const verifiedExpires = new Date(Date.now() + 10 * 60 * 1000);

    pending.isVerified = true;
pending.verifiedExpires = verifiedExpires;

// Keep the required otpHash field.
// The record will expire after the verification window.
pending.otpExpires = verifiedExpires;

await pending.save();

    res.status(200).json({
        success: true,
        message: "Phone number verified successfully"
    });
});


// Register User - Only after phone verification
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

    const user = await User.create({
        name,
        email: email.toLowerCase().trim(),
        password,
        passwordConfirm,
        phoneNumber,
        isPhoneVerified: true,
        avatar
    });

    await PendingRegistration.deleteOne({ _id: pending._id });

    // User must log in after registration
    res.status(201).json({
        success: true,
        message: "Registration successful. Please log in."
    });
});


// Login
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


// Protect Route
exports.protect = catchAsyncErrors(async (req, res, next) => {
    let token;

    if (
        req.headers.authorization &&
        req.headers.authorization.startsWith("Bearer")
    ) {
        token = req.headers.authorization.split(" ")[1];
    } else if (req.cookies && req.cookies.jwt) {
        token = req.cookies.jwt;
    }

    if (!token) {
        return next(
            new ErrorHandler("You are not logged in. Please log in to get access.", 401)
        );
    }

    const decoded = await promisify(jwt.verify)(
        token,
        process.env.JWT_SECRET
    );

    const currentUser = await User.findById(decoded.id);

    if (!currentUser) {
        return next(new ErrorHandler("User no longer exists. Please log in again.", 401));
    }

    if (currentUser.changedPasswordAfter(decoded.iat)) {
        return next(
            new ErrorHandler("Password recently changed. Please log in again.", 401)
        );
    }

    req.user = currentUser;
    next();
});


// Get Profile
exports.getUserProfile = catchAsyncErrors(async (req, res, next) => {
    const user = await User.findById(req.user.id);

    res.status(200).json({
        success: true,
        user
    });
});


// Update Password
exports.updatePassword = catchAsyncErrors(async (req, res, next) => {
    const { oldPassword, newPassword, newPasswordConfirm } = req.body;

    const user = await User.findById(req.user.id).select("+password");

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



// Update Profile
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

        if (user.avatar?.public_id && user.avatar.public_id !== "default") {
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

    res.status(200).json({
        success: true,
        user: updatedUser
    });
});


// Forgot Password
exports.forgotPassword = catchAsyncErrors(async (req, res, next) => {
    const user = await User.findOne({ email: req.body.email });

    if (!user) {
        return next(new ErrorHandler("There is no user with that email address", 404));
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


// Reset Password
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

    user.password = req.body.password;
    user.passwordConfirm = req.body.passwordConfirm;

    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;

    await user.save();

    sendToken(user, 200, res);
});


// Logout
exports.logout = catchAsyncErrors(async (req, res, next) => {
    res.cookie("jwt", null, {
        expires: new Date(Date.now()),
        httpOnly: true
    });

    res.status(200).json({
        success: true,
        message: "Logged out"
    });
});
