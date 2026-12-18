// Full class strings so Tailwind can find them when scanning the source.
const STAR_SIZES = {
  sm: "h-3.5 w-3.5",
  md: "h-4 w-4",
  lg: "h-6 w-6",
};

function StarRow({ starClass, colorClass }) {
  return (
    <span className={`flex ${colorClass}`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <svg key={star} viewBox="0 0 20 20" className={`shrink-0 ${starClass}`} fill="currentColor" aria-hidden="true">
          <path d="M10 1.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L10 14.9l-5.2 2.7 1-5.8L1.6 7.7l5.8-.8L10 1.6Z" />
        </svg>
      ))}
    </span>
  );
}

// Read-only star display. Partial values are drawn as partly filled stars.
export default function StarRating({ value, size = "md" }) {
  const rating = Math.min(Math.max(Number(value) || 0, 0), 5);
  const starClass = STAR_SIZES[size] || STAR_SIZES.md;

  return (
    <span role="img" aria-label={`Rated ${rating.toFixed(1)} out of 5`} className="relative inline-flex shrink-0">
      <StarRow starClass={starClass} colorClass="text-slate-200" />
      <span className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${(rating / 5) * 100}%` }}>
        <StarRow starClass={starClass} colorClass="text-amber-400" />
      </span>
    </span>
  );
}
