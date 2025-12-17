import { useEffect, useState } from "react";
import api from "../api/axios";

export default function Patients() {
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [genderFilter, setGenderFilter] = useState("ALL");

  const [form, setForm] = useState({
    patient_id: "",
    first_name: "",
    last_name: "",
    date_of_birth: "",
    gender: "M",
    contact_no: "",
    email: "",
    address: "",
  });
  const [editingId, setEditingId] = useState(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const role = localStorage.getItem("user_role");

  useEffect(() => {
    const fetchPatients = async () => {
      try {
        setError("");
        const res = await api.get("patients/");
        setPatients(res.data || []);
      } catch (err) {
        console.error("Failed to fetch patients:", err);
        setError("Failed to load patients. Please try again later.");
      } finally {
        setLoading(false);
      }
    };

    fetchPatients();
  }, []);

  const resetForm = () => {
    setForm({
      patient_id: "",
      first_name: "",
      last_name: "",
      date_of_birth: "",
      gender: "M",
      contact_no: "",
      email: "",
      address: "",
    });
    setEditingId(null);
    setError("");
    setSuccess("");
  };

  const startEdit = (p) => {
    setEditingId(p.id);
    setForm({
      patient_id: p.patient_id || "",
      first_name: p.first_name || "",
      last_name: p.last_name || "",
      date_of_birth: p.date_of_birth || "",
      gender: p.gender || "M",
      contact_no: p.contact_no || "",
      email: p.email || "",
      address: p.address || "",
    });
    setError("");
    setSuccess("");
  };

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    try {
      if (editingId) {
        const res = await api.put(`patients/${editingId}/`, form);
        setPatients((prev) =>
          prev.map((p) => (p.id === editingId ? res.data : p))
        );
        setSuccess("Patient updated successfully.");
      } else {
        const res = await api.post("patients/", form);
        setPatients((prev) => [res.data, ...prev]);
        setSuccess("Patient created successfully.");
      }
      resetForm();
    } catch (err) {
      console.error("Failed to save patient:", err);
      setError("Failed to save patient. Please check the inputs.");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this patient record?")) return;
    try {
      await api.delete(`patients/${id}/`);
      setPatients((prev) => prev.filter((p) => p.id !== id));
    } catch (err) {
      console.error("Failed to delete patient:", err);
      alert("Failed to delete patient.");
    }
  };

  const filteredPatients = patients.filter((p) => {
    const fullName = `${p.first_name || ""} ${p.last_name || ""}`.toLowerCase();
    const matchesName = fullName.includes(search.toLowerCase());

    const matchesGender =
      genderFilter === "ALL" ||
      (genderFilter === "Male" && p.gender === "M") ||
      (genderFilter === "Female" && p.gender === "F") ||
      (genderFilter === "Other" && p.gender === "O");

    return matchesName && matchesGender;
  });

  if (loading) {
    return (
      <div className="page page-center">
        <p className="page-message">Loading patients...</p>
      </div>
    );
  }

  return (
    <div className="page patients-page">
      {/* Header */}
      <header className="page-header">
        <div>
          <h1 className="page-title">Patients</h1>
          <p className="page-subtitle">
            Manage registered patients and their basic information.
          </p>
        </div>
        <div className="page-meta">
          Total registered: <strong>{patients.length}</strong>
        </div>
      </header>

      {/* Fetch error */}
      {error && !editingId && (
        <div className="alert alert-error alert-block">{error}</div>
      )}

      {/* Patients list */}
      <section className="card-section">
        <div className="page-toolbar">
          <div className="page-toolbar-info">
            Showing <strong>{filteredPatients.length}</strong> of{" "}
            <strong>{patients.length}</strong> patients
          </div>

          <div className="page-toolbar-actions">
            <select
              className="form-select"
              value={genderFilter}
              onChange={(e) => setGenderFilter(e.target.value)}
            >
              <option value="ALL">All genders</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>

            <input
              className="form-input"
              placeholder="Search by name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="table-wrapper">
          <table className="table">
            <thead>
              <tr>
                <th>Patient ID</th>
                <th>Full Name</th>
                <th>Date of Birth</th>
                <th>Gender</th>
                <th>Contact</th>
                {role === "ADMIN" && <th>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {filteredPatients.map((p) => (
                <tr key={p.id}>
                  <td>{p.patient_id}</td>
                  <td>
                    <div className="table-primary-text">
                      {(p.first_name || "") + " " + (p.last_name || "")}
                    </div>
                  </td>
                  <td>{p.date_of_birth}</td>
                  <td>
                    {p.gender === "M"
                      ? "Male"
                      : p.gender === "F"
                      ? "Female"
                      : "Other"}
                  </td>
                  <td>{p.contact_no}</td>
                  {role === "ADMIN" && (
                    <td>
                      <div className="table-actions">
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={() => startEdit(p)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn-secondary btn-danger"
                          onClick={() => handleDelete(p.id)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}

              {filteredPatients.length === 0 && (
                <tr>
                  <td colSpan={role === "ADMIN" ? 6 : 5}>
                    <span className="table-empty-text">
                      No patients match the current filters.
                    </span>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Create / Edit form */}
      {(role === "ADMIN" || role === "RECEPTIONIST") && (
        <section className="card-section">
          <div className="page-toolbar">
            <div className="page-toolbar-title">
              {editingId ? "Edit Patient" : "Add New Patient"}
            </div>
          </div>

          <form onSubmit={handleSubmit} className="form">
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Patient ID (numeric)</label>
                <input
                  className="form-input"
                  type="number"
                  name="patient_id"
                  value={form.patient_id}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">First Name</label>
                <input
                  className="form-input"
                  name="first_name"
                  value={form.first_name}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Last Name</label>
                <input
                  className="form-input"
                  name="last_name"
                  value={form.last_name}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Date of Birth</label>
                <input
                  className="form-input"
                  type="date"
                  name="date_of_birth"
                  value={form.date_of_birth}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Gender</label>
                <select
                  className="form-select"
                  name="gender"
                  value={form.gender}
                  onChange={handleChange}
                >
                  <option value="M">Male</option>
                  <option value="F">Female</option>
                  <option value="O">Other</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Contact Number</label>
                <input
                  className="form-input"
                  name="contact_no"
                  value={form.contact_no}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Email</label>
                <input
                  className="form-input"
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group form-group-full">
                <label className="form-label">Address</label>
                <textarea
                  className="form-input"
                  name="address"
                  value={form.address}
                  onChange={handleChange}
                />
              </div>
            </div>

            {error && (
              <div className="alert alert-error alert-inline">{error}</div>
            )}
            {success && (
              <div className="alert alert-success alert-inline">{success}</div>
            )}

            <div className="form-actions">
              {editingId && (
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={resetForm}
                >
                  Cancel
                </button>
              )}
              <button type="submit" className="btn-primary">
                {editingId ? "Update Patient" : "Add Patient"}
              </button>
            </div>
          </form>
        </section>
      )}
    </div>
  );
}
