import "./Navbar.css";

function BrandIcon() {
  return (
    <svg
      width="22"
      height="22"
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

function ArrowIcon({ open }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {open ? <path d="m15 18-6-6 6-6" /> : <path d="m9 18 6-6-6-6" />}
    </svg>
  );
}

function NavIcon({ id }) {
  switch (id) {
    case "scanner":
      return (
        <svg
          width="21"
          height="21"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M3 7V5a2 2 0 0 1 2-2h2" />
          <path d="M17 3h2a2 2 0 0 1 2 2v2" />
          <path d="M21 17v2a2 2 0 0 1-2 2h-2" />
          <path d="M7 21H5a2 2 0 0 1-2-2v-2" />
          <line x1="7" y1="12" x2="17" y2="12" />
        </svg>
      );
    case "ledger":
      return (
        <svg
          width="21"
          height="21"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
          <path d="M8 7h8" />
          <path d="M8 11h8" />
        </svg>
      );
    case "filters":
      return (
        <svg
          width="21"
          height="21"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <line x1="4" y1="6" x2="20" y2="6" />
          <line x1="7" y1="12" x2="17" y2="12" />
          <line x1="10" y1="18" x2="14" y2="18" />
        </svg>
      );
    case "calendar":
      return (
        <svg
          width="21"
          height="21"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect x="3" y="4" width="18" height="18" rx="2" />
          <line x1="16" y1="2" x2="16" y2="6" />
          <line x1="8" y1="2" x2="8" y2="6" />
          <line x1="3" y1="10" x2="21" y2="10" />
        </svg>
      );
    case "profile":
    default:
      return (
        <svg
          width="21"
          height="21"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="8" r="4" />
          <path d="M4 20a8 8 0 0 1 16 0" />
        </svg>
      );
  }
}

function AccountBadgeIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="8" r="4" />
      <path d="M4 20a8 8 0 0 1 16 0" />
    </svg>
  );
}

function SignInIcon() {
  return (
    <svg
      width="15"
      height="15"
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

function LogoutIcon() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </svg>
  );
}

function EyeDemoIcon() {
  return (
    <svg
      width="16"
      height="16"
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

const NAV_TABS = [
  { id: "scanner", label: "Scanner" },
  { id: "ledger", label: "Ledger" },
  { id: "filters", label: "Filters" },
  { id: "calendar", label: "Calendar" },
  { id: "profile", label: "Profile" },
];

export default function Navbar({
  navOpen,
  onToggleNav,
  activeTab,
  onNavTabClick,
  todayBillsCount,
  user,
  onLogout,
  onSignIn,
}) {
  return (
    <aside
      className={`left-navbar ${navOpen ? "" : "is-closed"}`}
      aria-label="Sidebar Navbar"
    >
      <div>
        <div className="sidebar-top">
          <div className="brand-box">
            <div className="brand-badge">
              <BrandIcon />
            </div>
            <span className="brand-label">BillScan</span>
          </div>

          <button
            type="button"
            className="arrow-toggle-btn"
            onClick={onToggleNav}
            title={navOpen ? "Close Navbar" : "Show Navbar"}
            aria-label={navOpen ? "Close Navbar" : "Show Navbar"}
          >
            <ArrowIcon open={navOpen} />
          </button>
        </div>

        <nav className="nav-menu">
          {NAV_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`nav-item-btn ${activeTab === tab.id ? "is-active" : ""}`}
              onClick={() => onNavTabClick(tab.id)}
            >
              <span className="nav-glyph">
                <NavIcon id={tab.id} />
              </span>
              <span className="nav-text">{tab.label}</span>
            </button>
          ))}
        </nav>
      </div>

      <div className="sidebar-footer">
        <div className="today-box">
          <span className="today-label">Today</span>
          <strong>{todayBillsCount}</strong>
        </div>

        <div className="user-account-box">
          {user ? (
            <>
              <div className="user-pill-row">
                <span className="user-pill-icon" aria-hidden="true">
                  <AccountBadgeIcon />
                </span>
                <span className="user-email-label" title={user.email || ""}>
                  {user.email}
                </span>
              </div>

              <button
                type="button"
                className="btn-light sm sign-out-icon-btn"
                onClick={onLogout}
              >
                <LogoutIcon />
                <span>Sign Out</span>
              </button>
            </>
          ) : (
            <>
              <div className="user-pill-row">
                <span className="user-pill-icon" aria-hidden="true">
                  <EyeDemoIcon />
                </span>
                <span className="user-email-label">Guest View</span>
              </div>

              <button
                type="button"
                className="btn-teal sm sign-out-icon-btn"
                onClick={onSignIn}
              >
                <SignInIcon />
                <span>Sign In</span>
              </button>
            </>
          )}
        </div>
      </div>
    </aside>
  );
}
