import { useEffect, useState } from "react";
import api from "../api/axios";

export default function Results() {
  const [samples, setSamples] = useState([]);
  const [testRequests, setTestRequests] = useState([]);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);

  const [showModal, setShowModal] = useState(false);
  const [editingResultId, setEditingResultId] = useState(null);

  const [form, setForm] = useState({
    sample: "",
    result_description: "",
    status: "PENDING", // UPDATED default
    is_abnormal: false,
    report_file: null,
  });

  const [statusFilter, setStatusFilter] = useState("ALL");
  const [searchTerm, setSearchTerm] = useState("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const role = localStorage.getItem("user_role");
  const isEditor = role === "ADMIN" || role === "PATHOLOGIST";
  const canDelete = role === "ADMIN";

 
  useEffect(() => {
    const fetchData = async () => {
      try {
        setError("");
        const [sampleRes, trRes, resultRes] = await Promise.all([
          api.get("samples/"),
          api.get("test-requests/"),
          api.get("results/"),
        ]);
        setSamples(sampleRes.data || []);
        setTestRequests(trRes.data || []);
        setResults(resultRes.data || []);
      } catch (err) {
        console.error("Failed to load results page data:", err);
        setError("Failed to load data. Please try again later.");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const trById = {};
  for (const tr of testRequests) {
    trById[tr.id] = tr;
  }

  
  const sampleById = {};
  for (const s of samples) {
    sampleById[s.id] = s;
  }

  const samplesWithResult = new Set(results.map((r) => r.sample));

  const eligibleSamples = samples.filter((s) => {
    const tr = trById[s.test_request];
    if (!tr) return false;
    const hasResult = samplesWithResult.has(s.id);
    return tr.status === "IN_PROGRESS" && !hasResult;
  });

  const updateForm = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0] || null;
    setForm((prev) => ({ ...prev, report_file: file }));
  };

  const resetForm = () => {
    setForm({
      sample: "",
      result_description: "",
      status: "PENDING", // UPDATED reset
      is_abnormal: false,
      report_file: null,
    });
    setEditingResultId(null);
    setError("");
    setSuccess("");
  };

  const openCreateModal = () => {
    resetForm();
    setShowModal(true);
  };

  const openEditModal = (r) => {
    setForm({
      sample: r.sample, 
      result_description: r.result_description || "",
      status: r.status || "PENDING", // UPDATED fallback
      is_abnormal: !!r.is_abnormal,
      report_file: null, 
    });
    setEditingResultId(r.id);
    setError("");
    setSuccess("");
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
  };

  const refreshData = async () => {
    try {
      const [sampleRes, trRes, resultRes] = await Promise.all([
        api.get("samples/"),
        api.get("test-requests/"),
        api.get("results/"),
      ]);
      setSamples(sampleRes.data || []);
      setTestRequests(trRes.data || []);
      setResults(resultRes.data || []);
    } catch (err) {
      console.error("Failed to refresh results data:", err);
    }
  };


  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!form.sample || !form.result_description.trim()) {
      setError("Please select a sample and enter result details.");
      return;
    }

    try {
      const data = new FormData();
      data.append("sample", form.sample);
      data.append("result_description", form.result_description);
      data.append("status", form.status || "PENDING"); // UPDATED
      data.append("is_abnormal", form.is_abnormal ? "true" : "false");
      if (form.report_file) {
        data.append("report_file", form.report_file);
      }

      if (editingResultId) {
        
        await api.put(`results/${editingResultId}/`, data, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        setSuccess("Result updated successfully.");
      } else {
       
        await api.post("results/", data, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        setSuccess("Result saved successfully. Test request updated.");
      }

      await refreshData();
      closeModal();
      resetForm();
      setTimeout(() => setSuccess(""), 2500);
    } catch (err) {
      console.error("Failed to save result:", err);
      setError(
        editingResultId ? "Failed to update result." : "Failed to save result."
      );
    }
  };

  const handleDelete = async (r) => {
    if (!window.confirm(`Delete result #${r.id}?`)) return;

    setError("");
    setSuccess("");

    try {
      await api.delete(`results/${r.id}/`);
      setResults((prev) => prev.filter((res) => res.id !== r.id));
      setSuccess("Result deleted successfully.");
      setTimeout(() => setSuccess(""), 2500);
    } catch (err) {
      console.error("Failed to delete result:", err);
      setError("Failed to delete result.");
    }
  };

 
  const statusChipClass = (status) => {
    if (status === "VERIFIED") return "status-chip status-chip-verified";
    if (status === "COMPLETED") return "status-chip status-chip-completed";
    if (status === "PENDING") return "status-chip status-chip-pending";

    
    if (status === "PENDING_VERIFICATION")
      return "status-chip status-chip-completed";
    if (status === "DRAFT") return "status-chip status-chip-pending";

    return "status-chip status-chip-pending";
  };

  const filteredResults = results.filter((r) => {
    const matchesStatus =
      statusFilter === "ALL" || r.status === statusFilter;

    const term = searchTerm.toLowerCase();
    const matchesSearch =
      !term ||
      (r.patient_name || "").toLowerCase().includes(term) ||
      (r.test_type || "").toLowerCase().includes(term);

    return matchesStatus && matchesSearch;
  });

  if (loading) {
    return (
      <div className="page page-center">
        <p className="page-message">Loading results...</p>
      </div>
    );
  }

  
  const currentSample =
    form.sample && sampleById[form.sample] ? sampleById[form.sample] : null;

  return (
    <div className="page results-page">
      {/* Header */}
      <header className="page-header">
        <div>
          <h1 className="page-title">Results</h1>
          <p className="page-subtitle">
            Enter, review and verify laboratory test results.
          </p>
        </div>

        <div className="page-header-right">
          <div className="page-meta">
            Samples awaiting result:{" "}
            <strong>{eligibleSamples.length}</strong>
          </div>

          {isEditor && eligibleSamples.length > 0 && (
            <button className="btn-primary" onClick={openCreateModal}>
              + Enter Result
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

      {/* Modal: Enter / Edit Result */}
      {showModal && isEditor && (
        <div className="modal-overlay">
          <div className="modal-card">
            <div className="modal-header">
              <h2 className="modal-title">
                {editingResultId ? "Edit Result" : "Enter Result"}
              </h2>
            </div>

            <form onSubmit={handleSubmit} className="form modal-form">
              <div className="form-grid">
                {/* Sample selection / display */}
                <div className="form-group">
                  <label className="form-label">Sample *</label>
                  {!editingResultId ? (
                    <select
                      className="form-select"
                      value={form.sample}
                      onChange={(e) => updateForm("sample", e.target.value)}
                      required
                    >
                      <option value="">-- Select Sample --</option>
                      {eligibleSamples.map((s) => (
                        <option key={s.id} value={s.id}>
                          Sample #{s.id} — {s.patient_name} — {s.test_info}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <div className="form-static-value">
                      {currentSample ? (
                        <>
                          Sample #{currentSample.id} —{" "}
                          {currentSample.patient_name} —{" "}
                          {currentSample.test_info}
                        </>
                      ) : (
                        <>Sample ID: {form.sample}</>
                      )}
                    </div>
                  )}
                </div>

                {/* Result description */}
                <div className="form-group form-group-full">
                  <label className="form-label">Result Details *</label>
                  <textarea
                    className="form-textarea"
                    rows={4}
                    value={form.result_description}
                    onChange={(e) =>
                      updateForm("result_description", e.target.value)
                    }
                    placeholder="Enter result values, interpretation, notes…"
                    required
                  />
                </div>

                {/* Status */}
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={form.status}
                    onChange={(e) => updateForm("status", e.target.value)}
                  >
                    <option value="PENDING">Pending</option>
                    <option value="COMPLETED">Completed</option>
                    <option value="VERIFIED">Verified</option>
                  </select>
                </div>

                {/* Abnormal flag */}
                <div className="form-group">
                  <label className="form-label">Is Abnormal?</label>
                  <select
                    className="form-select"
                    value={form.is_abnormal ? "true" : "false"}
                    onChange={(e) =>
                      updateForm("is_abnormal", e.target.value === "true")
                    }
                  >
                    <option value="false">No</option>
                    <option value="true">Yes</option>
                  </select>
                </div>

                {/* Report file */}
                <div className="form-group form-group-full">
                  <label className="form-label">
                    Attach Report (PDF/Image)
                  </label>
                  <input
                    className="form-input"
                    type="file"
                    accept="application/pdf,image/*"
                    onChange={handleFileChange}
                  />
                  {editingResultId && (
                    <p className="form-help-text">
                      Leave this empty to keep the existing file.
                    </p>
                  )}
                </div>
              </div>

              {error && showModal && (
                <div className="alert alert-error alert-inline">{error}</div>
              )}

              <div className="form-actions">
                <button type="submit" className="btn-primary">
                  {editingResultId ? "Save Changes" : "Save Result"}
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

      {/* Table: Existing Results */}
      <section className="card-section">
        <div className="page-toolbar">
          <div className="page-toolbar-info">Results Overview</div>
          <div className="page-toolbar-actions">
            <select
              className="form-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="ALL">All statuses</option>
              <option value="PENDING">Pending</option>
              <option value="COMPLETED">Completed</option>
              <option value="VERIFIED">Verified</option>
            </select>
            <input
              className="form-input"
              placeholder="Search by patient or test..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        {filteredResults.length === 0 ? (
          <p className="card-empty">
            No results match the current filters.
          </p>
        ) : (
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>Result ID</th>
                  <th>Patient</th>
                  <th>Test</th>
                  <th>Status</th>
                  <th>Abnormal</th>
                  <th>Date</th>
                  <th>Report</th>
                  {(isEditor || canDelete) && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {filteredResults.map((r) => (
                  <tr key={r.id}>
                    <td>{r.id}</td>
                    <td>{r.patient_name}</td>
                    <td>{r.test_type}</td>
                    <td>
                      <span className={statusChipClass(r.status)}>
                        {r.status}
                      </span>
                    </td>
                    <td>{r.is_abnormal ? "Yes" : "No"}</td>
                    <td>{r.result_date}</td>
                    <td>
                      {r.report_url ? (
                        <a
                          href={r.report_url}
                          target="_blank"
                          rel="noreferrer"
                          className="link"
                        >
                          View
                        </a>
                      ) : (
                        "-"
                      )}
                    </td>
                    {(isEditor || canDelete) && (
                      <td>
                        <div className="table-actions">
                          {isEditor && (
                            <button
                              type="button"
                              className="btn-table btn-table-edit"
                              onClick={() => openEditModal(r)}
                            >
                              Edit
                            </button>
                          )}
                          {canDelete && (
                            <button
                              type="button"
                              className="btn-table btn-table-delete"
                              onClick={() => handleDelete(r)}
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
