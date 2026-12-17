import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import FavoritesContext from "./FavoritesContext";
import { useAuth } from "./useAuth";
import {
  addFavorite,
  getFavorites,
  removeFavorite,
} from "../services/favoriteService";

const NO_FAVORITES = [];

const errorMessage = (error, fallback) =>
  error.response?.data?.message || fallback;

// Holds the signed-in customer's saved technicians so every page shows the
// same saved state. Other roles and visitors get an empty, disabled context.
export function FavoritesProvider({ children }) {
  const { user } = useAuth();

  // A new user object is created on every login and session restore, so
  // comparing by identity reloads favorites whenever the session changes.
  const customer = user?.role === "CUSTOMER" ? user : null;

  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState({
    user: null,
    attempt: -1,
    favorites: NO_FAVORITES,
    error: "",
  });
  const [pendingIds, setPendingIds] = useState(() => new Set());
  const pendingRef = useRef(new Set());

  // `ready` stays true while a reload runs, so the current list stays visible.
  const ready = Boolean(customer) && result.user === customer;
  const loading = Boolean(customer) && (!ready || result.attempt !== attempt);
  const favorites = ready ? result.favorites : NO_FAVORITES;
  const error = ready && !loading ? result.error : "";

  useEffect(() => {
    if (!customer) return;

    const controller = new AbortController();

    getFavorites({ signal: controller.signal })
      .then((loadedFavorites) => {
        if (controller.signal.aborted) return;
        setResult({ user: customer, attempt, favorites: loadedFavorites, error: "" });
      })
      .catch((loadError) => {
        if (controller.signal.aborted) return;
        setResult((previous) => ({
          user: customer,
          attempt,
          favorites: previous.user === customer ? previous.favorites : NO_FAVORITES,
          error: errorMessage(
            loadError,
            "Could not load your favorite technicians. Please try again."
          ),
        }));
      });

    return () => controller.abort();
  }, [customer, attempt]);

  const savedIds = useMemo(
    () => new Set(favorites.map((favorite) => String(favorite.technicianId))),
    [favorites]
  );

  const isFavorite = useCallback(
    (technicianId) => savedIds.has(String(technicianId)),
    [savedIds]
  );

  const isPending = useCallback(
    (technicianId) => pendingIds.has(String(technicianId)),
    [pendingIds]
  );

  const reloadFavorites = useCallback(() => {
    setAttempt((current) => current + 1);
  }, []);

  // The ref blocks a second click before the re-render disables the button.
  const setPending = useCallback((technicianId, pending) => {
    if (pending) pendingRef.current.add(technicianId);
    else pendingRef.current.delete(technicianId);
    setPendingIds(new Set(pendingRef.current));
  }, []);

  const updateFavorites = useCallback(
    (update) => {
      setResult((previous) =>
        previous.user === customer
          ? { ...previous, favorites: update(previous.favorites) }
          : previous
      );
    },
    [customer]
  );

  // Add or remove one technician. Throws an Error with a readable message on
  // failure so the calling page can show it.
  const toggleFavorite = useCallback(
    async (technicianId) => {
      const id = String(technicianId);
      if (!customer || pendingRef.current.has(id)) return;

      const wasSaved = savedIds.has(id);
      setPending(id, true);

      try {
        if (wasSaved) {
          try {
            await removeFavorite(id);
          } catch (removeError) {
            // 404: it was already removed, for example in another tab.
            if (removeError.response?.status !== 404) throw removeError;
          }
          updateFavorites((current) =>
            current.filter((favorite) => String(favorite.technicianId) !== id)
          );
        } else {
          try {
            const favorite = await addFavorite(id);
            updateFavorites((current) => [
              favorite,
              ...current.filter((item) => String(item.technicianId) !== id),
            ]);
          } catch (addError) {
            // 409: it is already saved, for example from another tab.
            // Reload to pick up the saved entry.
            if (addError.response?.status !== 409) throw addError;
            reloadFavorites();
          }
        }
      } catch (toggleError) {
        throw new Error(
          errorMessage(
            toggleError,
            wasSaved
              ? "Could not remove this technician from your favorites."
              : "Could not save this technician to your favorites."
          ),
          { cause: toggleError }
        );
      } finally {
        setPending(id, false);
      }
    },
    [customer, savedIds, setPending, updateFavorites, reloadFavorites]
  );

  const value = useMemo(
    () => ({
      enabled: Boolean(customer),
      favorites,
      loading,
      ready,
      error,
      isFavorite,
      isPending,
      toggleFavorite,
      reloadFavorites,
    }),
    [customer, favorites, loading, ready, error, isFavorite, isPending, toggleFavorite, reloadFavorites]
  );

  return (
    <FavoritesContext.Provider value={value}>
      {children}
    </FavoritesContext.Provider>
  );
}
