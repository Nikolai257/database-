import React, { useState, useEffect } from "react";

const BASE_URL = "http://localhost/database/infosec-master/infosec-master/infosec-master/infosec-master/public/react-api";

export default function SuperAdmin() {
  const [admins, setAdmins] = useState([]);
  const [newUsername, setNewUsername] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");

  const [editingId, setEditingId] = useState(null);
  const [editUsername, setEditUsername] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editPassword, setEditPassword] = useState("");

  useEffect(() => {
    fetchAdmins();
  }, []);

  const fetchAdmins = () => {
    fetch(`${BASE_URL}/superadmin.php?action=fetch`)
      .then((res) => res.json())
      .then((data) => setAdmins(data))
      .catch((err) => console.error("Error fetching admins:", err));
  };

  const addAdmin = (e) => {
    e.preventDefault();

    const formData = new FormData();
    formData.append("username", newUsername);
    formData.append("email", newEmail);
    formData.append("password", newPassword);

    fetch(`${BASE_URL}/superadmin.php?action=add`, {
      method: "POST",
      body: formData,
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          alert("Admin added successfully!");
          fetchAdmins();
          setNewUsername("");
          setNewEmail("");
          setNewPassword("");
        } else {
          alert("Error adding admin: " + data.error);
        }
      })
      .catch((err) => console.error("Error adding admin:", err));
  };

  const startEdit = (admin) => {
    setEditingId(admin.id);
    setEditUsername(admin.username);
    setEditEmail(admin.email);
    setEditPassword("");
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditUsername("");
    setEditEmail("");
    setEditPassword("");
  };

  const updateAdmin = (id) => {
    const formData = new FormData();
    formData.append("id", id);
    formData.append("username", editUsername);
    formData.append("email", editEmail);
    if (editPassword) {
      formData.append("password", editPassword);
    }

    fetch(`${BASE_URL}/superadmin.php?action=update`, {
      method: "POST",
      body: formData,
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          alert("Admin updated successfully!");
          fetchAdmins();
          cancelEdit();
        } else {
          alert("Error updating admin: " + data.error);
        }
      })
      .catch((err) => console.error("Error updating admin:", err));
  };

  const deleteAdmin = (id, username) => {
    if (!confirm(`Are you sure you want to delete admin "${username}"?`)) return;

    const formData = new FormData();
    formData.append("id", id);

    fetch(`${BASE_URL}/superadmin.php?action=delete`, {
      method: "POST",
      body: formData,
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          alert("Admin deleted successfully!");
          fetchAdmins();
        } else {
          alert("Error deleting admin: " + data.error);
        }
      })
      .catch((err) => console.error("Error deleting admin:", err));
  };

  return (
    <div className="container py-5">
      <h2 className="fw-bold text-center mb-4">Super Admin Dashboard</h2>

      <div className="card shadow-sm mb-4">
        <div className="card-body">
          <h5 className="fw-bold mb-3">Add New Admin</h5>
          <form onSubmit={addAdmin} className="row g-3">
            <div className="col-md-4">
              <input
                type="text"
                className="form-control"
                placeholder="Username"
                value={newUsername}
                onChange={(e) => setNewUsername(e.target.value)}
                required
              />
            </div>
            <div className="col-md-4">
              <input
                type="email"
                className="form-control"
                placeholder="Email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                required
              />
            </div>
            <div className="col-md-4">
              <input
                type="password"
                className="form-control"
                placeholder="Password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
            </div>
            <div className="col-12 d-grid">
              <button type="submit" className="btn btn-dark">
                Add Admin
              </button>
            </div>
          </form>
        </div>
      </div>

      <div className="table-responsive">
        <table className="table table-bordered table-hover shadow-sm">
          <thead className="table-dark">
            <tr>
              <th>#</th>
              <th>Username</th>
              <th>Email</th>
              <th>Role</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {admins.map((admin, index) => (
              <tr key={admin.id}>
                <td>{index + 1}</td>
                <td>
                  {editingId === admin.id ? (
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      value={editUsername}
                      onChange={(e) => setEditUsername(e.target.value)}
                    />
                  ) : (
                    admin.username
                  )}
                </td>
                <td>
                  {editingId === admin.id ? (
                    <input
                      type="email"
                      className="form-control form-control-sm"
                      value={editEmail}
                      onChange={(e) => setEditEmail(e.target.value)}
                    />
                  ) : (
                    admin.email
                  )}
                </td>
                <td>
                  <span className={`badge ${admin.role === "superadmin" ? "bg-success" : "bg-secondary"}`}>
                    {admin.role}
                  </span>
                </td>
                <td>
                  {editingId === admin.id ? (
                    <div className="d-flex gap-2">
                      <input
                        type="password"
                        className="form-control form-control-sm"
                        placeholder="New password (optional)"
                        value={editPassword}
                        onChange={(e) => setEditPassword(e.target.value)}
                      />
                      <button className="btn btn-sm btn-success" onClick={() => updateAdmin(admin.id)}>
                        Save
                      </button>
                      <button className="btn btn-sm btn-secondary" onClick={cancelEdit}>
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <div className="d-flex gap-2">
                      <button className="btn btn-sm btn-primary" onClick={() => startEdit(admin)}>
                        Edit
                      </button>
                      <button className="btn btn-sm btn-danger" onClick={() => deleteAdmin(admin.id, admin.username)}>
                        Delete
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}