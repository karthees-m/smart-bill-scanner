import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { useRegisterSW } from "virtual:pwa-register/react";
import { auth } from "./firebase";
import {
  deleteBillForUser,
  formatIsoDate,
  saveBillForUser,
  subscribeUserBills,
  syncUserProfile,
  updateBillForUser,
} from "./services/billDb";
import LoginPage from "./components/LoginPage";
import Navbar from "./components/Navbar";
import Scanner from "./components/Scanner";
import "./App.css";

const Ledger = lazy(() => import("./components/Ledger"));
const Filters = lazy(() => import("./components/Filters"));
const Calendar = lazy(() => import("./components/Calendar"));
const Profile = lazy(() => import("./components/Profile"));
const Footer = lazy(() => import("./components/Footer"));

const THEME_STORAGE_KEY = "billscan_theme";
const PULL_THRESHOLD = 68;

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

export default function App() {
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [isGuestDemo, setIsGuestDemo] = useState(false);
  const [loginNotice, setLoginNotice] = useState("");

  const [theme, setTheme] = useState(() => {
    if (typeof window === "undefined") return "light";
    return localStorage.getItem(THEME_STORAGE_KEY) === "dark"
      ? "dark"
      : "light";
  });

  const [activeTab, setActiveTab] = useState("scanner");
  const [navOpen, setNavOpen] = useState(true);
  const [bills, setBills] = useState([]);
  const [savingBill, setSavingBill] = useState(false);
  const [toastMsg, setToastMsg] = useState("");
  const [highlightedBillId, setHighlightedBillId] = useState("");
  const [refreshTick, setRefreshTick] = useState(0);

  const [pullDistance, setPullDistance] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);
  const touchStartYRef = useRef(0);
  const pullingRef = useRef(false);
  const lastNavTapRef = useRef({ id: "", time: 0 });

  const [isOnline, setIsOnline] = useState(
    typeof navigator !== "undefined" ? navigator.onLine : true,
  );
  const [installPromptEvent, setInstallPromptEvent] = useState(null);

  const {
    offlineReady: [offlineReady, setOfflineReady],
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [theme]);

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  };

  const showToast = (msg) => {
    setToastMsg(msg);
  };

  useEffect(() => {
    if (!toastMsg) return undefined;
    const t = setTimeout(() => setToastMsg(""), 2200);
    return () => clearTimeout(t);
  }, [toastMsg]);

  const runCircleRefresh = (offsetY = 64) => {
    if (isSpinning) return;
    setIsSpinning(true);
    setPullDistance(offsetY);
    window.scrollTo({ top: 0, behavior: "smooth" });
    setRefreshTick((n) => n + 1);

    setTimeout(() => {
      setIsSpinning(false);
      setPullDistance(0);
    }, 650);
  };

  const handleNavTabClick = (tabId) => {
    const now = Date.now();
    const prev = lastNavTapRef.current;

    if (prev.id === tabId && now - prev.time < 360) {
      lastNavTapRef.current = { id: "", time: 0 };
      runCircleRefresh(64);
      return;
    }

    lastNavTapRef.current = { id: tabId, time: now };
    setActiveTab(tabId);
  };

  const handleTouchStart = (e) => {
    if (isSpinning) return;
    if (window.scrollY <= 2 && e.touches.length === 1) {
      touchStartYRef.current = e.touches[0].clientY;
      pullingRef.current = true;
    } else {
      pullingRef.current = false;
    }
  };

  const handleTouchMove = (e) => {
    if (!pullingRef.current || isSpinning) return;
    if (window.scrollY > 2) {
      pullingRef.current = false;
      setPullDistance(0);
      return;
    }

    const deltaY = e.touches[0].clientY - touchStartYRef.current;
    if (deltaY > 6) {
      const damped = Math.min(96, (deltaY - 6) * 0.5);
      setPullDistance(damped);
    } else {
      setPullDistance(0);
    }
  };

  const handleTouchEnd = () => {
    if (!pullingRef.current) return;
    pullingRef.current = false;

    if (pullDistance >= PULL_THRESHOLD) {
      runCircleRefresh(64);
    } else {
      setPullDistance(0);
    }
  };

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
    };
    const handleOffline = () => setIsOnline(false);
    const handleBeforeInstall = (e) => {
      e.preventDefault();
      setInstallPromptEvent(e);
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    window.addEventListener("beforeinstallprompt", handleBeforeInstall);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
    };
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
      if (currentUser) {
        setIsGuestDemo(false);
        setLoginNotice("");
        try {
          await syncUserProfile(currentUser);
        } catch (err) {
          console.error("Profile sync error:", err);
        }
      } else {
        setBills([]);
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!user?.uid) return undefined;
    return subscribeUserBills(
      user.uid,
      (items) => setBills(items),
      (err) => console.error("Firestore bills error:", err),
    );
  }, [user, refreshTick]);

  const activeBills = user ? bills : [];

  const todayBillsCount = useMemo(() => {
    const todayIso = formatIsoDate(new Date());
    return activeBills.filter((b) => b.billDate === todayIso).length;
  }, [activeBills]);

  const latestBillId = activeBills[0]?.billId || "";

  const requireLoginForAction = (actionLabel = "use this feature") => {
    setLoginNotice(`Sign in with Google to ${actionLabel}.`);
    setIsGuestDemo(false);
  };

  const handleCaptureBill = async (captured) => {
    if (!user?.uid) {
      requireLoginForAction("save scanned bills");
      throw new Error("Please sign in with Google to save scanned bills.");
    }
    if (savingBill) return;
    setSavingBill(true);
    try {
      const saved = await saveBillForUser(
        user.uid,
        user.email,
        {
          ...captured,
          file: captured.file,
          fileName: captured.file?.name || "receipt.jpg",
          source: captured.source || "camera",
          vendorName: captured.vendorName || captured.vendor || "General Store",
          vendor: captured.vendor || captured.vendorName || "General Store",
          category: captured.category || "Other",
          paymentMode: captured.paymentMode || "UPI",
          note: captured.note || "",
          billDate:
            captured.billDate || captured.date || formatIsoDate(new Date()),
          gstAmount: Number(captured.gstAmount || 0),
          totalAmount: Number(captured.totalAmount || 0),
          subtotal: Number(captured.subtotal || 0),
          image: captured.image || captured.receiptImage || "",
          receiptImage: captured.receiptImage || captured.image || "",
          status: "Saved to Cloud Ledger",
        },
        activeBills,
      );
      setHighlightedBillId(saved.billId);
      setActiveTab("ledger");
      showToast("Save successful");
      return saved;
    } catch (err) {
      console.error("Save bill failed:", err);
      throw err;
    } finally {
      setSavingBill(false);
    }
  };

  const handleUpdateBill = async (billId, updates) => {
    if (!user?.uid || !billId) {
      requireLoginForAction("modify bills");
      return;
    }
    await updateBillForUser(user.uid, billId, updates);
    showToast("Updated");
  };

  const handleDeleteBill = async (billId) => {
    if (!user?.uid || !billId) {
      requireLoginForAction("delete bills");
      return;
    }
    await deleteBillForUser(user.uid, billId);
    showToast("Deleted");
  };

  const handleVisitAsGuest = () => {
    setLoginNotice("");
    setIsGuestDemo(true);
    setActiveTab("scanner");
  };

  const handleLogout = async () => {
    await signOut(auth);
    setIsGuestDemo(false);
    setLoginNotice("");
    setActiveTab("scanner");
  };

  const handleInstallApp = async () => {
    if (!installPromptEvent) return;
    installPromptEvent.prompt();
    await installPromptEvent.userChoice;
    setInstallPromptEvent(null);
  };

  if (!authReady) {
    return (
      <div className="auth-gate">
        <div className="auth-card">
          <div className="brand-badge">
            <BrandIcon />
          </div>
          <h1 className="auth-title">BillScan</h1>
          <p className="auth-sub">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user && !isGuestDemo) {
    return (
      <LoginPage
        onVisitAsGuest={handleVisitAsGuest}
        externalNotice={loginNotice}
      />
    );
  }

  const showSpinner = pullDistance > 2 || isSpinning;
  const pullRotation = isSpinning ? undefined : `${pullDistance * 4.5}deg`;

  return (
    <div
      className="app-page-shell"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {showSpinner && (
        <div
          className="circle-refresh-bubble"
          style={{
            transform: `translate(-50%, ${Math.max(12, pullDistance)}px)`,
            opacity: isSpinning ? 1 : Math.min(1, pullDistance / 32),
          }}
          role="status"
          aria-label="Refreshing"
        >
          <span
            className={`circle-spinner-ring ${isSpinning ? "is-spinning" : ""}`}
            style={
              pullRotation
                ? { transform: `rotate(${pullRotation})` }
                : undefined
            }
          />
        </div>
      )}

      {toastMsg && (
        <div className="toast-banner" role="status">
          {toastMsg}
        </div>
      )}

      <div className="app-layout">
        <Navbar
          navOpen={navOpen}
          onToggleNav={() => setNavOpen((prev) => !prev)}
          activeTab={activeTab}
          onNavTabClick={handleNavTabClick}
          todayBillsCount={todayBillsCount}
          user={user}
          onLogout={handleLogout}
          onSignIn={() => {
            setLoginNotice("");
            setIsGuestDemo(false);
          }}
        />

        <main className="right-workspace">
          <div className="workspace-inner" key={refreshTick}>
            {!user && isGuestDemo && (
              <div
                className="guest-demo-banner"
                role="region"
                aria-label="Guest View Notice"
              >
                <div className="guest-demo-text">
                  <strong>Guest View:</strong> Preview only. Sign in with Google
                  to scan, save, edit, delete, or export bills.
                </div>
                <button
                  type="button"
                  className="btn-teal sm icon-btn-inline"
                  onClick={() => {
                    setLoginNotice("");
                    setIsGuestDemo(false);
                  }}
                >
                  <SignInIcon />
                  <span>Sign In</span>
                </button>
              </div>
            )}

            {!isOnline && (
              <div className="offline-sync-banner" role="status">
                Offline — will sync when online
              </div>
            )}

            {(offlineReady || needRefresh) && (
              <div className="sw-notice">
                <span>{needRefresh ? "Update ready." : "Offline ready."}</span>
                <div className="sw-strip-btns">
                  {needRefresh && (
                    <button
                      type="button"
                      className="btn-teal sm"
                      onClick={() => updateServiceWorker(true)}
                    >
                      Reload
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn-light sm"
                    onClick={() => {
                      setOfflineReady(false);
                      setNeedRefresh(false);
                    }}
                  >
                    Close
                  </button>
                </div>
              </div>
            )}

            {activeTab === "scanner" && (
              <Scanner
                bills={activeBills}
                existingBills={activeBills}
                onSaveBill={handleCaptureBill}
                onCaptureBill={handleCaptureBill}
                isGuestDemo={!user}
                onRequireSignIn={() =>
                  requireLoginForAction("scan or upload bills")
                }
              />
            )}

            <Suspense
              fallback={<div className="panel-loading">Loading view...</div>}
            >
              {activeTab === "ledger" && (
                <Ledger
                  bills={activeBills}
                  isGuestDemo={!user}
                  onRequireSignIn={() =>
                    requireLoginForAction("modify, delete, or export bills")
                  }
                  onDeleteBill={handleDeleteBill}
                  onUpdateBill={handleUpdateBill}
                  onJumpToScanner={() => setActiveTab("scanner")}
                  highlightedBillId={highlightedBillId}
                  onClearHighlight={() => setHighlightedBillId("")}
                />
              )}
              {activeTab === "filters" && <Filters bills={activeBills} />}
              {activeTab === "calendar" && (
                <Calendar
                  bills={activeBills}
                  onOpenBillInLedger={(billId) => {
                    setHighlightedBillId(billId);
                    setActiveTab("ledger");
                  }}
                />
              )}
              {activeTab === "profile" && (
                <Profile
                  user={user}
                  totalBills={activeBills.length}
                  todayBills={todayBillsCount}
                  latestBillId={latestBillId}
                  theme={theme}
                  onToggleTheme={handleToggleTheme}
                  canInstall={Boolean(installPromptEvent)}
                  onInstallApp={handleInstallApp}
                  onNavigate={(tabId) => setActiveTab(tabId)}
                  onSignInRequest={() => {
                    setLoginNotice("");
                    setIsGuestDemo(false);
                  }}
                  onLogout={handleLogout}
                />
              )}
            </Suspense>
          </div>
        </main>
      </div>

      <Suspense fallback={null}>
        <Footer
          onNavigate={(tabId) => setActiveTab(tabId)}
          user={user}
          bills={activeBills}
          isGuestDemo={!user}
          onRequireSignIn={() => requireLoginForAction("export bills")}
        />
      </Suspense>
    </div>
  );
}
