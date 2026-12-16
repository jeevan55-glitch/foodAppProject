
const mongoose = require("mongoose");
const validator = require("validator");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");

const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, "Please enter your name"],
        maxlength: [30, "Name cannot exceed 30 characters"],
        trim: true
    },

    email: {
        type: String,
        required: [true, "Please enter your email"],
        unique: true,
        lowercase: true,
        trim: true,
        validate: [validator.isEmail, "Enter a valid email"]
    },

    password: {
        type: String,
        required: [true, "Please enter your password"],
        minlength: [6, "Password should be at least 6 characters"],
        select: false
    },

    passwordConfirm: {
        type: String,
        required: [true, "Please confirm your password"],
        validate: {
            validator: function(value) {
                return value === this.password;
            },
            message: "Passwords do not match"
        }
    },

    phoneNumber: {
        type: String,
        required: [true, "Please enter your phone number"],
        unique: true,
        match: [/^[0-9]{10}$/, "Enter a valid 10-digit phone number"]
    },

    isPhoneVerified: {
        type: Boolean,
        default: false
    },

    role: {
        type: String,
        enum: ["user", "admin"],
        default: "user"
    },

    avatar: {
        public_id: String,
        url: String
    },

    passwordChangedAt: Date,
    passwordResetToken: String,
    passwordResetExpires: Date

}, {
    timestamps: true
});


// Hash password before saving
userSchema.pre("save", async function() {
    if (!this.isModified("password")) return;

    this.password = await bcrypt.hash(this.password, 12);
    this.passwordConfirm = undefined;
});


// Compare passwords
userSchema.methods.correctPassword = async function(
    candidatePassword,
    userPassword
) {
    return await bcrypt.compare(candidatePassword, userPassword);
};


// Check whether password changed after JWT creation
userSchema.methods.changedPasswordAfter = function(JWTTimestamp) {
    if (this.passwordChangedAt) {
        const changedTimestamp = Math.floor(
            this.passwordChangedAt.getTime() / 1000
        );

        return JWTTimestamp < changedTimestamp;
    }

    return false;
};


// Generate JWT
userSchema.methods.getJWTToken = function() {
    return jwt.sign(
        { id: this._id },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES }
    );
};


// Generate password reset token
userSchema.methods.createPasswordResetToken = function() {
    const resetToken = crypto.randomBytes(32).toString("hex");

    this.passwordResetToken = crypto
        .createHash("sha256")
        .update(resetToken)
        .digest("hex");

    this.passwordResetExpires = Date.now() + 10 * 60 * 1000;

    return resetToken;
};


module.exports = mongoose.model("User", userSchema);
