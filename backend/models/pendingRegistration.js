
const mongoose = require("mongoose");

const pendingRegistrationSchema = new mongoose.Schema({
    phoneNumber: {
        type: String,
        required: true,
        unique: true,
        match: [/^[0-9]{10}$/, "Enter a valid 10-digit phone number"]
    },
    otpHash: {
        type: String,
        required: true
    },
    otpExpires: {
        type: Date,
        required: true
    },
    attempts: {
        type: Number,
        default: 0
    },
    isVerified: {
        type: Boolean,
        default: false
    },
    verifiedExpires: {
        type: Date
    }
}, {
    timestamps: true
});

// Remove expired pending registrations.
pendingRegistrationSchema.index(
    { otpExpires: 1 },
    { expireAfterSeconds: 0 }
);

module.exports = mongoose.model(
    "PendingRegistration",
    pendingRegistrationSchema
);
