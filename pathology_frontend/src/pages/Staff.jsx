import { useEffect, useState } from "react";
import api from "../api/axios";

export default function Staff() {
  const role = localStorage.getItem("user_role");

  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState({
    username: "",
    password: "",
    email: "",
    first_name: "",
    last_name: "",
    role: "RECEPTIONIST",
  });

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({
    email: "",
    first_name: "",
    last_name: "",
    role: "RECEPTIONIST",
  });

  useEffect(() => {
    const fetchStaff = async () => {
      try {
        setError("");
        const res = await api.get("staff/");
        setStaffList(res.data || []);
      } catch (err) {
        console.error("Failed to load staff:", err);
        setError("Failed to load staff list.");
      } finally {
        setLoading(false);
      }
    };
    fetchStaff();
  }, []);

  if (role !== "ADMIN") {
    return (
      <div className="page-content">
        <h1 className="page-title">Staff Management</h1>
        <p className="page-subtitle">
          You do not have permission to view this page.
        </p>
      </div>
    );
  }

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!form.username.trim() || !form.password.trim()) {
      setError("Username and password are required.");
      return;
    }

    try {
      
      const res = await api.post("staff/", form);
      setStaffList((prev) => [...prev, res.data]);
      setSuccess("Staff user created successfully.");
      setForm({
        username: "",
        password: "",
        email: "",
        first_name: "",
        last_name: "",
        role: "RECEPTIONIST",
      });
    } catch (err) {
      console.error("Failed to create staff user:", err);
      setError("Failed to create staff user.");
    }
  };

  const startEdit = (s) => {
    setEditingId(s.id);
    setEditForm({
      email: s.user.email || "",
      first_name: s.user.first_name || "",
      last_name: s.user.last_name || "",
      role: s.role || "RECEPTIONIST",
    });
    setError("");
    setSuccess("");
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditForm({
      email: "",
      first_name: "",
      last_name: "",
      role: "RECEPTIONIST",
    });
  };

  const handleEditChange = (e) => {
    setEditForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleUpdate = async (id) => {
    setError("");
    setSuccess("");

    try {
      const payload = {
        email: editForm.email,
        first_name: editForm.first_name,
        last_name: editForm.last_name,
        role: editForm.role,
      };

      const res = await api.put(`staff/${id}/`, payload);
      setStaffList((prev) =>
        prev.map((s) => (s.id === id ? res.data : s))
      );
      setSuccess("Staff details updated successfully.");
      cancelEdit();
    } catch (err) {
      console.error("Failed to update staff:", err);
      setError("Failed to update staff details.");
    }
  };


  const handleDelete = async (id) => {
    if (!window.confirm("Remove this staff user?")) return;
    setError("");
    setSuccess("");

    try {
      await api.delete(`staff/${id}/`);
      setStaffList((prev) => prev.filter((s) => s.id !== id));
      setSuccess("Staff user removed.");
    } catch (err) {
      console.error("Failed to delete staff:", err);
      setError("Failed to delete staff user.");
    }
  };

  return (
    <div className="page-content staff-page">
      <div className="page-header-row">
        <div>
          <h1 className="page-title">Staff Management</h1>
          <p className="page-subtitle">
            Appoint, update and manage system staff accounts.
          </p>
        </div>
        <div className="page-meta-text">
          Total staff: <strong>{staffList.length}</strong>
        </div>
      </div>

      {error && (
        <div className="alert-error" style={{ marginBottom: 12 }}>
          {error}
        </div>
      )}
      {success && (
        <div className="alert-success" style={{ marginBottom: 12 }}>
          {success}
        </div>
      )}

      {/* Staff list */}
      <div className="card-section">
        <div className="page-toolbar">
          <span style={{ fontWeight: 500 }}>Existing Staff</span>
        </div>

        {loading ? (
          <p>Loading...</p>
        ) : staffList.length === 0 ? (
          <p style={{ fontSize: 13, color: "#6b7280" }}>No staff yet.</p>
        ) : (
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Username</th>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th style={{ width: 160 }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {staffList.map((s) => (
                  <tr key={s.id}>
                    <td>{s.id}</td>
                    <td>{s.user.username}</td>
                    <td>
                      {s.user.first_name} {s.user.last_name}
                    </td>
                    <td>
                      {editingId === s.id ? (
                        <input
                          className="form-input"
                          name="email"
                          value={editForm.email}
                          onChange={handleEditChange}
                        />
                      ) : (
                        s.user.email
                      )}
                    </td>
                    <td>
                      {editingId === s.id ? (
                        <select
                          className="form-select"
                          name="role"
                          value={editForm.role}
                          onChange={handleEditChange}
                        >
                          <option value="ADMIN">Administrator</option>
                          <option value="PATHOLOGIST">Pathologist</option>
                          <option value="RECEPTIONIST">Receptionist</option>
                        </select>
                      ) : (
                        s.role
                      )}
                    </td>
                    <td>
                      {editingId === s.id ? (
                        <>
                          <button
                            type="button"
                            className="secondary-btn"
                            style={{ marginRight: 6 }}
                            onClick={() => handleUpdate(s.id)}
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            className="secondary-btn"
                            onClick={cancelEdit}
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            className="secondary-btn"
                            style={{ marginRight: 6 }}
                            onClick={() => startEdit(s)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="secondary-btn"
                            onClick={() => handleDelete(s.id)}
                          >
                            Delete
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create staff user */}
      <div className="card-section">
        <div className="page-toolbar">
          <span style={{ fontWeight: 500 }}>Appoint New Staff</span>
        </div>

        <form onSubmit={handleCreate}>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Username *</label>
              <input
                name="username"
                className="form-input"
                value={form.username}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Password *</label>
              <input
                type="password"
                name="password"
                className="form-input"
                value={form.password}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Email</label>
              <input
                type="email"
                name="email"
                className="form-input"
                value={form.email}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label className="form-label">First Name</label>
              <input
                name="first_name"
                className="form-input"
                value={form.first_name}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Last Name</label>
              <input
                name="last_name"
                className="form-input"
                value={form.last_name}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Role</label>
              <select
                name="role"
                className="form-select"
                value={form.role}
                onChange={handleChange}
              >
                <option value="ADMIN">Administrator</option>
                <option value="PATHOLOGIST">Pathologist</option>
                <option value="RECEPTIONIST">Receptionist</option>
              </select>
            </div>
          </div>

          <div className="form-actions">
            <button type="submit" className="btn-primary">
              Create Staff User
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
