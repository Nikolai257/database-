import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./Register.css";

const EyeIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
    <path d="M16 8s-3-5.5-8-5.5S0 8 0 8s3 5.5 8 5.5S16 8 16 8zM1.173 8a13.133 13.133 0 0 1 1.66-2.043C4.12 4.668 5.88 3.5 8 3.5c2.12 0 3.879 1.168 5.168 2.457A13.133 13.133 0 0 1 14.828 8c-.058.087-.122.183-.195.288-.335.48-.83 1.12-1.465 1.755C11.879 11.332 10.119 12.5 8 12.5c-2.12 0-3.879-1.168-5.168-2.457A13.134 13.134 0 0 1 1.172 8z"/>
    <path d="M8 5.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM4.5 8a3.5 3.5 0 1 1 7 0 3.5 3.5 0 0 1-7 0z"/>
  </svg>
);

const EyeSlashIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
    <path d="M13.359 11.238C15.06 9.72 16 8 16 8s-3-5.5-8-5.5a7.028 7.028 0 0 0-2.79.588l.77.771A5.944 5.944 0 0 1 8 3.5c2.12 0 3.879 1.168 5.168 2.457A13.134 13.134 0 0 1 14.828 8c-.058.087-.122.183-.195.288-.335.48-.83 1.12-1.465 1.755-.165.165-.337.328-.517.486l.708.709z"/>
    <path d="M11.297 9.176a3.5 3.5 0 0 0-4.474-4.474l.823.823a2.5 2.5 0 0 1 2.829 2.829l.822.822zm-2.943 1.299.822.822a3.5 3.5 0 0 1-4.474-4.474l.823.823a2.5 2.5 0 0 0 2.829 2.829z"/>
    <path d="M3.35 5.47c-.18.16-.353.322-.518.487A13.134 13.134 0 0 0 1.172 8l.195.288c.335.48.83 1.12 1.465 1.755C4.121 11.332 5.881 12.5 8 12.5c.716 0 1.39-.133 2.02-.36l.77.772A7.029 7.029 0 0 1 8 13.5C3 13.5 0 8 0 8s.939-1.721 2.641-3.238l.708.709zm10.296 8.884-12-12 .708-.708 12 12-.708.708z"/>
  </svg>
);

const Register = () => {
  const [username, setUsername]               = useState("");
  const [email, setEmail]                     = useState("");
  const [phone, setPhone]                     = useState("");
  const [password, setPassword]               = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [role, setRole]                       = useState("client");
  const [loading, setLoading]                 = useState(false);
  const [showPassword, setShowPassword]       = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState({
    username: "", email: "", phone: "", password: "", confirmPassword: ""
  });

  const navigate = useNavigate();

  const API_URL = "http://localhost/database/infosec-master/infosec-master/infosec-master/infosec-master/public/react-api/index.php";

  const validateUsername        = (v) => !v ? "" : v.length > 100 ? "Max 100 characters" : !/^[a-zA-Z0-9_-]+$/.test(v) ? "Only letters, numbers, _ and - allowed" : "";
  const validateEmail           = (v) => !v ? "" : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? "Enter a valid email address" : "";
  const validatePhone           = (v) => !v ? "" : !/^[0-9\s\-\+\(\)]+$/.test(v) ? "Numbers, spaces, hyphens, +, () only" : "";
  const validatePassword        = (v) => !v ? "" : v.length < 8 ? "Min 8 characters" : v.length > 100 ? "Max 100 characters" : "";
  const validateConfirmPassword = (v) => !v ? "" : v !== password ? "Passwords do not match" : "";

  const handleUsernameChange        = (e) => { setUsername(e.target.value);        setErrors(p => ({ ...p, username:        validateUsername(e.target.value) })); };
  const handleEmailChange           = (e) => { setEmail(e.target.value);           setErrors(p => ({ ...p, email:           validateEmail(e.target.value) })); };
  const handlePhoneChange           = (e) => { setPhone(e.target.value);           setErrors(p => ({ ...p, phone:           validatePhone(e.target.value) })); };
  const handlePasswordChange        = (e) => { setPassword(e.target.value);        setErrors(p => ({ ...p, password:        validatePassword(e.target.value), confirmPassword: confirmPassword ? validateConfirmPassword(confirmPassword) : "" })); };
  const handleConfirmPasswordChange = (e) => { setConfirmPassword(e.target.value); setErrors(p => ({ ...p, confirmPassword: validateConfirmPassword(e.target.value) })); };

  const handleRegister = async (e) => {
    e.preventDefault();

    const usernameError        = validateUsername(username);
    const emailError           = validateEmail(email);
    const phoneError           = validatePhone(phone);
    const passwordError        = validatePassword(password);
    const confirmPasswordError = validateConfirmPassword(confirmPassword);

    if (!username || !email || !phone || !password || !confirmPassword) {
      alert("Please fill in all fields");
      return;
    }
    if (usernameError || emailError || phoneError || passwordError || confirmPasswordError) {
      alert("Please fix all validation errors before submitting");
      setErrors({ username: usernameError, email: emailError, phone: phoneError, password: passwordError, confirmPassword: confirmPasswordError });
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(API_URL, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: username.trim(), email: email.trim(), phone: phone.trim(), password, role: role.trim() }),
      });

      const data = await response.json();

      if (data.success) {
        alert(data.message);
        navigate(data.user.role === "employee" ? "/employee" : "/app");
      } else {
        alert(data.message);
      }
    } catch (error) {
      alert("Connection error. Make sure XAMPP is running.");
      console.error("Registration error:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">

      {/* ── Left Panel ── */}
      <div className="auth-left">
        <div className="auth-left-inner">
          <Link to="/login" className="auth-back">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
              <path fillRule="evenodd" d="M15 8a.5.5 0 0 0-.5-.5H2.707l3.147-3.146a.5.5 0 1 0-.708-.708l-4 4a.5.5 0 0 0 0 .708l4 4a.5.5 0 0 0 .708-.708L2.707 8.5H14.5A.5.5 0 0 0 15 8z"/>
            </svg>
            Back
          </Link>
          <div className="auth-brand-wrap">
            <img src="/UNIKO.png" alt="UNIKO Logo" className="auth-logo" />
            <p className="auth-brand-name">UNIKO</p>
            <p className="auth-brand-tag">Filipino Streetwear · Est. 2025</p>
          </div>
        </div>
      </div>

      {/* ── Right Panel ── */}
      <div className="auth-right">
        <form className="auth-form auth-form--register" onSubmit={handleRegister}>

          <div className="auth-form-header">
            <p className="auth-form-eyebrow">Join the community</p>
            <h2 className="auth-form-title">Create Account</h2>
          </div>

          {/* Role */}
          <div className="auth-field">
            <label className="auth-label">Register as</label>
            <select className="auth-select" value={role} onChange={(e) => setRole(e.target.value)} disabled={loading}>
              <option value="client">Client</option>
              <option value="employee">Employee</option>
            </select>
          </div>

          {/* Username */}
          <div className="auth-field">
            <label className="auth-label">Username</label>
            <input type="text" className={`auth-input ${errors.username ? "auth-input--error" : ""}`} placeholder="Letters, numbers, _ and - only" value={username} onChange={handleUsernameChange} disabled={loading} maxLength={100} required />
            {errors.username && <span className="auth-field-error">{errors.username}</span>}
          </div>

          {/* Email */}
          <div className="auth-field">
            <label className="auth-label">Email Address</label>
            <input type="email" className={`auth-input ${errors.email ? "auth-input--error" : ""}`} placeholder="your.email@example.com" value={email} onChange={handleEmailChange} disabled={loading} required />
            {errors.email && <span className="auth-field-error">{errors.email}</span>}
          </div>

          {/* Phone */}
          <div className="auth-field">
            <label className="auth-label">Phone Number</label>
            <input type="tel" className={`auth-input ${errors.phone ? "auth-input--error" : ""}`} placeholder="0912-345-6789" value={phone} onChange={handlePhoneChange} disabled={loading} required />
            {errors.phone && <span className="auth-field-error">{errors.phone}</span>}
          </div>

          {/* Password */}
          <div className="auth-field">
            <label className="auth-label">Password</label>
            <div className="auth-input-group">
              <input type={showPassword ? "text" : "password"} className={`auth-input ${errors.password ? "auth-input--error" : ""}`} placeholder="Min 8 characters" value={password} onChange={handlePasswordChange} disabled={loading} minLength={8} maxLength={100} required />
              <button type="button" className="auth-eye" onClick={() => setShowPassword(!showPassword)} disabled={loading}>
                {showPassword ? <EyeSlashIcon /> : <EyeIcon />}
              </button>
            </div>
            {errors.password && <span className="auth-field-error">{errors.password}</span>}
          </div>

          {/* Confirm Password */}
          <div className="auth-field">
            <label className="auth-label">Confirm Password</label>
            <div className="auth-input-group">
              <input type={showConfirmPassword ? "text" : "password"} className={`auth-input ${errors.confirmPassword ? "auth-input--error" : ""}`} placeholder="Repeat your password" value={confirmPassword} onChange={handleConfirmPasswordChange} disabled={loading} minLength={8} maxLength={100} required />
              <button type="button" className="auth-eye" onClick={() => setShowConfirmPassword(!showConfirmPassword)} disabled={loading}>
                {showConfirmPassword ? <EyeSlashIcon /> : <EyeIcon />}
              </button>
            </div>
            {errors.confirmPassword && <span className="auth-field-error">{errors.confirmPassword}</span>}
          </div>

          <button type="submit" className="auth-btn-primary" disabled={loading}>
            {loading ? "Creating Account..." : "Create Account"}
          </button>

          <div className="auth-switch">
            Already have an account?{" "}
            <Link to="/login" className="auth-switch-link">Sign In</Link>
          </div>

        </form>
      </div>
    </div>
  );
};

export default Register;