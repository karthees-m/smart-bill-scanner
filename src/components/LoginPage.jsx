import { useState } from "react";
import { signInWithPopup } from "firebase/auth";
import { auth, googleProvider } from "../firebase";
import "./LoginPage.css";

function BrandMark() {
  return (
    <svg
      width="21"
      height="21"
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

function GoogleGlyph() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96Z"
      />
    </svg>
  );
}

function EyeIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

export default function LoginPage({ onVisitAsGuest, externalNotice = "" }) {
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const activeMessage = errorMsg || externalNotice;

  const handleGoogleLogin = async () => {
    if (loading) return;
    setErrorMsg("");
    setLoading(true);

    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      if (err?.code === "auth/popup-closed-by-user") {
        setErrorMsg("Google sign-in popup was closed. Try again.");
      } else {
        setErrorMsg(err?.message || "Sign-in failed. Please try again.");
      }
      setLoading(false);
    }
  };

  return (
    <div className="login-page-full">
      <header className="login-top-bar">
        <div className="login-top-brand">
          <div className="login-top-badge">
            <BrandMark />
          </div>
          <span className="login-top-name">BillScan</span>
        </div>
        <span className="login-top-tag">GOOGLE WORKSPACE AUTH</span>
      </header>

      <main className="login-center-stage">
        <div className="login-wide-band">
          <section className="login-left-hero">
            <div className="login-kicker">
              Receipt Capture &amp; Ordered Ledger
            </div>
            <h1 className="login-hero-title">
              Capture every bill in order, under your own Gmail account.
            </h1>
            <p className="login-hero-desc">
              Scan receipts with a portrait viewfinder, assign sequential timing
              IDs, track daily counts, filter by date or period, and maintain a
              private cloud ledger.
            </p>

            <div className="login-spec-strip">
              <span>PER-USER FIRESTORE</span>
              <span>•</span>
              <span>BILL-YYYYMMDD-001</span>
              <span>•</span>
              <span>SCANNER • LEDGER • FILTERS • CALENDAR</span>
            </div>
          </section>

          <section className="login-right-panel" aria-label="Account Sign In">
            <h2 className="login-panel-heading">Sign in to continue</h2>
            <p className="login-panel-sub">
              Use your Google / Gmail account to access your personal bills
              database.
            </p>

            {activeMessage && (
              <div className="login-alert-banner">{activeMessage}</div>
            )}

            <button
              type="button"
              className="google-full-btn"
              onClick={handleGoogleLogin}
              disabled={loading}
            >
              <GoogleGlyph />
              <span>{loading ? "Signing in..." : "Continue with Google"}</span>
            </button>

            <button
              type="button"
              className="google-full-btn"
              onClick={onVisitAsGuest}
              disabled={loading}
            >
              <EyeIcon />
              <span>Visit as Guest</span>
            </button>

            <p className="login-security-text">
              Your bills and timestamps stay scoped to your authenticated user
              ID.
            </p>
          </section>
        </div>
      </main>

      <footer className="login-bottom-bar">
        <span>BillScan • Personal Bill Ledger</span>
        <span>Firebase Auth + Cloud Firestore</span>
      </footer>
    </div>
  );
}
