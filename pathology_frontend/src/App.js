import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  useLocation,
} from "react-router-dom";

import "./App.css";

import Navbar from "./components/Navbar";
import RequireAuth from "./components/RequireAuth";

import LandingPage from "./pages/LandingPage";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Patients from "./pages/Patients";
import TestRequests from "./pages/TestRequests";
import SampleCollection from "./pages/SampleCollection";
import Results from "./pages/Results";
import Staff from "./pages/Staff";

function AppLayout({ children }) {
  const location = useLocation();

  // No navbar on landing page and login page
  const publicPaths = ["/", "/login"];
  const isPublicPage = publicPaths.includes(location.pathname);

  return (
    <div className="app-shell">
      {!isPublicPage && <Navbar />}
      <main className="page-wrapper">{children}</main>
    </div>
  );
}

export default function App() {
  return (
    <Router>
      <AppLayout>
        <Routes>
          {/* Public routes */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<Login />} />

          {/* Protected routes */}
          <Route
            path="/dashboard"
            element={
              <RequireAuth>
                <Dashboard />
              </RequireAuth>
            }
          />

          <Route
            path="/patients"
            element={
              <RequireAuth>
                <Patients />
              </RequireAuth>
            }
          />

          <Route
            path="/test-requests"
            element={
              <RequireAuth>
                <TestRequests />
              </RequireAuth>
            }
          />

          <Route
            path="/samples"
            element={
              <RequireAuth>
                <SampleCollection />
              </RequireAuth>
            }
          />

          <Route
            path="/results"
            element={
              <RequireAuth>
                <Results />
              </RequireAuth>
            }
          />

          <Route
            path="/staff"
            element={
              <RequireAuth>
                <Staff />
              </RequireAuth>
            }
          />

          {/* Fallback: anything unknown → landing page */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AppLayout>
    </Router>
  );
}
