import React, { useState } from "react";
import { useNavigate } from "react-router-dom";

export default function SuperAdminLogin() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const handleLogin = (e) => {
    e.preventDefault();

    // Mock credentials
    const superadminEmail = "superadmin@uniko.com";
    const superadminPass = "superadmin123";

    if (email === superadminEmail && password === superadminPass) {
      // Store user info in localStorage
      localStorage.setItem("adminRole", "superadmin");
      localStorage.setItem("adminUsername", "Super Admin");
      
      // Redirect to dashboard
      navigate("/superadmindash");
    } else {
      setError("Invalid credentials");
    }
  };

  return (
    <div
      className="d-flex justify-content-center align-items-center"
      style={{ minHeight: "100vh", backgroundColor: "#f5f5f5" }}
    >
      <div className="card p-4 shadow" style={{ width: "350px" }}>
        <h3 className="text-center mb-3 fw-bold">Superadmin Login</h3>

        <form onSubmit={handleLogin}>
          <div className="mb-3">
            <label className="form-label">Email</label>
            <input
              type="email"
              className="form-control"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter email"
            />
          </div>

          <div className="mb-3">
            <label className="form-label">Password</label>
            <input
              type="password"
              className="form-control"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
            />
          </div>

          {error && <p className="text-danger text-center">{error}</p>}

          <button type="submit" className="btn btn-dark w-100 mt-2">
            Login
          </button>

          <div className="text-center mt-3">
            <a 
              href="/adminlogin" 
              className="text-primary text-decoration-none"
              style={{ cursor: "pointer" }}
            >
              Back to Admin Login
            </a>
          </div>
        </form>
      </div>
    </div>
  );
}