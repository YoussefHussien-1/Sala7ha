import { useFavorites } from "../context/useFavorites";

function HeartIcon({ filled }) {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 20.5s-7.5-4.6-9.3-9.4C1.4 7.6 3.7 4 7.3 4c2 0 3.6 1.1 4.7 2.7C13.1 5.1 14.7 4 16.7 4c3.6 0 5.9 3.6 4.6 7.1-1.8 4.8-9.3 9.4-9.3 9.4Z" />
    </svg>
  );
}

// Save/remove toggle for one technician. Renders nothing unless the signed-in
// user is a customer. `onError` receives a message when a change fails and an
// empty string when a new attempt starts.
export default function FavoriteButton({ technicianId, technicianName = "this technician", showLabel = false, onError }) {
  const { enabled, ready, isFavorite, isPending, toggleFavorite } = useFavorites();

  if (!enabled || !technicianId) return null;

  const saved = isFavorite(technicianId);
  const pending = isPending(technicianId);

  const handleClick = async () => {
    onError?.("");
    try {
      await toggleFavorite(technicianId);
    } catch (error) {
      onError?.(error.message);
    }
  };

  const stateClass = saved
    ? "border-primary/40 bg-primary-soft text-primary"
    : "border-line bg-white text-secondary hover:bg-primary-soft hover:text-primary";

  if (showLabel) {
    return (
      <button
        type="button"
        onClick={handleClick}
        disabled={!ready || pending}
        aria-label={saved ? `Saved. Remove ${technicianName} from favorites` : `Save ${technicianName} to favorites`}
        className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition focus:outline-none focus:ring-2 focus:ring-primary/30 disabled:cursor-not-allowed disabled:opacity-60 ${stateClass}`}
      >
        <HeartIcon filled={saved} />
        <span>{pending ? (saved ? "Removing..." : "Saving...") : saved ? "Saved" : "Save to favorites"}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={!ready || pending}
      aria-pressed={saved}
      aria-label={`Save ${technicianName} to favorites`}
      title={saved ? "Saved to favorites. Click to remove." : "Save to favorites"}
      className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl border transition focus:outline-none focus:ring-2 focus:ring-primary/30 disabled:cursor-not-allowed disabled:opacity-60 ${stateClass}`}
    >
      <HeartIcon filled={saved} />
    </button>
  );
}
