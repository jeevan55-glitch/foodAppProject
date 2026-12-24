import api from "../../utils/api";

import {
    userRequest,
    userSuccess,
    userFail,
    registrationSuccess,
    loginRequest,
    loginSuccess,
    loginFail,
    loadUserFail,
    updateProfileRequest,
    updateProfileSuccess,
    updateProfileFail,
    logoutSuccess,
    logoutFail,
    otpRequest,
    otpSentSuccess,
    otpVerifiedSuccess,
    otpFail
} from "../slices/userSlice";

// LOGIN
export const login = (email, password) => async (dispatch) => {
    try {
        dispatch(loginRequest());

        const { data } = await api.post("/v1/users/login", {
            email,
            password
        });

        dispatch(loginSuccess(data.data.user));

        return { success: true };
    } catch (error) {
        const message =
            error.response?.data?.message || "Login failed";

        dispatch(loginFail(message));
        return { success: false };
    }
};

// REGISTER
export const register = (userData) => async (dispatch) => {
    try {
        dispatch(userRequest());

        const { data } = await api.post(
            "/v1/users/signup",
            userData
        );

        dispatch(registrationSuccess());

        return {
            success: true,
            data
        };
    } catch (error) {
        const message =
            error.response?.data?.message || "Registration failed";

        dispatch(userFail(message));
        return { success: false };
    }
};

// SEND PHONE OTP
export const sendPhoneOtp = (payload) => async (dispatch) => {
    try {
        dispatch(otpRequest());

        const { data } = await api.post(
            "/v1/users/send-otp",
            payload
        );

        dispatch(otpSentSuccess());

        return {
            success: true,
            data
        };
    } catch (error) {
        const message =
            error.response?.data?.message || "Unable to send OTP";

        dispatch(otpFail(message));
        return { success: false };
    }
};

// VERIFY PHONE OTP
export const verifyPhoneOtp = (phoneNumber, otp) => async (dispatch) => {
    try {
        dispatch(otpRequest());

        const { data } = await api.post(
            "/v1/users/verify-otp",
            { phoneNumber, otp }
        );

        dispatch(otpVerifiedSuccess());

        return {
            success: true,
            data
        };
    } catch (error) {
        const message =
            error.response?.data?.message || "OTP verification failed";

        dispatch(otpFail(message));
        return { success: false };
    }
};

// LOAD LOGGED-IN USER
export const loadUser = () => async (dispatch) => {
    try {
        dispatch(userRequest());

        const { data } = await api.get("/v1/users/me");

        const loggedInUser = data.user || data.data?.user;

        if (!loggedInUser) {
            throw new Error("User information was not returned");
        }

        dispatch(userSuccess(loggedInUser));

        return {
            success: true,
            user: loggedInUser
        };

    } catch (error) {
        dispatch(loadUserFail(
            error.response?.data?.message || "Unable to load user"
        ));

        return { success: false };
    }
};


// UPDATE PROFILE
export const updateProfile = (userData) => async (dispatch) => {
    try {
        dispatch(updateProfileRequest());

        const { data } = await api.put(
            "/v1/users/me/update",
            userData,
            {
                headers: {
                    "Content-Type": "multipart/form-data"
                }
            }
        );

      const updatedUser = data.user || data.data?.user;

if (!updatedUser) {
    throw new Error("Updated user was not returned by the server");
}

dispatch(updateProfileSuccess(updatedUser));

        return { success: true };
    } catch (error) {
        const message =
            error.response?.data?.message || "Profile update failed";

        dispatch(updateProfileFail(message));
        return { success: false };
    }
};

// LOGOUT
export const logout = () => async (dispatch) => {
    try {
        await api.get("/v1/users/logout");
        dispatch(logoutSuccess());
        return { success: true };
    } catch (error) {
        dispatch(logoutFail(
            error.response?.data?.message || "Logout failed"
        ));
        return { success: false };
    }
};
