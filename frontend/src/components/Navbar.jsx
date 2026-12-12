import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";

const linkClass = ({ isActive }) =>
  `text-sm font-medium transition ${
    isActive
      ? "text-primary"
      : "text-secondary hover:text-heading"
  }`;

const mobileLinkClass = ({ isActive }) =>
  `block rounded-lg px-3 py-2 text-sm font-medium transition ${
    isActive
      ? "bg-primary-soft text-primary"
      : "text-secondary hover:bg-page hover:text-heading"
  }`;

export default function Navbar() {
  const { user, isAuthenticated, loading, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);

  const handleLogout = () => {
    closeMenu();
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-white/90 backdrop-blur">
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        {/* Logo */}
        <Link to="/" onClick={closeMenu} className="flex items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-primary text-white">
            <svg
              viewBox="0 0 24 24"
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5Z" />
            </svg>
          </span>

          <span className="text-lg font-bold text-heading">Sala7ha</span>
        </Link>

        {/* Desktop Navigation Links */}
        <div className="hidden items-center gap-6 md:flex">
          <NavLink to="/" end className={linkClass}>
            Home
          </NavLink>

          {(!isAuthenticated || user?.role === "CUSTOMER") && (
            <NavLink to="/technicians" className={linkClass}>
              Find Technicians
            </NavLink>
          )}

          {isAuthenticated && user?.role === "CUSTOMER" && (
            <NavLink to="/requests" className={linkClass}>
              My Requests
            </NavLink>
          )}

          {isAuthenticated && user?.role === "TECHNICIAN" && (
            <>
              <NavLink to="/technician/requests" className={linkClass}>
                Incoming Requests
              </NavLink>

              <NavLink to="/technician/profile" className={linkClass}>
                My Profile
              </NavLink>
            </>
          )}
        </div>

        {/* Authentication Section + Mobile Toggle */}
        <div className="flex items-center gap-2 sm:gap-3">
          {loading ? (
            <span className="text-sm text-secondary">Loading...</span>
          ) : isAuthenticated ? (
            <>
              <div className="hidden text-right sm:block">
                <p className="text-sm font-semibold text-heading">
                  {user.name}
                </p>

                <p className="text-xs text-secondary">{user.role}</p>
              </div>

              <button onClick={handleLogout} className="btn-secondary">
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" onClick={closeMenu} className="btn-secondary">
                Login
              </Link>

              <Link to="/register" onClick={closeMenu} className="btn-primary">
                Sign up
              </Link>
            </>
          )}

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            aria-expanded={menuOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-white text-heading transition hover:bg-page md:hidden"
          >
            <svg
              viewBox="0 0 24 24"
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              {menuOpen ? (
                <path d="M6 6l12 12M18 6 6 18" strokeLinecap="round" />
              ) : (
                <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
              )}
            </svg>
          </button>
        </div>
      </nav>

      {/* Mobile Navigation Menu */}
      {menuOpen && (
        <div className="border-t border-line bg-white px-4 py-3 md:hidden">
          <div className="space-y-1">
            <NavLink to="/" end onClick={closeMenu} className={mobileLinkClass}>
              Home
            </NavLink>

            {(!isAuthenticated || user?.role === "CUSTOMER") && (
              <NavLink
                to="/technicians"
                onClick={closeMenu}
                className={mobileLinkClass}
              >
                Find Technicians
              </NavLink>
            )}

            {isAuthenticated && user?.role === "CUSTOMER" && (
              <NavLink
                to="/requests"
                onClick={closeMenu}
                className={mobileLinkClass}
              >
                My Requests
              </NavLink>
            )}

            {isAuthenticated && user?.role === "TECHNICIAN" && (
              <>
                <NavLink
                  to="/technician/requests"
                  onClick={closeMenu}
                  className={mobileLinkClass}
                >
                  Incoming Requests
                </NavLink>

                <NavLink
                  to="/technician/profile"
                  onClick={closeMenu}
                  className={mobileLinkClass}
                >
                  My Profile
                </NavLink>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
