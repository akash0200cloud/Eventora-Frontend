
import React, { useState, useContext } from "react";
import { AuthContext } from "../context/AuthContext";
import { useNavigate, Link } from "react-router-dom";
import {
  FaTicketAlt,
  FaEnvelope,
  FaLock,
  FaEye,
  FaEyeSlash,
  FaShieldAlt,
  FaArrowRight,
  FaCheckCircle,
  FaCalendarAlt,
  FaStar,
  FaGlobe,
} from "react-icons/fa";
import "./Login.css";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [showOTP, setShowOTP] = useState(false);
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const [loginSuccess, setLoginSuccess] = useState(false);

  const { login, verifyOTP, resendOTP } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (loading || loginSuccess) return;

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      let data;

      if (!showOTP) {
        data = await login(email.trim(), password);
      } else {
        data = await verifyOTP(email.trim(), otp);
      }

      setLoginSuccess(true);
      setSuccess("Authentication successful! Welcome to Eventora.");

      const role =
        data?.role ||
        data?.user?.role ||
        data?.userInfo?.role;

      window.setTimeout(() => {
        navigate(role === "admin" ? "/admin" : "/dashboard");
      }, 1100);

    } catch (err) {
      if (err?.needsVerification) {
        setShowOTP(true);
        setSuccess("OTP sent to your email. Please verify your account.");
      } else {
        setError(
          err?.message || "Login failed. Please check your details."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (loading) return;

    if (!email.trim()) {
      setError("Please enter your email address first.");
      return;
    }

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      await resendOTP(email.trim());
      setSuccess("OTP resent successfully. Check your inbox.");
    } catch (err) {
      setError(err?.message || "Failed to resend OTP.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="eventora-login">

      {/* Background */}
      <div className="login-bg-glow glow-one"></div>
      <div className="login-bg-glow glow-two"></div>
      <div className="login-noise"></div>

      <div className="login-container">

        {/* LEFT BRANDING SECTION */}
        <section className="login-visual">

          <Link to="/" className="eventora-logo">
            <span className="logo-icon">
              <FaTicketAlt />
            </span>
            <span>eventora<span className="logo-dot">.</span></span>
          </Link>

          <div className="visual-content">

            <div className="visual-badge">
              <span className="badge-pulse"></span>
              YOUR WORLD OF EXPERIENCES
            </div>

            <h1>
              Make every
              <br />
              moment
              <br />
              <span>unforgettable.</span>
            </h1>

            <p className="visual-description">
              Discover extraordinary events, book your favorite
              experiences, and create memories that last forever.
            </p>

            <div className="visual-features">
              <div>
                <span className="feature-icon"><FaCalendarAlt /></span>
                <div>
                  <strong>Discover Events</strong>
                  <small>Explore amazing experiences</small>
                </div>
              </div>

              <div>
                <span className="feature-icon"><FaTicketAlt /></span>
                <div>
                  <strong>Easy Booking</strong>
                  <small>Secure tickets in seconds</small>
                </div>
              </div>

              <div>
                <span className="feature-icon"><FaShieldAlt /></span>
                <div>
                  <strong>Secure Payments</strong>
                  <small>Your security comes first</small>
                </div>
              </div>
            </div>

          </div>

          {/* Floating event card */}
          <div className="floating-event-card">
            <div className="event-card-top">
              <span className="event-live"><span></span> LIVE EXPERIENCE</span>
              <FaStar className="event-star" />
            </div>

            <div className="event-card-icon">
              <FaTicketAlt />
            </div>

            <div>
              <small>YOUR NEXT ADVENTURE</small>
              <h3>Starts with Eventora.</h3>
            </div>

            <div className="event-card-bottom">
              <span><FaGlobe /> Made for experiences</span>
              <span>✦</span>
            </div>
          </div>

          <div className="visual-footer">
            <span>© {new Date().getFullYear()} Eventora</span>
            <span>Every event, a memory.</span>
          </div>

        </section>

        {/* RIGHT LOGIN SECTION */}
        <section className="login-form-section">

          <div className="login-mobile-logo">
            <FaTicketAlt />
            <span>eventora.</span>
          </div>

          <div className={`professional-card ${loginSuccess ? "success-card" : ""}`}>

            <div className="form-top-label">
              <span className="form-label-line"></span>
              <span>{showOTP ? "ACCOUNT VERIFICATION" : "MEMBER ACCESS"}</span>
            </div>

            <div className="form-heading">
              <h2>
                {loginSuccess
                  ? "You're all set!"
                  : showOTP
                  ? "Verify your account"
                  : "Welcome back."}
              </h2>

              <p>
                {loginSuccess
                  ? "Taking you to your Eventora dashboard..."
                  : showOTP
                  ? `Enter the verification code sent to ${email}`
                  : "Sign in to continue your journey with us."}
              </p>
            </div>

            {/* Alerts */}
            {error && (
              <div className="professional-alert error-message" role="alert">
                <span>!</span>
                {error}
              </div>
            )}

            {success && (
              <div className="professional-alert success-message" role="status">
                <FaCheckCircle />
                {success}
              </div>
            )}

            {loginSuccess ? (

              <div className="professional-success">
                <div className="success-check">
                  <FaCheckCircle />
                </div>
                <h3>Access Granted</h3>
                <p>Your experience is waiting for you.</p>
              </div>

            ) : (

              <form onSubmit={handleSubmit} className="professional-form">

                {!showOTP ? (
                  <>
                    {/* Email */}
                    <div className="professional-field">
                      <label htmlFor="login-email">Email Address</label>

                      <div className="professional-input">
                        <FaEnvelope />
                        <input
                          id="login-email"
                          type="email"
                          placeholder="name@example.com"
                          autoComplete="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          required
                        />
                      </div>
                    </div>

                    {/* Password */}
                    <div className="professional-field">
                      <div className="password-label">
                        <label htmlFor="login-password">Password</label>
                        <Link to="/forgot-password">Forgot password?</Link>
                      </div>

                      <div className="professional-input">
                        <FaLock />

                        <input
                          id="login-password"
                          type={showPwd ? "text" : "password"}
                          placeholder="Enter your password"
                          autoComplete="current-password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          required
                        />

                        <button
                          type="button"
                          className="eye-toggle"
                          onClick={() => setShowPwd(!showPwd)}
                          aria-label={showPwd ? "Hide password" : "Show password"}
                        >
                          {showPwd ? <FaEyeSlash /> : <FaEye />}
                        </button>
                      </div>
                    </div>
                  </>
                ) : (

                  <>
                    <div className="professional-field">
                      <label htmlFor="login-otp">Verification Code</label>

                      <div className="professional-input otp-input">
                        <FaShieldAlt />
                        <input
                          id="login-otp"
                          type="text"
                          inputMode="numeric"
                          autoComplete="one-time-code"
                          placeholder="Enter 6-digit OTP"
                          maxLength={6}
                          pattern="[0-9]{6}"
                          value={otp}
                          onChange={(e) =>
                            setOtp(e.target.value.replace(/\D/g, ""))
                          }
                          required
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      className="resend-otp"
                      onClick={handleResend}
                      disabled={loading}
                    >
                      Didn't receive the code? Resend OTP
                    </button>
                  </>
                )}

                <button
                  type="submit"
                  className="professional-submit"
                  disabled={loading}
                >
                  <span>
                    {loading
                      ? "Please wait..."
                      : showOTP
                      ? "Verify & Sign In"
                      : "Sign In to Eventora"}
                  </span>

                  {!loading && <FaArrowRight />}
                  {loading && <span className="professional-spinner"></span>}
                </button>

              </form>
            )}

            {!loginSuccess && (
              <>
                <div className="professional-divider">
                  <span></span>
                  <small>YOUR EXPERIENCE STARTS HERE</small>
                  <span></span>
                </div>

                <div className="signup-prompt">
                  Don't have an account?
                  <Link to="/register">Create an account <FaArrowRight /></Link>
                </div>
              </>
            )}

            <div className="professional-security">
              <FaShieldAlt />
              <span>Your information is protected with secure authentication.</span>
            </div>

          </div>

          <div className="mobile-footer">
            © {new Date().getFullYear()} Eventora. All rights reserved.
          </div>

        </section>

      </div>
    </main>
  );
};

export default Login;
