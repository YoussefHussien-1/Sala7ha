import { useState } from "react";

import { createReview } from "../services/reviewService";

const RATING_LABELS = {
  1: "Poor",
  2: "Fair",
  3: "Good",
  4: "Very good",
  5: "Excellent",
};
const MAX_COMMENT_LENGTH = 500;

// Star rating and optional comment for one completed service request.
// onConflict(message) is called when the backend refuses with 409,
// for example when the request was already reviewed in another tab.
export default function ReviewForm({ serviceRequestId, technicianName, onSubmitted, onConflict, onCancel }) {
  const [rating, setRating] = useState(0);
  const [hovered, setHovered] = useState(0);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const shownRating = hovered || rating;

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;

    if (!rating) {
      setError("Please choose a rating from 1 to 5 stars.");
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      const review = await createReview({ serviceRequestId, rating, comment: comment.trim() });
      onSubmitted(review);
    } catch (submitError) {
      const message = submitError.response?.data?.message || "Could not submit your review. Please try again.";
      setSubmitting(false);

      if (submitError.response?.status === 409 && onConflict) {
        onConflict(message);
        return;
      }

      setError(message);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <fieldset>
        <legend className="text-sm font-semibold text-heading">
          Rate {technicianName || "your technician"}
        </legend>

        <div className="mt-2 flex flex-wrap items-center gap-1" onMouseLeave={() => setHovered(0)}>
          {[1, 2, 3, 4, 5].map((value) => (
            <label key={value} className="cursor-pointer" onMouseEnter={() => setHovered(value)}>
              <input
                type="radio"
                name={`rating-${serviceRequestId}`}
                value={value}
                checked={rating === value}
                onChange={() => {
                  setRating(value);
                  setError("");
                }}
                disabled={submitting}
                className="peer sr-only"
              />
              <span className="sr-only">
                {value} {value === 1 ? "star" : "stars"}, {RATING_LABELS[value]}
              </span>
              <svg
                viewBox="0 0 20 20"
                fill="currentColor"
                aria-hidden="true"
                className={`h-8 w-8 rounded-md transition peer-focus-visible:ring-2 peer-focus-visible:ring-primary/40 ${value <= shownRating ? "text-amber-400" : "text-slate-200"}`}
              >
                <path d="M10 1.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L10 14.9l-5.2 2.7 1-5.8L1.6 7.7l5.8-.8L10 1.6Z" />
              </svg>
            </label>
          ))}
          <span className="ml-2 text-sm font-medium text-heading" aria-hidden="true">
            {shownRating ? RATING_LABELS[shownRating] : "Select a rating"}
          </span>
        </div>
      </fieldset>

      <div>
        <label htmlFor={`review-comment-${serviceRequestId}`} className="block text-sm font-semibold text-heading">
          Comment <span className="font-normal text-secondary">(optional)</span>
        </label>
        <textarea
          id={`review-comment-${serviceRequestId}`}
          value={comment}
          onChange={(event) => setComment(event.target.value)}
          maxLength={MAX_COMMENT_LENGTH}
          rows={3}
          disabled={submitting}
          placeholder="What went well? What could be better?"
          className="mt-2 w-full resize-y rounded-xl border border-line bg-white p-3 text-sm text-heading outline-none transition focus:border-primary"
        />
        <p className="mt-1 text-right text-xs text-secondary">
          {comment.length}/{MAX_COMMENT_LENGTH}
        </p>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={submitting} className="btn-primary disabled:cursor-not-allowed disabled:opacity-60">
          {submitting ? "Submitting..." : "Submit review"}
        </button>
        <button type="button" onClick={onCancel} disabled={submitting} className="btn-secondary disabled:cursor-not-allowed disabled:opacity-60">
          Cancel
        </button>
      </div>
    </form>
  );
}
