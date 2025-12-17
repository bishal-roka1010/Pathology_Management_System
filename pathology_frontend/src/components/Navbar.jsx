// Navbar.jsx

import { Link, useNavigate, useLocation } from "react-router-dom";
import { useState, useEffect, useRef } from "react";

export default function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();

  const role = localStorage.getItem("user_role") || "";
  const username = localStorage.getItem("username") || "User";

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  const handleLogout = () => {
    localStorage.clear();
    navigate("/login");
  };

  /* --------------------------
      ROLE-BASED MENU CONTROL
     -------------------------- */
  const showPatients = role === "ADMIN" || role === "RECEPTIONIST";
  const showTestRequests = role === "ADMIN" || role === "RECEPTIONIST";
  const showSamples = role === "ADMIN" || role === "PATHOLOGIST";
  const showResults = role === "ADMIN" || role === "PATHOLOGIST";
  const showStaff = role === "ADMIN";

  const displayRole = role || "N/A";

  const isActive = (path) => {
    if (path === "/dashboard") {
      return location.pathname === "/dashboard";
    }
    return location.pathname.startsWith(path);
  };

  /* --------------------------
      CLOSE DROPDOWN ON OUTSIDE CLICK / ESC
     -------------------------- */
  useEffect(() => {
    function handleClickOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    }

    function handleEsc(e) {
      if (e.key === "Escape") {
        setDropdownOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEsc);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, []);

  return (
    <header className="app-navbar">
      <div className="app-navbar-inner">
        {/* LEFT: Brand + Main Nav */}
        <div className="navbar-left">
          {/* Brand */}
          <div className="navbar-brand">
            <div className="brand-mark">
              <span className="brand-icon">🧬</span>
            </div>
            <div className="brand-copy">
              <span className="brand-title"> Kakadu Health Centre </span>
              <span className="brand-subtitle">Lab Management System</span>
            </div>
          </div>

          {/* Navigation links */}
          <nav className="navbar-links">
            <Link
              to="/dashboard"
              className={`navbar-link ${isActive("/dashboard") ? "is-active" : ""}`}
            >
              Dashboard
            </Link>

            {showPatients && (
              <Link
                to="/patients"
                className={`navbar-link ${isActive("/patients") ? "is-active" : ""}`}
              >
                Patients
              </Link>
            )}

            {showTestRequests && (
              <Link
                to="/test-requests"
                className={`navbar-link ${
                  isActive("/test-requests") ? "is-active" : ""
                }`}
              >
                Test Requests
              </Link>
            )}

            {showSamples && (
              <Link
                to="/samples"
                className={`navbar-link ${isActive("/samples") ? "is-active" : ""}`}
              >
                Samples
              </Link>
            )}

            {showResults && (
              <Link
                to="/results"
                className={`navbar-link ${isActive("/results") ? "is-active" : ""}`}
              >
                Results
              </Link>
            )}

            {showStaff && (
              <Link
                to="/staff"
                className={`navbar-link admin-link ${
                  isActive("/staff") ? "is-active" : ""
                }`}
              >
                Staff Management
              </Link>
            )}
          </nav>
        </div>

        {/* RIGHT: User dropdown */}
        <div className="navbar-right">
          <div className="user-dropdown" ref={dropdownRef}>
            <button
              type="button"
              className="user-badge"
              onClick={() => setDropdownOpen((prev) => !prev)}
            >
              <span className="user-avatar">
                {username.charAt(0).toUpperCase()}
              </span>

              <span className="user-meta">
                <span className="user-name">{username}</span>
                <span className="user-role-chip">{displayRole}</span>
              </span>
            </button>

            {dropdownOpen && (
              <div className="dropdown-menu">
                <div className="dropdown-header">
                  <div className="dropdown-user-name">{username}</div>
                  <div className="dropdown-user-role">Role: {displayRole}</div>
                </div>

                <button
                  type="button"
                  className="dropdown-item logout-item"
                  onClick={handleLogout}
                >
                  Logout
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
