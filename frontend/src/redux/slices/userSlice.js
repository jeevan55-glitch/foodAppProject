
import { createSlice } from "@reduxjs/toolkit";

const initialState = {
    loading: false,
    isAuthenticated: false,
    user: null,
    error: null,

    // OTP registration state
    otpSent: false,
    otpVerified: false,
    otpLoading: false
};

const userSlice = createSlice({
    name: "user",
    initialState,

    reducers: {
        // Login and user loading
        userRequest: (state) => {
            state.loading = true;
            state.error = null;
        },

        userSuccess: (state, action) => {
            state.loading = false;
            state.isAuthenticated = true;
            state.user = action.payload;
            state.error = null;
        },

        userFail: (state, action) => {
            state.loading = false;
            state.error = action.payload;
        },

        // Registration success (does not log the user in)
        registrationSuccess: (state) => {
            state.loading = false;
            state.error = null;
        },

        // Login failure
        loginRequest: (state) => {
            state.loading = true;
            state.error = null;
        },

        loginSuccess: (state, action) => {
            state.loading = false;
            state.isAuthenticated = true;
            state.user = action.payload;
            state.error = null;
        },

        loginFail: (state, action) => {
            state.loading = false;
            state.isAuthenticated = false;
            state.user = null;
            state.error = action.payload;
        },

        // Load user
        loadUserFail: (state, action) => {
            state.loading = false;
            state.isAuthenticated = false;
            state.user = null;
            state.error = action.payload;
        },

        // Profile update
        updateProfileRequest: (state) => {
            state.loading = true;
        },

       updateProfileSuccess: (state, action) => {
    state.loading = false;
    state.user = action.payload;
    state.error = null;
},

        updateProfileFail: (state, action) => {
            state.loading = false;
            state.error = action.payload;
        },

        // Logout
        logoutSuccess: (state) => {
            state.isAuthenticated = false;
            state.user = null;
            state.loading = false;
        },

        logoutFail: (state, action) => {
            state.error = action.payload;
        },

        // OTP
        otpRequest: (state) => {
            state.otpLoading = true;
            state.error = null;
        },

        otpSentSuccess: (state) => {
            state.otpLoading = false;
            state.otpSent = true;
            state.otpVerified = false;
            state.error = null;
        },

        otpVerifiedSuccess: (state) => {
            state.otpLoading = false;
            state.otpVerified = true;
            state.error = null;
        },

        otpFail: (state, action) => {
            state.otpLoading = false;
            state.error = action.payload;
        },

        otpReset: (state) => {
            state.otpSent = false;
            state.otpVerified = false;
            state.otpLoading = false;
        },

        // Clear errors
        clearErrors: (state) => {
            state.error = null;
        },

        updateReset: (state) => {
            state.loading = false;
        }
    }
});

export const {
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
    otpFail,
    otpReset,
    clearErrors,
    updateReset
} = userSlice.actions;

export default userSlice.reducer;
