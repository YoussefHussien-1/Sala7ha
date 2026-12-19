
import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";

const linkClass = ({ isActive }) =>
  `whitespace-nowrap text-sm font-semibold transition ${isActive ? "text-primary" : "text-secondary hover:text-heading"}`;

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
        <Link to="/" className="flex items-center gap-2">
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

          <span className="text-lg font-bold text-heading">
            Sala7ha
          </span>
        </Link>

{/* Navigation Links */}
<div className="hidden items-center gap-6 md:flex">
  <NavLink to="/" end className={linkClass}>
    Home
  </NavLink>

  {/* Customers can find technicians */}
  {(!isAuthenticated || user?.role === "CUSTOMER") && (
    <NavLink to="/technicians" className={linkClass}>
      Find Technicians
    </NavLink>
  )}

  {/* Customer Dashboard */}
  {isAuthenticated && user?.role === "CUSTOMER" && (
    <NavLink to="/requests" className={linkClass}>
      My Requests
    </NavLink>
  )}
 {/* Customer Account Settings */}
  {isAuthenticated && user?.role === "CUSTOMER" && (
  <NavLink to="/account/settings" className={linkClass}>
    Account Settings
  </NavLink>
)}

{/* Customer Account Settings */}
{isAuthenticated && user?.role === "CUSTOMER" && (
  <NavLink to="/account/settings" className={linkClass}>
    Account Settings
  </NavLink>
)}
{/* Saved Service Addresses */}
{isAuthenticated && user?.role === "CUSTOMER" && (
  <NavLink to="/account/addresses" className={linkClass}>
    Saved Addresses
  </NavLink>
)}

  {/* Technician Dashboard */}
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

{/* Mobile Menu Button */}
<button
  type="button"
  onClick={() => setMenuOpen((previous) => !previous)}
  className="inline-flex items-center justify-center rounded-lg p-2 text-secondary hover:bg-page md:hidden"
  aria-label={menuOpen ? "Close menu" : "Open menu"}
  aria-expanded={menuOpen}
>
  {menuOpen ? (
    <svg
      className="h-6 w-6"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  ) : (
    <svg
      className="h-6 w-6"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      <path d="M4 6h16M4 12h16M4 18h16" />
    </svg>
  )}
</button>


        {/* Authentication Section */}
        <div className="flex items-center gap-3">

          {loading ? (
            <span className="text-sm text-secondary">
              Loading...
            </span>
          ) : isAuthenticated ? (
            <>
              <div className="hidden text-right sm:block">
                <p className="text-sm font-semibold text-heading">
                  {user.name}
                </p>

                <p className="text-xs text-secondary">
                  {user.role}
                </p>
              </div>

              <button
                onClick={handleLogout}
                className="btn-secondary"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn-secondary">
                Login
              </Link>

              <Link to="/register" className="btn-primary">
                Sign up
              </Link>
            </>
          )}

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

{/* Customer Saved Addresses */}
{isAuthenticated && user?.role === "CUSTOMER" && (
  <NavLink
    to="/account/addresses"
    onClick={closeMenu}
    className={mobileLinkClass}
  >
    Saved Addresses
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

            {isAuthenticated && user?.role === "CUSTOMER" && (
              <NavLink
              to="/account/settings"
              onClick={closeMenu}
              className={mobileLinkClass}
            >
            Account Settings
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
