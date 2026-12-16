
import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";

import Loader from "./layout/Loader";

import {
    sendPhoneOtp,
    verifyPhoneOtp,
    register
} from "../redux/actions/userActions";

import {
    clearErrors,
    otpReset
} from "../redux/slices/userSlice";

const Signup = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const [step, setStep] = useState(1);
    const [phoneNumber, setPhoneNumber] = useState("");
    const [otp, setOtp] = useState("");
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [passwordConfirm, setPasswordConfirm] = useState("");

    const { loading, otpLoading, otpVerified, error } =
        useSelector((state) => state.user);

    useEffect(() => {
        if (error) {
            toast.error(error);
            dispatch(clearErrors());
        }
    }, [error, dispatch]);

    useEffect(() => {
        return () => {
            dispatch(otpReset());
        };
    }, [dispatch]);

    const sendOtpHandler = async (e) => {
        e.preventDefault();

        if (!/^[0-9]{10}$/.test(phoneNumber)) {
            toast.error("Enter a valid 10-digit phone number");
            return;
        }

        const result = await dispatch(sendPhoneOtp({ phoneNumber }));

        if (result.success) {
            toast.success("OTP generated. Check the backend terminal.");
            setStep(2);
        }
    };

    const verifyOtpHandler = async (e) => {
        e.preventDefault();

        if (!/^[0-9]{6}$/.test(otp)) {
            toast.error("Enter a valid 6-digit OTP");
            return;
        }

        const result = await dispatch(
            verifyPhoneOtp(phoneNumber, otp)
        );

        if (result.success) {
            toast.success("Phone number verified successfully");
            setStep(3);
        }
    };

    const registerHandler = async (e) => {
        e.preventDefault();

        if (password !== passwordConfirm) {
            toast.error("Passwords do not match");
            return;
        }

        if (!otpVerified) {
            toast.error("Please verify your phone number first");
            return;
        }

        const userData = {
            name,
            email,
            phoneNumber,
            password,
            passwordConfirm
        };

        const result = await dispatch(register(userData));

        if (result?.success) {
            toast.success("Registration successful. Please log in.");
            dispatch(otpReset());
            navigate("/login");
        }
    };

    return (
        <>
            {(loading || otpLoading) ? (
                <Loader />
            ) : (
                <div className="row wrapper">
                    <div className="col-10 col-lg-5">
                        <form
                            className="shadow-lg"
                            onSubmit={
                                step === 1
                                    ? sendOtpHandler
                                    : step === 2
                                    ? verifyOtpHandler
                                    : registerHandler
                            }
                        >
                            <h1 className="mb-3">
                                New User Registration
                            </h1>

                            <p className="text-muted">
                                Step {step} of 3
                            </p>

                            {step === 1 && (
                                <>
                                    <div className="form-group">
                                        <label>Phone Number</label>
                                        <input
                                            type="tel"
                                            className="form-control"
                                            value={phoneNumber}
                                            onChange={(e) =>
                                                setPhoneNumber(
                                                    e.target.value.replace(/\D/g, "")
                                                )
                                            }
                                            maxLength="10"
                                            required
                                        />
                                    </div>

                                    <button
                                        type="submit"
                                        className="btn btn-primary btn-block mt-4"
                                    >
                                        SEND OTP
                                    </button>
                                </>
                            )}

                            {step === 2 && (
                                <>
                                    <p>
                                        Enter the OTP generated for your
                                        registered phone number.
                                    </p>

                                    <div className="form-group">
                                        <label>Enter OTP</label>
                                        <input
                                            type="text"
                                            className="form-control"
                                            value={otp}
                                            onChange={(e) =>
                                                setOtp(
                                                    e.target.value.replace(/\D/g, "")
                                                )
                                            }
                                            maxLength="6"
                                            required
                                        />
                                    </div>

                                    <button
                                        type="submit"
                                        className="btn btn-primary btn-block mt-4"
                                    >
                                        VERIFY OTP
                                    </button>
                                </>
                            )}

                            {step === 3 && (
                                <>
                                    <div className="form-group">
                                        <label>Name</label>
                                        <input
                                            type="text"
                                            className="form-control"
                                            value={name}
                                            onChange={(e) => setName(e.target.value)}
                                            maxLength="30"
                                            required
                                        />
                                    </div>

                                    <div className="form-group mt-3">
                                        <label>Email</label>
                                        <input
                                            type="email"
                                            className="form-control"
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            required
                                        />
                                    </div>

                                    <div className="form-group mt-3">
                                        <label>Verified Phone Number</label>
                                        <input
                                            type="text"
                                            className="form-control"
                                            value={phoneNumber}
                                            disabled
                                        />
                                    </div>

                                    <div className="form-group mt-3">
                                        <label>Password</label>
                                        <input
                                            type="password"
                                            className="form-control"
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                            minLength="6"
                                            required
                                        />
                                    </div>

                                    <div className="form-group mt-3">
                                        <label>Confirm Password</label>
                                        <input
                                            type="password"
                                            className="form-control"
                                            value={passwordConfirm}
                                            onChange={(e) =>
                                                setPasswordConfirm(e.target.value)
                                            }
                                            minLength="6"
                                            required
                                        />
                                    </div>

                                    <button
                                        type="submit"
                                        className="btn btn-primary btn-block mt-4"
                                    >
                                        CREATE ACCOUNT
                                    </button>
                                </>
                            )}

                            {step === 2 && (
                                <button
                                    type="button"
                                    className="btn btn-secondary btn-block mt-3"
                                    onClick={() => {
                                        setOtp("");
                                        setStep(1);
                                    }}
                                >
                                    CHANGE PHONE NUMBER
                                </button>
                            )}

                            <div className="mt-3 text-center">
                                Already have an account?{" "}
                                <Link to="/login">Login</Link>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </>
    );
};

export default Signup;
