import { useEffect, useState } from "react";
import api from "../api/axios";

const SAMPLE_TYPE_OPTIONS = [
  "Blood",
  "Serum",
  "Plasma",
  "Urine",
  "24-hour Urine",
  "Stool",
  "Sputum",
  "Throat Swab",
  "Nasal Swab",
  "Wound Swab",
  "Cerebrospinal Fluid (CSF)",
  "Pleural Fluid",
  "Ascitic Fluid",
];

export default function SampleCollection() {
  const [testRequests, setTestRequests] = useState([]);
  const [samples, setSamples] = useState([]);
  const [loading, setLoading] = useState(true);

  const [showModal, setShowModal] = useState(false);
  const [editingSampleId, setEditingSampleId] = useState(null);

  const [form, setForm] = useState({
    test_request: "",
    sample_type: "",
    collection_date: "",
    notes: "",
  });

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const role = localStorage.getItem("user_role");

  const isAllowed = role === "ADMIN" || role === "PATHOLOGIST";

  const canEdit = role === "ADMIN" || role === "PATHOLOGIST";
  const canDelete = role === "ADMIN";


  useEffect(() => {
    const fetchData = async () => {
      try {
        setError("");
        const [reqRes, sampRes] = await Promise.all([
          api.get("test-requests/"),
          api.get("samples/"),
        ]);
        setTestRequests(reqRes.data || []);
        setSamples(sampRes.data || []);
      } catch (err) {
        console.error("Failed to load sample collection data:", err);
        setError(
          "Failed to load test requests or samples. Please try again later."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const eligibleRequests = testRequests.filter((t) => t.status === "PENDING");

  const updateForm = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const resetForm = () => {
    setForm({
      test_request: "",
      sample_type: "",
      collection_date: "",
      notes: "",
    });
    setEditingSampleId(null);
    setError("");
    setSuccess("");
  };

  const openCreateModal = () => {
    resetForm();
    setShowModal(true);
  };

  const openEditModal = (sample) => {
    setForm({
      test_request: sample.test_request, // keep as ID
      sample_type: sample.sample_type || "",
      collection_date: sample.collection_date || "",
      notes: sample.notes || "",
    });
    setEditingSampleId(sample.id);
    setError("");
    setSuccess("");
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
  };

  const refreshData = async () => {
    try {
      const [reqRes, sampRes] = await Promise.all([
        api.get("test-requests/"),
        api.get("samples/"),
      ]);
      setTestRequests(reqRes.data || []);
      setSamples(sampRes.data || []);
    } catch (err) {
      console.error("Failed to refresh data:", err);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!form.test_request || !form.sample_type.trim()) {
      setError("Please fill all required fields.");
      return;
    }

    try {
      const todayStr = new Date().toISOString().slice(0, 10);
      const payload = {
        test_request: form.test_request,
        sample_type: form.sample_type,
        collection_date: form.collection_date || todayStr,
        notes: form.notes,
      };

      if (editingSampleId) {
        
        await api.put(`samples/${editingSampleId}/`, payload);
        setSuccess("Sample updated successfully.");
      } else {
      
        await api.post("samples/", payload);
        setSuccess("Sample collected successfully.");
      }

      await refreshData();
      closeModal();
      resetForm();
    } catch (err) {
      console.error("Failed to save sample:", err);
      setError(
        editingSampleId
          ? "Failed to update sample."
          : "Failed to collect sample."
      );
    }
  };

  const handleDelete = async (sample) => {
    if (!window.confirm(`Delete sample #${sample.id}?`)) return;

    setError("");
    setSuccess("");

    try {
      await api.delete(`samples/${sample.id}/`);
      setSamples((prev) => prev.filter((s) => s.id !== sample.id));
      setSuccess("Sample deleted successfully.");
      setTimeout(() => setSuccess(""), 2000);
    } catch (err) {
      console.error("Failed to delete sample:", err);
      setError("Failed to delete sample.");
    }
  };

  const requestOptions = (() => {
    const base = [...eligibleRequests];
    const currentId = form.test_request;
    if (currentId) {
      const alreadyIncluded = base.some((t) => String(t.id) === String(currentId));
      if (!alreadyIncluded) {
        const currentReq = testRequests.find(
          (t) => String(t.id) === String(currentId)
        );
        if (currentReq) {
          base.push(currentReq);
        }
      }
    }
    return base;
  })();

  const sampleTypeOptions = (() => {
    const base = [...SAMPLE_TYPE_OPTIONS];
    const current = form.sample_type;
    if (current && !base.includes(current)) {
      base.push(current);
    }
    return base;
  })();

  if (!isAllowed) {
    return (
      <div className="page page-center">
        <div>
          <h1 className="page-title">Sample Collection</h1>
          <p className="page-subtitle">
            You do not have permission to access this page.
          </p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="page page-center">
        <p className="page-message">Loading sample collection data...</p>
      </div>
    );
  }

  return (
    <div className="page sample-collection-page">
      {/* Header */}
      <header className="page-header">
        <div>
          <h1 className="page-title">Sample Collection</h1>
          <p className="page-subtitle">
            Collect and manage samples for test requests.
          </p>
        </div>

        <div className="page-header-right">
          <div className="page-meta">
            Eligible for collection:{" "}
            <strong>{eligibleRequests.length}</strong>
          </div>

          {eligibleRequests.length > 0 && (
            <button className="btn-primary" onClick={openCreateModal}>
              + Collect Sample
            </button>
          )}
        </div>
      </header>

      {/* Global alerts */}
      {error && !showModal && (
        <div className="alert alert-error alert-block">{error}</div>
      )}
      {success && !showModal && (
        <div className="alert alert-success alert-block">{success}</div>
      )}

      {/* Modal for Sample Create / Edit */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal-card">
            <div className="modal-header">
              <h2 className="modal-title">
                {editingSampleId ? "Edit Sample" : "Collect Sample"}
              </h2>
            </div>

            <form onSubmit={handleSubmit} className="form modal-form">
              <div className="form-grid">
                {/* Test Request */}
                <div className="form-group">
                  <label className="form-label">Test Request *</label>
                  <select
                    className="form-select"
                    value={form.test_request}
                    onChange={(e) =>
                      updateForm("test_request", e.target.value)
                    }
                    required
                    disabled={!!editingSampleId}
                  >
                    <option value="">-- Select Request --</option>
                    {requestOptions.map((t) => (
                      <option key={t.id} value={t.id}>
                        #{t.id} — {t.patient_name} — {t.test_type} (
                        {t.status})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Sample Type (dropdown) */}
                <div className="form-group">
                  <label className="form-label">Sample Type *</label>
                  <select
                    className="form-select"
                    value={form.sample_type}
                    onChange={(e) =>
                      updateForm("sample_type", e.target.value)
                    }
                    required
                  >
                    <option value="">-- Select Sample Type --</option>
                    {sampleTypeOptions.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Date */}
                <div className="form-group">
                  <label className="form-label">Collection Date</label>
                  <input
                    className="form-input"
                    type="date"
                    value={form.collection_date}
                    onChange={(e) =>
                      updateForm("collection_date", e.target.value)
                    }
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
              {success && showModal && (
                <div className="alert alert-success alert-inline">
                  {success}
                </div>
              )}

              <div className="form-actions">
                <button type="submit" className="btn-primary">
                  {editingSampleId ? "Save Changes" : "Save Sample"}
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={closeModal}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Eligible Requests Table */}
      <section className="card-section">
        <div className="page-toolbar">
          <div className="page-toolbar-info">
            Requests awaiting sample collection
          </div>
        </div>

        {eligibleRequests.length === 0 ? (
          <p className="card-empty">No pending requests available.</p>
        ) : (
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>Req ID</th>
                  <th>Patient</th>
                  <th>Test Type</th>
                  <th>Priority</th>
                  <th>Requested On</th>
                </tr>
              </thead>

              <tbody>
                {eligibleRequests.map((t) => (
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
                    <td>{t.request_date}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Existing Samples Table */}
      <section className="card-section" style={{ marginTop: 16 }}>
        <div className="page-toolbar">
          <div className="page-toolbar-info">
            Existing samples ({samples.length})
          </div>
        </div>

        {samples.length === 0 ? (
          <p className="card-empty">No samples collected yet.</p>
        ) : (
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>Sample ID</th>
                  <th>Test Request</th>
                  <th>Sample Type</th>
                  <th>Collection Date</th>
                  <th>Notes</th>
                  {(canEdit || canDelete) && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {samples.map((s) => (
                  <tr key={s.id}>
                    <td>{s.id}</td>
                    <td>#{s.test_request}</td>
                    <td>{s.sample_type}</td>
                    <td>{s.collection_date}</td>
                    <td className="table-secondary-text">
                      {s.notes || "-"}
                    </td>
                    {(canEdit || canDelete) && (
                      <td>
                        <div className="table-actions">
                          {canEdit && (
                            <button
                              type="button"
                              className="btn-table btn-table-edit"
                              onClick={() => openEditModal(s)}
                            >
                              Edit
                            </button>
                          )}
                          {canDelete && (
                            <button
                              type="button"
                              className="btn-table btn-table-delete"
                              onClick={() => handleDelete(s)}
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
