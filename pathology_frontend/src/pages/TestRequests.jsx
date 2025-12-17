import { useEffect, useState } from "react";
import api from "../api/axios";

const TEST_TYPE_OPTIONS = [
  "Full Blood Count (FBC)",
  "Liver Function Test (LFT)",
  "Renal Function Test (RFT)",
  "Blood Glucose (Fasting)",
  "Blood Glucose (Random)",
  "Lipid Profile",
  "Thyroid Function Test (TFT)",
  "Urine Routine",
  "Urine Culture & Sensitivity",
  "Stool Routine",
  "COVID-19 RT-PCR",
  "Malaria Parasite Test",
  "Widal Test",
  "HBsAg",
  "HIV Screening",
];

export default function TestRequests() {
  const [testRequests, setTestRequests] = useState([]);
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const role = localStorage.getItem("user_role");

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null); // null = create, id = edit

  const [form, setForm] = useState({
    patient: "",
    test_type: "",
    priority: "ROUTINE",
    due_date: "",
    notes: "",
  });

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const fetchData = async () => {
      try {
        setError("");
        const [reqRes, patRes] = await Promise.all([
          api.get("test-requests/"),
          api.get("patients/"),
        ]);
        setTestRequests(reqRes.data || []);
        setPatients(patRes.data || []);
      } catch (err) {
        console.error("Failed to fetch test requests:", err);
        setError("Failed to load test requests. Please try again later.");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const updateForm = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const resetForm = () => {
    setForm({
      patient: "",
      test_type: "",
      priority: "ROUTINE",
      due_date: "",
      notes: "",
    });
    setEditingId(null);
    setError("");
  };

  const openCreateModal = () => {
    resetForm();
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!form.patient || !form.test_type.trim()) {
      setError("Please fill all required fields.");
      return;
    }

    try {
      const payload = {
        patient: form.patient,
        test_type: form.test_type,
        priority: form.priority,
        due_date: form.due_date || null,
        notes: form.notes,
      };

      let res;
      if (editingId) {
       
        res = await api.put(`test-requests/${editingId}/`, payload);
        const updated = res.data;
        setTestRequests((prev) =>
          prev.map((t) => (t.id === editingId ? updated : t))
        );
        setSuccess("Test request updated successfully.");
      } else {
       
        res = await api.post("test-requests/", payload);
        setTestRequests((prev) => [res.data, ...prev]);
        setSuccess("Test request created successfully.");
      }

      closeModal();
      resetForm();
      setTimeout(() => setSuccess(""), 2000);
    } catch (err) {
      console.error("Failed to submit test request:", err);
      setError(
        editingId
          ? "Failed to update test request."
          : "Failed to create test request."
      );
    }
  };


  const handleEditClick = (t) => {
    
    setForm({
      patient: t.patient,
      test_type: t.test_type || "",
      priority: t.priority || "ROUTINE",
      due_date: t.due_date || "",
      notes: t.notes || "",
    });
    setEditingId(t.id);
    setError("");
    setShowModal(true);
  };

  const handleDeleteClick = async (t) => {
    if (!window.confirm(`Delete test request #${t.id}?`)) return;

    setError("");
    setSuccess("");

    try {
      await api.delete(`test-requests/${t.id}/`);
      setTestRequests((prev) => prev.filter((req) => req.id !== t.id));
      setSuccess("Test request deleted successfully.");
      setTimeout(() => setSuccess(""), 2000);
    } catch (err) {
      console.error("Failed to delete test request:", err);
      setError("Failed to delete test request.");
    }
  };

  const filteredRequests = testRequests.filter((t) => {
    const term = search.toLowerCase().trim();

    const patientMatch =
      (t.patient_name && t.patient_name.toLowerCase().includes(term)) ||
      (t.patient && String(t.patient).includes(term));

    const matchesSearch =
      !term ||
      (t.test_type && t.test_type.toLowerCase().includes(term)) ||
      patientMatch;

    const matchesStatus =
      statusFilter === "ALL" || t.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const statusChipClass = (status) => {
    if (status === "VERIFIED") return "status-chip status-chip-verified";
    if (status === "COMPLETED") return "status-chip status-chip-completed";
    if (status === "IN_PROGRESS") return "status-chip status-chip-inprogress";
    return "status-chip status-chip-pending";
  };

  if (loading) {
    return (
      <div className="page page-center">
        <p className="page-message">Loading test requests...</p>
      </div>
    );
  }

  const canCreate = role === "ADMIN" || role === "RECEPTIONIST";
  const canEdit = role === "ADMIN" || role === "RECEPTIONIST";
  const canDelete = role === "ADMIN";

  const testTypeOptions = (() => {
    const base = [...TEST_TYPE_OPTIONS];
    const current = form.test_type;
    if (current && !base.includes(current)) {
      base.push(current);
    }
    return base;
  })();

  return (
    <div className="page test-requests-page">
      {/* HEADER */}
      <header className="page-header">
        <div>
          <h1 className="page-title">Test Requests</h1>
          <p className="page-subtitle">
            Create and review lab test requests for registered patients.
          </p>
        </div>

        <div className="page-header-right">
          <div className="page-meta">
            Total requests: <strong>{testRequests.length}</strong>
          </div>

          {canCreate && (
            <button className="btn-primary" onClick={openCreateModal}>
              + Create Test Request
            </button>
          )}
        </div>
      </header>

      {/* Global alerts */}
      {error && !showModal && (
        <div className="alert alert-error alert-block">{error}</div>
      )}
      {success && (
        <div className="alert alert-success alert-block">{success}</div>
      )}

      {/* CREATE / EDIT FORM MODAL */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal-card">
            <div className="modal-header">
              <h2 className="modal-title">
                {editingId ? "Edit Test Request" : "Create Test Request"}
              </h2>
            </div>

            <form onSubmit={handleSubmit} className="form modal-form">
              <div className="form-grid">
                {/* Patient */}
                <div className="form-group">
                  <label className="form-label">Patient *</label>
                  <select
                    className="form-select"
                    value={form.patient}
                    onChange={(e) => updateForm("patient", e.target.value)}
                    required
                    disabled={!!editingId} // usually you don't change patient on edit
                  >
                    <option value="">-- Select Patient --</option>
                    {patients.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.patient_id} - {p.first_name} {p.last_name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Test Type (dropdown) */}
                <div className="form-group">
                  <label className="form-label">Test Type *</label>
                  <select
                    className="form-select"
                    value={form.test_type}
                    onChange={(e) => updateForm("test_type", e.target.value)}
                    required
                  >
                    <option value="">-- Select Test Type --</option>
                    {testTypeOptions.map((tt) => (
                      <option key={tt} value={tt}>
                        {tt}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Priority */}
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select
                    className="form-select"
                    value={form.priority}
                    onChange={(e) => updateForm("priority", e.target.value)}
                  >
                    <option value="ROUTINE">Routine</option>
                    <option value="URGENT">Urgent</option>
                    <option value="STAT">STAT</option>
                  </select>
                </div>

                {/* Due Date */}
                <div className="form-group">
                  <label className="form-label">Due Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={form.due_date}
                    onChange={(e) => updateForm("due_date", e.target.value)}
                  />
                </div>

                {/* Notes */}
                <div className="form-group form-group-full">
                  <label className="form-label">Notes</label>
                  <textarea
                    className="form-textarea"
                    value={form.notes}
                    onChange={(e) => updateForm("notes", e.target.value)}
                  />
                </div>
              </div>

              {error && showModal && (
                <div className="alert alert-error alert-inline">{error}</div>
              )}

              <div className="form-actions">
                <button className="btn-primary" type="submit">
                  {editingId ? "Update" : "Create"}
                </button>
                <button
                  className="btn-secondary"
                  type="button"
                  onClick={closeModal}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TABLE */}
      <section className="card-section">
        <div className="page-toolbar">
          <div className="page-toolbar-info">
            Showing <strong>{filteredRequests.length}</strong> of{" "}
            <strong>{testRequests.length}</strong> requests
          </div>

          <div className="page-toolbar-actions">
            <select
              className="form-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="ALL">All statuses</option>
              <option value="PENDING">Pending</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="COMPLETED">Completed</option>
              <option value="VERIFIED">Verified</option>
            </select>

            <input
              className="form-input"
              placeholder="Search by patient or test type..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {testRequests.length === 0 ? (
          <p className="card-empty">No test requests found.</p>
        ) : (
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Patient</th>
                  <th>Test Type</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Requested On</th>
                  {(canEdit || canDelete) && <th>Actions</th>}
                </tr>
              </thead>

              <tbody>
                {filteredRequests.map((t) => (
                  <tr key={t.id}>
                    <td>{t.id}</td>
                    <td>
                      <div className="table-primary-text">
                        {t.patient_name}
                      </div>
                      <div className="table-secondary-text">
                        ID: {t.patient}
                      </div>
                    </td>
                    <td>{t.test_type}</td>
                    <td>{t.priority}</td>
                    <td>
                      <span className={statusChipClass(t.status)}>
                        {t.status}
                      </span>
                    </td>
                    <td>{t.request_date}</td>
                    {(canEdit || canDelete) && (
                      <td>
                        <div className="table-actions">
                          {canEdit && (
                            <button
                              type="button"
                              className="btn-table btn-table-edit"
                              onClick={() => handleEditClick(t)}
                            >
                              Edit
                            </button>
                          )}
                          {canDelete && (
                            <button
                              type="button"
                              className="btn-table btn-table-delete"
                              onClick={() => handleDeleteClick(t)}
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
