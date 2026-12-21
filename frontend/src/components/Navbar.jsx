import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import NotificationBell from "./NotificationBell";

const linkClass = ({ isActive }) =>
  `whitespace-nowrap text-sm font-semibold transition ${
    isActive
      ? "text-primary"
      : "text-secondary hover:text-heading"
  }`;

export default function Navbar() {
  const { user, isAuthenticated, loading, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <header className="sticky top-0 z-30 border-b border-[#F5E8DC] bg-white/95 backdrop-blur">
      <nav className="mx-auto flex min-h-[68px] max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3 sm:px-6 lg:px-8">
        {/* Logo */}
        <Link
          to="/"
          className="flex shrink-0 items-center gap-2.5"
          aria-label="Sala7ha home"
        >
          <span className="text-primary">
            <svg
              viewBox="0 0 24 24"
              className="h-7 w-7"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1V10Z" />
              <path d="M9 21v-6h6v6" />
            </svg>
          </span>

          <span className="text-xl font-extrabold tracking-tight text-heading">
            Sala7ha
          </span>
        </Link>

        {/* Navigation Links */}
        <div className="order-3 flex w-full items-center gap-5 overflow-x-auto pb-1 sm:order-2 sm:w-auto sm:pb-0">
          <NavLink to="/" end className={linkClass}>
            Home
          </NavLink>

          {(!isAuthenticated || user?.role === "CUSTOMER") && (
            <NavLink to="/technicians" className={linkClass}>
              Find Technicians
            </NavLink>
          )}

          {/* Customer Links */}
          {isAuthenticated && user?.role === "CUSTOMER" && (
            <>
              <NavLink to="/requests" className={linkClass}>
                My Requests
              </NavLink>

              <NavLink to="/favorites" className={linkClass}>
                Favorites
              </NavLink>

              <NavLink to="/account/settings" className={linkClass}>
                Account Settings
              </NavLink>

              <NavLink to="/account/addresses" className={linkClass}>
                Saved Addresses
              </NavLink>
            </>
          )}

          {/* Technician Links */}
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

        {/* Authentication Section */}
        <div className="order-2 flex shrink-0 items-center gap-2 sm:order-3 sm:gap-3">
          {loading ? (
            <span className="text-sm text-secondary">Loading...</span>
          ) : isAuthenticated ? (
            <>
              {["CUSTOMER", "TECHNICIAN"].includes(user?.role) && (
                <NotificationBell key={user._id || user.id} />
              )}

              <span className="hidden text-right sm:block">
                <span className="block max-w-32 truncate text-sm font-semibold text-heading">
                  {user.name}
                </span>

                <span className="block text-xs capitalize text-secondary">
                  {user.role?.toLowerCase()}
                </span>
              </span>

              <button
                onClick={handleLogout}
                className="btn-secondary !px-3 !py-2 sm:!px-4"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="inline-flex items-center justify-center rounded-lg border border-primary/50 bg-white px-3.5 py-2 text-sm font-semibold text-primary transition hover:bg-primary-soft sm:px-4"
              >
                Sign in
              </Link>

              <Link
                to="/register"
                className="btn-primary !rounded-lg !px-3.5 !py-2 sm:!px-4"
              >
                Sign up
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}