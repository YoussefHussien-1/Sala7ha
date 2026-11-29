// Line icons in the same style as the Navbar logo. "All" is used for the
// card that lists every specialty.
const PATHS = {
  Electrical: "M13 2 4 14h6l-1 8 9-12h-6l1-8Z",
  Plumbing: "M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11Z",
  AC: "M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 3.5l3 2 3-2M9 20.5l3-2 3 2",
  Carpentry: "m14 7 3 3M3 21l9.5-9.5M11 5l3-3 8 8-3 3-8-8Z",
  General:
    "M14.7 6.3a4 4 0 0 0-5 5L3 18l3 3 6.7-6.7a4 4 0 0 0 5-5L15 12l-3-3 2.7-2.7Z",
  All: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",
};

export default function CategoryIcon({ category, className = "h-6 w-6" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={PATHS[category] || PATHS.General} />
    </svg>
  );
}
