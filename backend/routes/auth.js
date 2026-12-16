
const express = require("express");
const router = express.Router();

const authController = require("../controllers/authController");

// OTP registration
router.post("/send-otp", authController.sendPhoneOtp);
router.post("/verify-otp", authController.verifyPhoneOtp);
router.post("/signup", authController.signup);

// Login
router.post("/login", authController.login);

// Password management
router.post("/forgetPassword", authController.forgotPassword);
router.patch("/resetPassword/:token", authController.resetPassword);

// Logout
router.get("/logout", authController.logout);

// User profile
router.get("/me", authController.protect, authController.getUserProfile);

router.put(
    "/password/update",
    authController.protect,
    authController.updatePassword
);

router.put(
    "/me/update",
    authController.protect,
    authController.updateProfile
);

module.exports = router;
