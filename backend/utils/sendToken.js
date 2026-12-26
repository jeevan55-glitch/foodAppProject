
const sendToken = (user, statusCode, res) => {
    const token = user.getJWTToken();

    const isProduction = process.env.NODE_ENV === "production";

    const cookieOptions = {
        expires: new Date(
            Date.now() +
            Number(process.env.JWT_COOKIE_EXPIRES_IN || 7) *
            24 * 60 * 60 * 1000
        ),
        httpOnly: true,
        secure: isProduction,
        sameSite: isProduction ? "none" : "lax",
        path: "/"
    };

    res.cookie("jwt", token, cookieOptions);

    res.status(statusCode).json({
        success: true,
        token,
        data: {
            user: {
                ...user.toObject(),
                password: undefined
            }
        }
    });
};

module.exports = sendToken;
