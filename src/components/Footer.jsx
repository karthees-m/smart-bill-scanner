import { useState } from "react";
import ExportModal from "./ExportModal";
import "./Footer.css";

function FooterBrandIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1-2-1Z" />
      <path d="M8 7h8" />
      <path d="M8 11h8" />
      <path d="M8 15h5" />
    </svg>
  );
}

export default function Footer({
  onNavigate,
  user,
  bills = [],
  isGuestDemo = false,
  onRequireSignIn,
}) {
  const [exportOpen, setExportOpen] = useState(false);
  const year = new Date().getFullYear();

  const handleLinkClick = (e, tabId) => {
    e.preventDefault();
    onNavigate?.(tabId);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleScanClick = () => {
    if (isGuestDemo) {
      onRequireSignIn?.();
      return;
    }
    onNavigate?.("scanner");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleExportClick = () => {
    if (isGuestDemo) {
      onRequireSignIn?.();
      return;
    }
    setExportOpen(true);
  };

  return (
    <footer className="app-footer">
      <div className="footer-inner">
        <div className="footer-brand-col">
          <div className="footer-brand-head">
            <span className="footer-brand-mark" aria-hidden="true">
              <FooterBrandIcon />
            </span>
            <span className="footer-brand-name">BillScan</span>
            <span className="footer-status-pill">
              {user ? "Cloud Sync Active" : "Guest Mode"}
            </span>
          </div>
          <p className="footer-tagline">
            Receipt scanner, GST &amp; spend tracker, and monthly calendar built
            for fast daily bill management.
          </p>
        </div>

        <div className="footer-col">
          <h3 className="footer-col-title">Navigation</h3>
          <ul className="footer-link-list">
            <li>
              <a href="#scanner" onClick={(e) => handleLinkClick(e, "scanner")}>
                Scanner
              </a>
            </li>
            <li>
              <a href="#ledger" onClick={(e) => handleLinkClick(e, "ledger")}>
                Ledger
              </a>
            </li>
            <li>
              <a href="#filters" onClick={(e) => handleLinkClick(e, "filters")}>
                Filters
              </a>
            </li>
            <li>
              <a
                href="#calendar"
                onClick={(e) => handleLinkClick(e, "calendar")}
              >
                Calendar
              </a>
            </li>
            <li>
              <a href="#profile" onClick={(e) => handleLinkClick(e, "profile")}>
                Profile
              </a>
            </li>
          </ul>
        </div>

        <div className="footer-col">
          <h3 className="footer-col-title">Quick Actions</h3>
          <div className="footer-actions-stack">
            <button
              type="button"
              className="btn-teal sm footer-action-btn"
              onClick={handleScanClick}
            >
              Scan Receipt
            </button>
            <button
              type="button"
              className="btn-light sm footer-action-btn"
              onClick={handleExportClick}
              disabled={bills.length === 0}
            >
              Export Bills (PDF / CSV / Excel)
            </button>
          </div>
        </div>
      </div>

      <div className="footer-bottom">
        <span>© {year} BillScan. All rights reserved.</span>
        <span className="footer-bottom-note">PWA Receipt Ledger</span>
      </div>

      <ExportModal
        isOpen={exportOpen}
        onClose={() => setExportOpen(false)}
        bills={bills}
      />
    </footer>
  );
}
