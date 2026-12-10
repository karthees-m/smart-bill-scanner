import "./Profile.css";

function ProfileSignInIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
      <polyline points="10 17 15 12 10 7" />
      <line x1="15" y1="12" x2="3" y2="12" />
    </svg>
  );
}

export default function Profile({
  user,
  totalBills = 0,
  todayBills = 0,
  latestBillId = "",
  theme = "light",
  onToggleTheme,
  canInstall = false,
  onInstallApp,
  onNavigate,
  onSignInRequest,
  onLogout,
  signingIn = false,
}) {
  const isDark = theme === "dark";

  const renderThemeCard = () => (
    <div className="profile-theme-box">
      <div>
        <div className="profile-theme-title">Dark Theme</div>
        <div className="profile-theme-sub">
          {isDark
            ? "Dark mode is currently ON"
            : "Light mode is active — switch to Dark"}
        </div>
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={isDark}
        aria-label="Toggle Dark Theme"
        className={`theme-switch-btn ${isDark ? "is-on" : ""}`}
        onClick={onToggleTheme}
      >
        <span className="theme-switch-track">
          <span className="theme-switch-thumb" />
        </span>
        <span className="theme-switch-state">{isDark ? "ON" : "OFF"}</span>
      </button>
    </div>
  );

  if (!user) {
    return (
      <section className="profile-panel">
        <div className="profile-header-row">
          <h2 className="profile-name">Profile (Guest View)</h2>
        </div>

        {renderThemeCard()}

        <div className="profile-guest-box">
          <p className="profile-email">
            You are browsing in Guest View. Sign in with Google to use Scanner,
            Ledger actions, and Exports.
          </p>
          <button
            type="button"
            className="btn-teal icon-btn-inline"
            onClick={onSignInRequest}
            disabled={signingIn}
          >
            <ProfileSignInIcon />
            <span>{signingIn ? "Signing in..." : "Sign in with Google"}</span>
          </button>
        </div>
      </section>
    );
  }

  const initial = (user.displayName || user.email || "U")
    .charAt(0)
    .toUpperCase();
  const accountDisplay = user.email || user.displayName || user.uid;

  return (
    <section className="profile-panel">
      <div className="profile-header-row">
        <div className="profile-user-info">
          {user.photoURL ? (
            <img
              src={user.photoURL}
              alt={user.displayName || "User avatar"}
              className="profile-avatar"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="profile-avatar-fallback">{initial}</div>
          )}

          <div>
            <h2 className="profile-name">
              {user.displayName || "Google User"}
            </h2>
            <div className="profile-email">{user.email}</div>
          </div>
        </div>
      </div>

      {renderThemeCard()}

      <div className="profile-stats-grid">
        <div className="profile-stat-card">
          <div className="profile-stat-label">Today&apos;s Bills</div>
          <div className="profile-stat-val">{todayBills}</div>
        </div>
        <div className="profile-stat-card">
          <div className="profile-stat-label">Total Stored</div>
          <div className="profile-stat-val">{totalBills}</div>
        </div>
        <div className="profile-stat-card">
          <div className="profile-stat-label">Latest Bill ID</div>
          <div className="profile-stat-val">{latestBillId || "None"}</div>
        </div>
      </div>

      <div className="profile-uid-box">
        <span>Cloud Ledger Account</span>
        <code>users/{accountDisplay}/bills</code>
      </div>

      <div className="profile-quick-actions">
        <button
          type="button"
          className="btn-teal"
          onClick={() => onNavigate?.("scanner")}
        >
          Scan New Bill
        </button>
        <button
          type="button"
          className="btn-light"
          onClick={() => onNavigate?.("ledger")}
        >
          View Ledger
        </button>
        {canInstall && (
          <button type="button" className="btn-light" onClick={onInstallApp}>
            Install BillScan App
          </button>
        )}
        <button
          type="button"
          className="btn-light mobile-profile-signout"
          onClick={onLogout}
        >
          Sign Out
        </button>
      </div>
    </section>
  );
}
