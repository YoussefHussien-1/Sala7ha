import { getRequestStatusDetails } from "../utils/requestFormatters";

export default function RequestStatusTracker({ status }) {
  const details = getRequestStatusDetails(status);
  const isCompleted = status === "COMPLETED";
  const isAccepted = status === "ACCEPTED";
  const isInProgress = status === "IN_PROGRESS";
  const isRejected = status === "REJECTED";
  const isCancelled = status === "CANCELLED";

  const iconTone = isRejected
    ? "bg-red-100 text-red-700"
    : isCancelled
      ? "bg-slate-200 text-slate-700"
      : isCompleted
        ? "bg-green-100 text-green-700"
        : isInProgress
          ? "bg-orange-100 text-orange-700"
          : isAccepted
            ? "bg-emerald-100 text-emerald-700"
            : "bg-amber-100 text-amber-700";

  return (
    <div className="rounded-xl border border-line bg-page p-4">
      <div className="flex items-center gap-3">
        <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${iconTone}`}>
          {isRejected || isCancelled ? (
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
              <path d="m6 6 12 12M18 6 6 18" />
            </svg>
          ) : isCompleted || isAccepted ? (
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
              <path d="m5 12 4 4L19 6" />
            </svg>
          ) : isInProgress ? (
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path d="m14.7 6.3 3 3M4 20l4.2-1 9.9-9.9a2.1 2.1 0 0 0-3-3L5.2 16 4 20Z" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 7v5l3 2" />
            </svg>
          )}
        </span>

        <div className="min-w-0">
          <p className="text-sm font-semibold text-heading">{details.label}</p>
          <p className="mt-0.5 text-sm text-secondary">{details.description}</p>
        </div>
      </div>
    </div>
  );
}
