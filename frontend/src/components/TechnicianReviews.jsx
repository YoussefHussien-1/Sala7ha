import { useEffect, useState } from "react";

import StarRating from "./StarRating";
import { getReceivedReviews, getTechnicianReviews } from "../services/reviewService";
import { formatCreatedAt } from "../utils/requestFormatters";

// Rating summary and customer reviews for one technician: the technician with
// `technicianId`, or with `received` the signed-in technician's own reviews.
export default function TechnicianReviews({
  technicianId,
  received = false,
  eyebrow = "Customer reviews",
  title = "What customers say",
  emptyText = "No reviews yet. Customers can rate this technician after a service request is completed.",
  className = "mt-7 border-t border-line pt-6",
}) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState({ key: "", data: null, error: "" });

  const requestKey = `${received ? "received" : technicianId}|${attempt}`;
  const loading = result.key !== requestKey;
  const { data, error } = loading ? { data: null, error: "" } : result;

  useEffect(() => {
    const controller = new AbortController();
    const options = { signal: controller.signal };

    (received ? getReceivedReviews(options) : getTechnicianReviews(technicianId, options))
      .then((reviews) => {
        if (!controller.signal.aborted) setResult({ key: requestKey, data: reviews, error: "" });
      })
      .catch((loadError) => {
        if (controller.signal.aborted) return;
        setResult({
          key: requestKey,
          data: null,
          error: loadError.response?.data?.message || "Could not load reviews. Please try again.",
        });
      });

    return () => controller.abort();
  }, [technicianId, received, requestKey]);

  const reviewCount = data?.reviewCount || 0;

  return (
    <div id="reviews" className={className}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-primary">{eyebrow}</p>
          <h2 className="mt-1 text-xl font-bold text-heading">{title}</h2>
        </div>

        {reviewCount > 0 && (
          <div className="flex items-center gap-3">
            <span className="text-3xl font-bold tabular-nums text-heading">{Number(data.averageRating).toFixed(1)}</span>
            <span>
              <StarRating value={data.averageRating} />
              <span className="mt-0.5 block text-xs text-secondary">
                Based on {reviewCount} {reviewCount === 1 ? "review" : "reviews"}
              </span>
            </span>
          </div>
        )}
      </div>

      {loading && (
        <p role="status" className="mt-4 text-sm text-secondary">Loading reviews...</p>
      )}

      {error && (
        <div role="alert" className="mt-4 flex flex-col items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 sm:flex-row sm:items-center sm:justify-between">
          <span>{error}</span>
          <button type="button" onClick={() => setAttempt((current) => current + 1)} className="btn-secondary">
            Try again
          </button>
        </div>
      )}

      {data && reviewCount === 0 && (
        <p className="mt-4 rounded-xl bg-page p-4 text-sm leading-6 text-secondary">
          {emptyText}
        </p>
      )}

      {data && data.reviews.length > 0 && (
        <>
          <ul className="mt-4 divide-y divide-line rounded-xl border border-line">
            {data.reviews.map((review) => (
              <li key={review.id} className="p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span dir="auto" className="text-sm font-semibold text-heading">{review.reviewerName}</span>
                    <StarRating value={review.rating} size="sm" />
                  </div>
                  <span className="text-xs text-secondary">{formatCreatedAt(review.createdAt)}</span>
                </div>
                {review.comment && (
                  <p dir="auto" className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-secondary">
                    {review.comment}
                  </p>
                )}
              </li>
            ))}
          </ul>
          {reviewCount > data.reviews.length && (
            <p className="mt-2 text-xs text-secondary">
              Showing the {data.reviews.length} most recent reviews.
            </p>
          )}
        </>
      )}
    </div>
  );
}
