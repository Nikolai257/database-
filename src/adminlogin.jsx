import React, { useState } from "react";
import { useNavigate } from "react-router-dom";

const BASE_URL =
  "http://localhost/database/infosec-master/infosec-master/infosec-master/infosec-master/public/react-api";

export default function AdminLogin() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    const mockAdmins = [
      {
        email: "admin@uniko.com",
        password: "admin123",
        username: "Admin",
        role: "admin",
      },
      {
        email: "manager@uniko.com",
        password: "manager123",
        username: "Manager",
        role: "admin",
      },
    ];

    const matchedAdmin = mockAdmins.find(
      (admin) => admin.email === email && admin.password === password
    );

    if (matchedAdmin) {
      setLoading(false);
      localStorage.setItem("adminRole", matchedAdmin.role);
      localStorage.setItem("adminUsername", matchedAdmin.username);
      navigate("/admindash");
      return;
    }

    const formData = new FormData();
    formData.append("email", email);
    formData.append("password", password);

    fetch(`${BASE_URL}/superadmin.php?action=login`, {
      method: "POST",
      body: formData,
    })
      .then((res) => res.json())
      .then((data) => {
        setLoading(false);

        if (data.success) {
          if (data.role === "admin") {
            localStorage.setItem("adminRole", data.role);
            localStorage.setItem("adminUsername", data.username);
            navigate("/admindash");
          } else {
            setError(
              "This login is for admins only. Please use superadmin login."
            );
          }
        } else {
          setError(data.error || "Invalid credentials");
        }
      })
      .catch((err) => {
        setLoading(false);
        console.error("Login error:", err);
        setError("Connection error. Please try again.");
      });
  };

  return (
    <div
      className="d-flex justify-content-center align-items-center"
      style={{ minHeight: "100vh", backgroundColor: "#f5f5f5" }}
    >
      <div className="card p-4 shadow" style={{ width: "350px" }}>
        <h3 className="text-center mb-3 fw-bold">Admin Login</h3>

        

        <form onSubmit={handleLogin}>
          <div className="mb-3">
            <label className="form-label">Admin Email</label>
            <input
              type="email"
              className="form-control"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter admin email"
              disabled={loading}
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
              disabled={loading}
            />
          </div>

          {error && (
            <p className="text-danger text-center">{error}</p>
          )}

          <button
            type="submit"
            className="btn btn-dark w-100 mt-2"
            disabled={loading}
          >
            {loading ? "Logging in..." : "Login"}
          </button>

          <div className="text-center mt-3">
            <a
              href="/superadmin-login"
              className="text-primary text-decoration-none"
              style={{ cursor: "pointer" }}
            >
              Superadmin Login
            </a>
          </div>
        </form>
      </div>
    </div>
  );
}