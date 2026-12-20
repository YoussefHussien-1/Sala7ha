import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import TechnicianCard from "../components/TechnicianCard";
import { useAuth } from "../context/useAuth";
import { useFavorites } from "../context/useFavorites";

export default function FavoritesPage() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { favorites, loading, ready, error, reloadFavorites } = useFavorites();
  const [actionError, setActionError] = useState("");

  const isCustomer = user?.role === "CUSTOMER";

  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      navigate("/login", { replace: true });
      return;
    }

    if (user.role !== "CUSTOMER") {
      navigate("/technician/requests", { replace: true });
    }
  }, [user, authLoading, navigate]);

  // Refresh on every visit so availability and prices are current.
  useEffect(() => {
    if (isCustomer) reloadFavorites();
  }, [isCustomer, reloadFavorites]);

  if (authLoading || (isCustomer && (!ready || (loading && favorites.length === 0)))) {
    return (
      <div className="flex min-h-[55vh] items-center justify-center">
        <p role="status" className="text-sm font-medium text-secondary">
          Loading your favorite technicians...
        </p>
      </div>
    );
  }

  if (!isCustomer) return null;

  return (
    <section className="mx-auto max-w-7xl py-6 sm:py-10">
      <div className="mb-7 flex flex-col justify-between gap-4 border-b border-line pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-primary">
            Saved technicians
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-heading sm:text-4xl">
            Favorites
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-secondary">
            Keep the technicians you trust in one place and open their profile to book them again.
          </p>
        </div>

        <Link to="/technicians" className="btn-secondary self-start sm:self-auto">
          Find technicians
        </Link>
      </div>

      {error && (
        <div role="alert" className="mb-5 flex flex-col items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 sm:flex-row sm:items-center sm:justify-between">
          <span>{error}</span>
          <button type="button" onClick={reloadFavorites} className="btn-secondary">
            Try again
          </button>
        </div>
      )}

      {actionError && (
        <div role="alert" className="mb-5 flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <span>{actionError}</span>
          <button type="button" onClick={() => setActionError("")} className="shrink-0 font-semibold hover:underline">
            Dismiss
          </button>
        </div>
      )}

      {!error && favorites.length === 0 && (
        <div className="card px-6 py-14 text-center">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-primary-soft text-primary">
            <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 20.5s-7.5-4.6-9.3-9.4C1.4 7.6 3.7 4 7.3 4c2 0 3.6 1.1 4.7 2.7C13.1 5.1 14.7 4 16.7 4c3.6 0 5.9 3.6 4.6 7.1-1.8 4.8-9.3 9.4-9.3 9.4Z" />
            </svg>
          </div>
          <h2 className="mt-5 text-lg font-bold text-heading">
            No favorite technicians yet
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-secondary">
            Tap the heart on a technician&apos;s card or profile to save them here.
          </p>
          <Link to="/technicians" className="btn-primary mt-5">
            Browse technicians
          </Link>
        </div>
      )}

      {favorites.length > 0 && (
        <>
          <p role="status" className="mb-4 text-sm text-secondary">
            {loading ? "Refreshing..." : (
              <>
                <strong className="text-heading">{favorites.length}</strong>{" "}
                saved {favorites.length === 1 ? "technician" : "technicians"}
              </>
            )}
          </p>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {favorites.map((favorite) => (
              <TechnicianCard
                key={favorite.id}
                technician={favorite.technician}
                onFavoriteError={setActionError}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
