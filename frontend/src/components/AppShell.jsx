import { useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import Icon from "./Icons.jsx";
import { useAuth } from "../context/AuthContext.jsx";

const navItems = [
  { to: "/app", label: "Overview", icon: "grid", end: true },
  { to: "/app/scan/message", label: "Check a message", icon: "message" },
  { to: "/app/scan/link", label: "Check a link", icon: "link" },
  { to: "/app/scan/call", label: "Check call details", icon: "phone" },
  { to: "/app/history", label: "Scan history", icon: "clock" },
  { to: "/app/safety", label: "Safety guide", icon: "shield" },
  { to: "/app/help", label: "Help & contact", icon: "help" },
];

const titles = {
  "/app": ["Your safety overview", "A calmer way to check before you act."],
  "/app/scan/message": ["Message checker", "Check a suspicious SMS or chat message."],
  "/app/scan/link": ["Link checker", "Inspect a web address without opening it."],
  "/app/scan/call": ["Call details checker", "Describe the call — we never listen to live calls."],
  "/app/history": ["Your scan history", "Review checks saved privately to your account."],
  "/app/safety": ["Stay one step ahead", "Simple actions can stop a scam in its tracks."],
  "/app/help": ["We're here to help", "Know what to do next and where to report."],
};

export default function AppShell() {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const [logoutError, setLogoutError] = useState("");
  const [title, subtitle] = titles[location.pathname] || titles["/app"];

  function closeMenu() {
    setMenuOpen(false);
  }

  async function handleSignOut() {
    setLogoutError("");
    try {
      await signOut();
      navigate("/login", { replace: true });
    } catch (error) {
      setLogoutError(error.message);
    }
  }

  return (
    <div className="app-layout">
      <div className={`sidebar-scrim ${menuOpen ? "visible" : ""}`} onClick={closeMenu} />
      <aside className={`sidebar ${menuOpen ? "sidebar-open" : ""}`} aria-label="Main navigation">
        <NavLink className="brand brand-sidebar" to="/" onClick={closeMenu}>
          <span className="brand-mark"><Icon name="shield" size={21} /></span>
          <span>digital<span className="brand-light">shield</span></span>
        </NavLink>
        <div className="sidebar-label">YOUR SPACE</div>
        <nav className="side-nav">
          {navItems.map((item) => (
            <NavLink
              className={({ isActive }) => `nav-item ${isActive ? "nav-item-active" : ""}`}
              end={item.end}
              key={item.to}
              onClick={closeMenu}
              to={item.to}
            >
              <Icon name={item.icon} size={19} />
              <span>{item.label}</span>
              {item.to === "/app/scan/message" && <span className="nav-new">TRY</span>}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-emergency">
            <div className="emergency-icon">!</div>
            <div><strong>Need to report a scam?</strong><span>Call 1930 in India</span></div>
          </div>
          <a className="sidebar-external" href="https://cybercrime.gov.in" rel="noreferrer" target="_blank">
            cybercrime.gov.in <Icon name="arrow" size={14} />
          </a>
        </div>
      </aside>

      <main className="main-area">
        <header className="app-topbar">
          <button className="icon-button mobile-menu" aria-label="Open menu" onClick={() => setMenuOpen(true)}>
            <Icon name="menu" />
          </button>
          <div className="breadcrumb"><span>Workspace</span><Icon name="chevron" size={15} /><strong>{title}</strong></div>
          <div className="topbar-actions">
            <span className="privacy-chip"><Icon name="lock" size={14} /> Private to your account</span>
            <span className="topbar-user-name">{user?.name}</span>
            <button className="avatar-button" aria-label="Sign out" onClick={handleSignOut} title="Sign out">{user?.name?.slice(0, 1).toUpperCase() || "?"}</button>
          </div>
        </header>
        <div className="page-content">
          {logoutError && <p className="form-error" role="alert">{logoutError}</p>}
          <div className="page-heading">
            <div><div className="eyebrow">DIGITAL SHIELD / YOUR SPACE</div><h1>{title}</h1><p>{subtitle}</p></div>
          </div>
          <Outlet />
        </div>
      </main>
    </div>
  );
}
