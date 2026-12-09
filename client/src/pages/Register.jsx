
import React, { useState, useContext } from "react";
import { AuthContext } from "../context/AuthContext";
import { useNavigate, Link } from "react-router-dom";
import {
  FaTicketAlt,
  FaUser,
  FaEnvelope,
  FaLock,
  FaEye,
  FaEyeSlash,
  FaShieldAlt,
  FaCheckCircle,
  FaRedo,
  FaArrowRight,
  FaCalendarAlt,
  FaStar,
  FaGlobe,
} from "react-icons/fa";
import "./Register.css";

const Register = () => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");

  const [showOTP, setShowOTP] = useState(false);
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const [userExists, setUserExists] = useState(false);

  const { register, verifyOTP, resendOTP } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (loading) return;

    setLoading(true);
    setError("");
    setSuccess("");
    setUserExists(false);

    try {
      if (!showOTP) {
        await register(name, email, password);
        setShowOTP(true);
        setSuccess("Account created! Check your email for the OTP.");
      } else {
        await verifyOTP(email, otp);
        navigate("/dashboard");
      }
    } catch (err) {
      const msg = err?.message || "Something went wrong";

      if (msg.toLowerCase().includes("already exists")) {
        setUserExists(true);
        setError("An account with this email already exists.");
      } else {
        setError(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResendOTP = async () => {
    if (loading) return;

    if (!email.trim()) {
      setError("Email is required.");
      return;
    }

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      await resendOTP(email);
      setUserExists(false);
      setShowOTP(true);
      setSuccess("OTP resent! Check your inbox.");
    } catch (err) {
      setError(err?.message || "Failed to resend OTP");
    } finally {
      setLoading(false);
    }
  };

  const strength =
    password.length === 0 ? 0 :
    password.length < 6 ? 1 :
    password.length < 10 ? 2 : 3;

  const strengthLabel = ["", "Weak", "Good", "Strong"];

  return (
    <main className="eventora-register">

      {/* Background */}
      <div className="register-bg-glow register-glow-one"></div>
      <div className="register-bg-glow register-glow-two"></div>
      <div className="register-noise"></div>

      <div className="register-container">

        {/* LEFT BRANDING SECTION */}
        <section className="register-visual">

          <Link to="/" className="register-brand">
            <span className="register-brand-icon">
              <FaTicketAlt />
            </span>
            <span>eventora<span className="register-brand-dot">.</span></span>
          </Link>

          <div className="register-visual-content">

            <div className="register-visual-badge">
              <span className="register-pulse"></span>
              YOUR WORLD OF EXPERIENCES
            </div>

            <h1>
              Don't just
              <br />
              attend events.
              <br />
              <span>Live the moment.</span>
            </h1>

            <p className="register-visual-description">
              Join Eventora and unlock a world of extraordinary
              experiences, unforgettable events and amazing memories.
            </p>

            <div className="register-benefits">

              <div className="register-benefit">
                <span className="benefit-icon">
                  <FaCalendarAlt />
                </span>
                <div>
                  <strong>Explore Experiences</strong>
                  <small>Discover events you'll love</small>
                </div>
              </div>

              <div className="register-benefit">
                <span className="benefit-icon">
                  <FaTicketAlt />
                </span>
                <div>
                  <strong>Simple Ticket Booking</strong>
                  <small>Book your favorite events easily</small>
                </div>
              </div>

              <div className="register-benefit">
                <span className="benefit-icon">
                  <FaShieldAlt />
                </span>
                <div>
                  <strong>Verified & Secure</strong>
                  <small>Your account stays protected</small>
                </div>
              </div>

            </div>

          </div>

          {/* Floating Card */}
          <div className="register-floating-card">

            <div className="register-floating-top">
              <span className="register-floating-status">
                <span></span> EVENTORA COMMUNITY
              </span>
              <FaStar />
            </div>

            <div className="register-floating-icon">
              <FaTicketAlt />
            </div>

            <small>YOUR JOURNEY STARTS HERE</small>
            <h3>Make memories. Not just plans.</h3>

            <div className="register-floating-bottom">
              <span><FaGlobe /> Experiences everywhere</span>
              <span>✦</span>
            </div>

          </div>

          <div className="register-visual-footer">
            <span>© {new Date().getFullYear()} Eventora</span>
            <span>Every event, a memory.</span>
          </div>

        </section>

        {/* RIGHT REGISTER SECTION */}
        <section className="register-form-section">

          <div className="register-mobile-logo">
            <FaTicketAlt />
            <span>eventora.</span>
          </div>

          <div className="register-professional-card">

            <div className="register-top-label">
              <span></span>
              {showOTP ? "ACCOUNT VERIFICATION" : "BECOME A MEMBER"}
            </div>

            <div className="register-professional-heading">

              <h2>
                {showOTP
                  ? "Verify your email."
                  : userExists
                  ? "Welcome back."
                  : "Create account."}
              </h2>

              <p>
                {showOTP
                  ? `We've sent a verification code to ${email}`
                  : userExists
                  ? "It looks like you already have an account."
                  : "Join Eventora and start discovering amazing experiences."}
              </p>

            </div>

            {/* STEP INDICATOR */}
            {!userExists && (
              <div className="register-progress">

                <div className={`register-progress-step ${!showOTP ? "active" : "completed"}`}>
                  <span>
                    {showOTP ? <FaCheckCircle /> : "01"}
                  </span>
                  <small>Account details</small>
                </div>

                <div className={`register-progress-line ${showOTP ? "active" : ""}`}></div>

                <div className={`register-progress-step ${showOTP ? "active" : ""}`}>
                  <span>02</span>
                  <small>Email verification</small>
                </div>

              </div>
            )}

            {/* ALERTS */}
            {error && (
              <div className="register-message register-error" role="alert">
                <span>!</span>
                {error}
              </div>
            )}

            {success && (
              <div className="register-message register-success" role="status">
                <FaCheckCircle />
                {success}
              </div>
            )}

            {/* EXISTING ACCOUNT */}
            {userExists ? (

              <div className="register-existing">

                <div className="existing-account-icon">
                  <FaEnvelope />
                </div>

                <h3>Account Already Exists</h3>

                <p>
                  An account with <strong>{email}</strong> already exists.
                  If it is not verified, you can request another OTP.
                </p>

                <button
                  type="button"
                  className="register-primary-button"
                  onClick={handleResendOTP}
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <span className="register-spinner"></span>
                      Sending OTP...
                    </>
                  ) : (
                    <>
                      <FaRedo />
                      Resend Verification OTP
                    </>
                  )}
                </button>

                <button
                  type="button"
                  className="register-back-button"
                  onClick={() => {
                    setUserExists(false);
                    setError("");
                    setSuccess("");
                    setEmail("");
                  }}
                >
                  Try Different Email
                </button>

                <div className="register-existing-login">
                  Already registered?
                  <Link to="/login">Sign In Instead</Link>
                </div>

              </div>

            ) : (

              <form onSubmit={handleSubmit} className="register-professional-form">

                {!showOTP ? (

                  <>

                    {/* FULL NAME */}
                    <div className="register-professional-field">

                      <label htmlFor="register-name">Full Name</label>

                      <div className="register-professional-input">
                        <FaUser />

                        <input
                          id="register-name"
                          type="text"
                          placeholder="Enter your full name"
                          autoComplete="name"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          required
                        />
                      </div>

                    </div>

                    {/* EMAIL */}
                    <div className="register-professional-field">

                      <label htmlFor="register-email">Email Address</label>

                      <div className="register-professional-input">
                        <FaEnvelope />

                        <input
                          id="register-email"
                          type="email"
                          placeholder="name@example.com"
                          autoComplete="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          required
                        />
                      </div>

                    </div>

                    {/* PASSWORD */}
                    <div className="register-professional-field">

                      <label htmlFor="register-password">Password</label>

                      <div className="register-professional-input">
                        <FaLock />

                        <input
                          id="register-password"
                          type={showPwd ? "text" : "password"}
                          placeholder="Minimum 6 characters"
                          autoComplete="new-password"
                          minLength={6}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          required
                        />

                        <button
                          type="button"
                          className="register-eye-toggle"
                          onClick={() => setShowPwd(!showPwd)}
                          aria-label={showPwd ? "Hide password" : "Show password"}
                        >
                          {showPwd ? <FaEyeSlash /> : <FaEye />}
                        </button>

                      </div>

                      {/* PASSWORD STRENGTH */}
                      {password.length > 0 && (
                        <div className="register-password-strength">

                          <div className="register-strength-bars">
                            {[1, 2, 3].map((i) => (
                              <span
                                key={i}
                                className={i <= strength ? `strength-level-${strength}` : ""}
                              ></span>
                            ))}
                          </div>

                          <small className={`strength-label-${strength}`}>
                            {strengthLabel[strength]}
                          </small>

                        </div>
                      )}

                    </div>

                  </>

                ) : (

                  /* OTP VERIFICATION */
                  <div className="register-professional-field register-otp-field">

                    <label htmlFor="register-otp">
                      <FaShieldAlt /> Email Verification Code
                    </label>

                    <div className="register-professional-input">
                      <FaShieldAlt />

                      <input
                        id="register-otp"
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
                        autoFocus
                      />
                    </div>

                    <button
                      type="button"
                      className="register-resend-link"
                      onClick={handleResendOTP}
                      disabled={loading}
                    >
                      <FaRedo />
                      Didn't receive the code? Resend OTP
                    </button>

                  </div>

                )}

                {/* SUBMIT */}
                <button
                  type="submit"
                  className="register-primary-button"
                  disabled={loading}
                >

                  {loading ? (
                    <>
                      <span className="register-spinner"></span>
                      Please wait...
                    </>
                  ) : (
                    <>
                      {showOTP ? "Verify & Create Account" : "Create My Account"}
                      <FaArrowRight />
                    </>
                  )}

                </button>

              </form>

            )}

            {/* FOOTER */}
            {!userExists && (

              <div className="register-card-footer">

                {showOTP ? (

                  <button
                    type="button"
                    className="register-back-button"
                    onClick={() => {
                      setShowOTP(false);
                      setOtp("");
                      setError("");
                      setSuccess("");
                    }}
                  >
                    ← Back to account details
                  </button>

                ) : (

                  <div className="register-signin">
                    Already have an account?
                    <Link to="/login">
                      Sign In <FaArrowRight />
                    </Link>
                  </div>

                )}

              </div>

            )}

            <div className="register-security">
              <FaShieldAlt />
              <span>Your information is protected with secure verification.</span>
            </div>

          </div>

          <div className="register-mobile-footer">
            © {new Date().getFullYear()} Eventora. All rights reserved.
          </div>

        </section>

      </div>

    </main>
  );
};

export default Register;