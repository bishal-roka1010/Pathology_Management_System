import { useNavigate } from "react-router-dom";
import labImage from "../assets/pathology-lab.jpg"; 

export default function LandingPage() {
  const navigate = useNavigate();

  const goToLogin = () => navigate("/login");

  return (
    <div className="lp-root">
      {/* Top header */}
      <header className="lp-header">
        <div className="lp-header-inner">
          <div className="lp-brand">
            <div className="lp-logo">KH</div>
            <div className="lp-brand-text">
              <span className="lp-brand-title">Kakudu Health Centre</span>
              <span className="lp-brand-subtitle">
                Pathology Laboratory System
              </span>
            </div>
          </div>

          <button
            className="lp-header-login"
            type="button"
            onClick={goToLogin}
          >
            Login
          </button>
        </div>
      </header>

      {/* Hero */}
      <main className="lp-main">
        <section className="lp-card">
          {/* Left: text */}
          <div className="lp-left">
            <p className="lp-eyebrow">Laboratory Management System</p>

            <h1 className="lp-title">
              Pathology workflow,
              <br />
              <span className="lp-highlight">made clear.</span>
            </h1>

            <p className="lp-subtitle">
              Kakudu Health Centre’s lab portal centralises test requests,
              sample collection and result verification into one secure
              workspace for administrators, pathologists and reception staff.
            </p>

            <div className="lp-actions">
              <button
                className="lp-primary-btn"
                type="button"
                onClick={goToLogin}
              >
                Enter System
              </button>
            </div>

            <div className="lp-badge-row">
              <span className="lp-badge">Role-based access</span>
              <span className="lp-badge">End-to-end workflow</span>
              <span className="lp-badge">Secure authentication</span>
            </div>
          </div>

          {/* Right: image */}
          <div className="lp-right">
            <div className="lp-image-wrapper">
              <img
                src={labImage}
                alt="Laboratory professional working in a pathology lab"
                className="lp-image"
              />
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="lp-footer">
        <span>Kakudu Health Centre</span>
        <span>Pathology Laboratory System</span>
      </footer>
    </div>
  );
}
