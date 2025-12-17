import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";

import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
} from "recharts";

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [requests, setRequests] = useState([]);
  const [samples, setSamples] = useState([]);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [searchTerm, setSearchTerm] = useState("");

  const role = localStorage.getItem("user_role") || "ADMIN";
  const navigate = useNavigate();

  useEffect(() => {
    const init = async () => {
      try {
        setError("");
        const [statsRes, reqRes, sampleRes, resultRes] = await Promise.all([
          api.get("dashboard/"),
          api.get("test-requests/"),
          api.get("samples/"),
          api.get("results/"),
        ]);

        setStats(statsRes.data || {});
        setRequests(reqRes.data || []);
        setSamples(sampleRes.data || []);
        setResults(resultRes.data || []);
      } catch (err) {
        console.error("Dashboard load error:", err);
        setError("Failed to load dashboard data. Please try again later.");
      } finally {
        setLoading(false);
      }
    };

    init();
  }, []);

  if (loading) {
    return (
      <div className="page page-center">
        <p className="page-message">Loading dashboard…</p>
      </div>
    );
  }

  const s = stats || {};

  const totalPatients = s.total_patients ?? 0;
  const totalRequests = s.total_test_requests ?? 0;
  const pendingRequests = s.pending_test_requests ?? 0;
  const inProgressRequests = s.in_progress_test_requests ?? 0;
  const completedRequests = s.completed_test_requests ?? 0;
  const verifiedRequests = s.verified_test_requests ?? 0;
  const totalResults = s.total_results ?? 0;
  const abnormalResults = s.abnormal_results ?? 0;

  const done = completedRequests + verifiedRequests;

  const completionRate =
    totalRequests > 0 ? Math.round((done / totalRequests) * 100) : 0;
  const verificationRate =
    totalRequests > 0 ? Math.round((verifiedRequests / totalRequests) * 100) : 0;
  const abnormalRate =
    totalResults > 0 ? Math.round((abnormalResults / totalResults) * 100) : 0;

  const todayStr = new Date().toISOString().slice(0, 10);

  const todayNew = requests.filter((r) => r.request_date === todayStr).length;
  const todayCompleted = requests.filter(
    (r) => r.request_date === todayStr && r.status === "COMPLETED"
  ).length;

  const resultsVerifiedToday = results.filter(
    (r) =>
      (r.result_date || "").slice(0, 10) === todayStr &&
      r.status === "VERIFIED"
  ).length;

  const samplesTotal = samples.length;
  const sampleIdsWithResult = new Set(results.map((r) => r.sample));
  const samplesWithoutResult = samples.filter(
    (samp) => !sampleIdsWithResult.has(samp.id)
  );

  const routineCount = requests.filter((r) => r.priority === "ROUTINE").length;
  const urgentCount = requests.filter((r) => r.priority === "URGENT").length;
  const statCount = requests.filter((r) => r.priority === "STAT").length;

  const statusChipClass = (status) => {
    if (status === "VERIFIED") return "status-chip status-chip-verified";
    if (status === "COMPLETED") return "status-chip status-chip-completed";
    if (status === "IN_PROGRESS") return "status-chip status-chip-inprogress";
    return "status-chip status-chip-pending";
  };


  const workflowData = [
    { name: "Pending", value: pendingRequests },
    { name: "In Progress", value: inProgressRequests },
    { name: "Completed", value: completedRequests },
    { name: "Verified", value: verifiedRequests },
  ];

  const trendsData = (() => {
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const iso = d.toISOString().slice(0, 10);

      const total = requests.filter((r) => r.request_date === iso).length;
      const statOnly = requests.filter(
        (r) => r.request_date === iso && r.priority === "STAT"
      ).length;

      const label = d.toLocaleDateString(undefined, {
        day: "numeric",
        month: "short",
      });

      days.push({
        date: label,
        total,
        stat: statOnly,
      });
    }
    return days;
  })();

  const priorityData = [
    { name: "STAT", value: statCount },
    { name: "Urgent", value: urgentCount },
    { name: "Routine", value: routineCount },
  ];

  const workflowColors = ["#f97316", "#22c55e", "#3b82f6", "#eab308"];
  const priorityColors = ["#ef4444", "#f97316", "#3b82f6"];

  
  const filteredRequestsBySearch = (() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return requests;

    return requests.filter((r) => {
      const patientName = (r.patient_name || "").toLowerCase();
      const patientId = (r.patient ? String(r.patient) : "").toLowerCase();
      const testType = (r.test_type || "").toLowerCase();

      return (
        patientName.includes(term) ||
        patientId.includes(term) ||
        testType.includes(term)
      );
    });
  })();

  const recentRequests = filteredRequestsBySearch.slice(0, 5);

  if (role === "ADMIN") {
    return (
      <div className="page dashboard-v2">
        {error && (
          <div className="alert alert-error alert-block">{error}</div>
        )}

        <header className="dashv2-header">
          <div>
            <h1 className="page-title">Admin Dashboard</h1>
            <p className="page-subtitle">
              Overview of patients, test workflows and results across the lab.
            </p>
          </div>

          <div className="dashv2-header-right">
            <div className="dashv2-search-wrapper">
              <input
                className="form-input dashv2-search"
                placeholder="Search patient ID, name, or test type…"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
        </header>

        {abnormalResults > 0 && (
          <section className="dashv2-alert">
            <div className="dashv2-alert-main">
              <span className="dashv2-alert-pill">Critical Alerts</span>
              <h2>
                {abnormalResults} Critical Result
                {abnormalResults > 1 ? "s" : ""} Require Immediate Review
              </h2>
              <p>
                STAT requests and results with critical values need your
                immediate attention to ensure patient safety.
              </p>
            </div>
            <button
              className="btn-primary"
              onClick={() => navigate("/results")}
            >
              Review Now
            </button>
          </section>
        )}

        <section className="dashboard-section dashv2-kpi-row">
          <div className="kpi-grid">
            <div className="kpi-card">
              <div className="kpi-header">
                <div>
                  <div className="kpi-title">Total Patients</div>
                  <div className="kpi-value">{totalPatients}</div>
                </div>
              </div>
              <div className="kpi-subtext">
                Active patients registered in the system.
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-header">
                <div>
                  <div className="kpi-title">Pending Requests</div>
                  <div className="kpi-value">{pendingRequests}</div>
                </div>
              </div>
              <div className="kpi-subtext">
                Awaiting sample collection or processing.
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-header">
                <div>
                  <div className="kpi-title">Completed Tests</div>
                  <div className="kpi-value">{done}</div>
                </div>
              </div>
              <div className="kpi-subtext">
                Workflow completion rate: <strong>{completionRate}%</strong>
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-header">
                <div>
                  <div className="kpi-title">Critical Results</div>
                  <div className="kpi-value">{abnormalResults}</div>
                </div>
              </div>
              <div className="kpi-subtext">
                {abnormalRate}% of all results are flagged as abnormal.
              </div>
            </div>
          </div>
        </section>

        <section className="dashboard-section dashv2-main-grid">
          <div className="card-section">
            <div className="card-header">
              <div>
                <div className="card-title">Recent Test Requests</div>
                <div className="card-subtitle">
                  Latest updates in lab queue
                  {searchTerm ? ` (filtered by “${searchTerm}”)` : "."}
                </div>
              </div>
              <button
                className="btn-secondary"
                onClick={() => navigate("/test-requests")}
              >
                View All
              </button>
            </div>

            {recentRequests.length === 0 ? (
              <p className="card-empty">
                No test requests match the current search.
              </p>
            ) : (
              <div className="table-wrapper">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Request ID</th>
                      <th>Patient</th>
                      <th>Test</th>
                      <th>Status</th>
                      <th>Date</th>
                      <th>Priority</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentRequests.map((r) => (
                      <tr key={r.id}>
                        <td>{r.id}</td>
                        <td>
                          <div className="table-primary-text">
                            {r.patient_name || "Unknown"}
                          </div>
                          <div className="table-secondary-text">
                            ID: {r.patient}
                          </div>
                        </td>
                        <td>{r.test_type}</td>
                        <td>
                          <span className={statusChipClass(r.status)}>
                            {r.status}
                          </span>
                        </td>
                        <td>{r.request_date}</td>
                        <td>{r.priority}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="card-section">
            <div className="card-header">
              <div>
                <div className="card-title">Workflow Performance</div>
                <div className="card-subtitle">
                  Test request status distribution.
                </div>
              </div>
            </div>

            {totalRequests === 0 ? (
              <p className="card-empty">No requests to visualise.</p>
            ) : (
              <div className="dashv2-chart-container">
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie
                      data={workflowData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={3}
                    >
                      {workflowData.map((entry, index) => (
                        <Cell
                          key={entry.name}
                          fill={workflowColors[index % workflowColors.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>

                <div className="dashv2-chart-legend">
                  {workflowData.map((w, i) => (
                    <div key={w.name} className="dashv2-legend-item">
                      <span
                        className="dashv2-legend-dot"
                        style={{
                          backgroundColor:
                            workflowColors[i % workflowColors.length],
                        }}
                      />
                      <span>{w.name}</span>
                      <span className="dashv2-legend-value">
                        {w.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>

        <section className="dashboard-section dashv2-main-grid">
          <div className="card-section">
            <div className="card-header">
              <div>
                <div className="card-title">Test Request Trends</div>
                <div className="card-subtitle">
                  Volume over the last 7 days (Routine vs STAT).
                </div>
              </div>
            </div>

            <div className="dashv2-chart-container">
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={trendsData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="total"
                    stroke="#3b82f6"
                    strokeWidth={2}
                    dot={false}
                    name="Total"
                  />
                  <Line
                    type="monotone"
                    dataKey="stat"
                    stroke="#ef4444"
                    strokeWidth={2}
                    dot={false}
                    name="STAT"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card-section">
            <div className="card-header">
              <div>
                <div className="card-title">Priority Overview</div>
                <div className="card-subtitle">
                  Distribution of STAT, urgent and routine requests.
                </div>
              </div>
            </div>

            <div className="dashv2-chart-container">
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={priorityData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="value">
                    {priorityData.map((entry, index) => (
                      <Cell
                        key={entry.name}
                        fill={priorityColors[index % priorityColors.length]}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="dashv2-today-summary">
              <div>
                <strong>Today ({todayStr})</strong>
              </div>
              <div>
                New requests: <strong>{todayNew}</strong>
              </div>
              <div>
                Completed today: <strong>{todayCompleted}</strong>
              </div>
              <div>
                Results verified: <strong>{resultsVerifiedToday}</strong>
              </div>
              <div>
                Samples awaiting result:{" "}
                <strong>{samplesWithoutResult.length}</strong>
              </div>
            </div>
          </div>
        </section>
      </div>
    );
  }


  if (role === "PATHOLOGIST") {
    const filteredResults = (() => {
      const term = searchTerm.trim().toLowerCase();
      if (!term) return results;

      return results.filter((r) => {
        const patientName = (r.patient_name || "").toLowerCase();
        const testType = (r.test_type || "").toLowerCase();
        return (
          patientName.includes(term) ||
          testType.includes(term)
        );
      });
    })();

    const recentResults = filteredResults.slice(0, 5);

    return (
      <div className="page dashboard-v2">
        {error && (
          <div className="alert alert-error alert-block">{error}</div>
        )}

        <header className="dashv2-header">
          <div>
            <h1 className="page-title">Pathologist Dashboard</h1>
            <p className="page-subtitle">
              Focused view of samples, results and critical cases.
            </p>
          </div>

          <div className="dashv2-header-right">
            <div className="dashv2-search-wrapper">
              <input
                className="form-input dashv2-search"
                placeholder="Search patient or test…"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
        </header>

        {abnormalResults > 0 && (
          <section className="dashv2-alert">
            <div className="dashv2-alert-main">
              <span className="dashv2-alert-pill">Critical Alerts</span>
              <h2>
                {abnormalResults} Critical Result
                {abnormalResults > 1 ? "s" : ""} Require Review
              </h2>
              <p>
                Abnormal and STAT results should be verified and communicated
                immediately to ensure patient safety.
              </p>
            </div>
            <button
              className="btn-primary"
              onClick={() => navigate("/results")}
            >
              Go to Results
            </button>
          </section>
        )}

        {/* KPI: samples & results only (essentials) */}
        <section className="dashboard-section dashv2-kpi-row">
          <div className="kpi-grid">
            <div className="kpi-card">
              <div className="kpi-header">
                <div>
                  <div className="kpi-title">Active Samples</div>
                  <div className="kpi-value">{samplesTotal}</div>
                </div>
              </div>
              <div className="kpi-subtext">
                Awaiting result:{" "}
                <strong>{samplesWithoutResult.length}</strong>
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-header">
                <div>
                  <div className="kpi-title">In Progress Requests</div>
                  <div className="kpi-value">{inProgressRequests}</div>
                </div>
              </div>
              <div className="kpi-subtext">
                Pending requests: <strong>{pendingRequests}</strong>
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-header">
                <div>
                  <div className="kpi-title">Results Today</div>
                  <div className="kpi-value">{resultsVerifiedToday}</div>
                </div>
              </div>
              <div className="kpi-subtext">
                Verified results recorded for today.
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-header">
                <div>
                  <div className="kpi-title">Abnormal Results</div>
                  <div className="kpi-value">{abnormalResults}</div>
                </div>
              </div>
              <div className="kpi-subtext">
                {abnormalRate}% of all results are abnormal.
              </div>
            </div>
          </div>
        </section>

        {/* Recent Results + Workflow donut */}
        <section className="dashboard-section dashv2-main-grid">
          <div className="card-section">
            <div className="card-header">
              <div>
                <div className="card-title">Recent Results</div>
                <div className="card-subtitle">
                  Latest results entered into the system
                  {searchTerm ? ` (filtered by “${searchTerm}”)` : "."}
                </div>
              </div>
              <button
                className="btn-secondary"
                onClick={() => navigate("/results")}
              >
                View All
              </button>
            </div>

            {recentResults.length === 0 ? (
              <p className="card-empty">
                No results match the current search.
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
                    </tr>
                  </thead>
                  <tbody>
                    {recentResults.map((r) => (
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
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="card-section">
            <div className="card-header">
              <div>
                <div className="card-title">Workflow Performance</div>
                <div className="card-subtitle">
                  Status of all requests linked to your samples.
                </div>
              </div>
            </div>

            {totalRequests === 0 ? (
              <p className="card-empty">No requests to visualise.</p>
            ) : (
              <div className="dashv2-chart-container">
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie
                      data={workflowData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={3}
                    >
                      {workflowData.map((entry, index) => (
                        <Cell
                          key={entry.name}
                          fill={workflowColors[index % workflowColors.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>

                <div className="dashv2-chart-legend">
                  {workflowData.map((w, i) => (
                    <div key={w.name} className="dashv2-legend-item">
                      <span
                        className="dashv2-legend-dot"
                        style={{
                          backgroundColor:
                            workflowColors[i % workflowColors.length],
                        }}
                      />
                      <span>{w.name}</span>
                      <span className="dashv2-legend-value">
                        {w.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Today summary only (no extra charts) */}
        <section className="dashboard-section">
          <div className="card-section">
            <div className="card-header">
              <div>
                <div className="card-title">Today’s Overview</div>
                <div className="card-subtitle">
                  Snapshot of requests, samples and verified results today.
                </div>
              </div>
            </div>

            <div className="dashv2-today-summary">
              <div>
                <strong>Today ({todayStr})</strong>
              </div>
              <div>
                New requests: <strong>{todayNew}</strong>
              </div>
              <div>
                Samples awaiting result:{" "}
                <strong>{samplesWithoutResult.length}</strong>
              </div>
              <div>
                Results verified: <strong>{resultsVerifiedToday}</strong>
              </div>
            </div>
          </div>
        </section>
      </div>
    );
  }


  return (
    <div className="page dashboard-page">
      {error && (
        <div className="alert alert-error alert-block">{error}</div>
      )}

      <header className="page-header">
        <div>
          <h1 className="page-title">Reception Dashboard</h1>
          <p className="page-subtitle">
            Overview of lab workload and patient activity.
          </p>
        </div>
      </header>

      <section className="dashboard-section">
        <div className="kpi-grid">
          <div className="kpi-card">
            <div className="kpi-header">
              <div>
                <div className="kpi-title">Patients</div>
                <div className="kpi-value">{totalPatients}</div>
              </div>
            </div>
            <div className="kpi-subtext">Registered in the system.</div>
          </div>

          <div className="kpi-card">
            <div className="kpi-header">
              <div>
                <div className="kpi-title">Test Requests</div>
                <div className="kpi-value">{totalRequests}</div>
              </div>
            </div>
            <div className="kpi-subtext">
              Pending: <strong>{pendingRequests}</strong> · In progress:{" "}
              <strong>{inProgressRequests}</strong>
            </div>
          </div>

          <div className="kpi-card">
            <div className="kpi-header">
              <div>
                <div className="kpi-title">Samples</div>
                <div className="kpi-value">{samplesTotal}</div>
              </div>
            </div>
            <div className="kpi-subtext">
              Awaiting result:{" "}
              <strong>{samplesWithoutResult.length}</strong>
            </div>
          </div>

          <div className="kpi-card">
            <div className="kpi-header">
              <div>
                <div className="kpi-title">Results</div>
                <div className="kpi-value">{totalResults}</div>
              </div>
            </div>
            <div className="kpi-subtext">
              Abnormal:{" "}
              <strong>
                {abnormalResults} ({abnormalRate}%)
              </strong>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
