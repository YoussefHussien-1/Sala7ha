import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import RequestStatusBadge from "../components/RequestStatusBadge";
import RequestStatusTracker from "../components/RequestStatusTracker";
import ReviewForm from "../components/ReviewForm";
import StarRating from "../components/StarRating";
import { useAuth } from "../context/useAuth";
import api from "../services/api";
import useDashboardStatistics from "../hooks/useDashboardStatistics";
import { getMyReviews } from "../services/reviewService";
import { cancelServiceRequest } from "../services/serviceRequestService";
import {
  formatCreatedAt,
  formatDateTime,
  formatScheduledAt,
} from "../utils/requestFormatters";

const FILTERS = [
  { value: "ALL", label: "All requests" },
  { value: "PENDING", label: "Pending" },
  { value: "ACCEPTED", label: "Accepted" },
  { value: "IN_PROGRESS", label: "In progress" },
  { value: "COMPLETED", label: "Completed" },
  { value: "REJECTED", label: "Rejected" },
  { value: "CANCELLED", label: "Cancelled" },
];

export default function MyRequestsPage() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [requests, setRequests] = useState([]);
  const [activeFilter, setActiveFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [cancelDialogId, setCancelDialogId] = useState("");
  const [cancellationReason, setCancellationReason] = useState("");
  const [cancellingId, setCancellingId] = useState("");
  // null means the reviews could not be loaded; requests still show.
  const [myReviews, setMyReviews] = useState([]);
  const [reviewFormId, setReviewFormId] = useState("");

  const loadRequests = useCallback(async (showRefresh = false) => {
    if (showRefresh) setRefreshing(true);
    else setLoading(true);
    setError("");
    setSuccess("");

    try {
      const [response, reviews] = await Promise.all([
        api.get("/requests/customer"),
        getMyReviews().catch(() => null),
      ]);
      setRequests(response.data.requests || []);
      setMyReviews(reviews);
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          "Could not load your requests. Please try again."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      navigate("/login", { replace: true });
      return;
    }

    if (user.role !== "CUSTOMER") {
      navigate("/technician/requests", { replace: true });
      return;
    }

    let isActive = true;

    Promise.all([
      api.get("/requests/customer"),
      getMyReviews().catch(() => null),
    ])
      .then(([response, reviews]) => {
        if (isActive) {
          setRequests(response.data.requests || []);
          setMyReviews(reviews);
        }
      })
      .catch((requestError) => {
        if (isActive) {
          setError(
            requestError.response?.data?.message ||
              "Could not load your requests. Please try again."
          );
        }
      })
      .finally(() => {
        if (isActive) {
          setLoading(false);
        }
      });

    return () => {
      isActive = false;
    };
  }, [user, authLoading, navigate]);

  const counts = useMemo(() => {
    return requests.reduce(
      (result, request) => {
        result.ALL += 1;
        if (result[request.status] !== undefined) {
          result[request.status] += 1;
        }
        return result;
      },
      {
        ALL: 0,
        PENDING: 0,
        ACCEPTED: 0,
        IN_PROGRESS: 0,
        COMPLETED: 0,
        REJECTED: 0,
        CANCELLED: 0,
      }
    );
  }, [requests]);

  const { statistics, loading: statsLoading, error: statsError } =
    useDashboardStatistics(
      "CUSTOMER",
      requests,
      !authLoading && user?.role === "CUSTOMER"
    );

  const dashboardCounts = {
    ALL: statistics?.total,
    PENDING: statistics?.pending,
    ACCEPTED: statistics?.accepted,
    IN_PROGRESS: statistics?.inProgress,
    COMPLETED: statistics?.completed,
    REJECTED: statistics?.rejected,
    CANCELLED: statistics?.cancelled,
  };

  const visibleRequests = useMemo(() => {
    if (activeFilter === "ALL") return requests;
    return requests.filter((request) => request.status === activeFilter);
  }, [requests, activeFilter]);

  const reviewsByRequestId = useMemo(
    () => new Map((myReviews || []).map((review) => [String(review.serviceRequestId), review])),
    [myReviews]
  );

  const openReviewForm = (requestId) => {
    setError("");
    setSuccess("");
    setReviewFormId(requestId);
  };

  const handleReviewSubmitted = (review) => {
    setMyReviews((currentReviews) => [review, ...(currentReviews || [])]);
    setReviewFormId("");
    setSuccess("Thank you! Your review has been submitted.");
  };

  // The backend refused the review (e.g. already reviewed in another tab):
  // reload so the page shows the saved review, then explain why.
  const handleReviewConflict = async (message) => {
    setReviewFormId("");
    await loadRequests(true);
    setError(message);
  };

  const openCancellationForm = (requestId) => {
    setError("");
    setSuccess("");
    setCancellationReason("");
    setCancelDialogId(requestId);
  };

  const handleCancelRequest = async (requestId) => {
    if (cancellingId) return;

    setCancellingId(requestId);
    setError("");
    setSuccess("");

    try {
      const response = await cancelServiceRequest(
        requestId,
        cancellationReason
      );

      setRequests((currentRequests) =>
        currentRequests.map((request) =>
          request._id === requestId ? response.request : request
        )
      );
      setCancelDialogId("");
      setCancellationReason("");
      setSuccess("Your service request has been cancelled.");
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          "Could not cancel this request. Please try again."
      );
    } finally {
      setCancellingId("");
    }
  };

  if (authLoading || loading) {
    return (
      <div className="flex min-h-[55vh] items-center justify-center">
        <p className="text-sm font-medium text-secondary">
          Loading your requests...
        </p>
      </div>
    );
  }

  if (!user || user.role !== "CUSTOMER") return null;

  return (
    <section className="mx-auto max-w-7xl py-6 sm:py-10">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-primary">
            Customer dashboard
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-heading sm:text-4xl">
            My Requests
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-secondary">
            Track each request from the technician&apos;s response through the completion of your service. You can cancel before work begins and rate the technician once the service is completed.
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadRequests(true)}
          disabled={refreshing}
          className="btn-secondary self-start disabled:cursor-not-allowed disabled:opacity-60 sm:self-auto"
        >
          {refreshing ? "Refreshing..." : "Refresh requests"}
        </button>
      </div>

      <div className="mb-7 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-7">
        {FILTERS.map((filter) => (
          <div key={filter.value} className="card p-4">
            <p className="text-sm text-secondary">{filter.label}</p>
            <p className="mt-2 text-2xl font-bold tabular-nums text-heading">
              {statsLoading ? "..." : dashboardCounts[filter.value] ?? "—"}
            </p>
          </div>
        ))}
      </div>

      {statsError && (
        <div role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {statsError}
        </div>
      )}

      {error && (
        <div role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div role="status" className="mb-5 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
          {success}
        </div>
      )}

      <div className="mb-5 flex flex-wrap gap-2">
        {FILTERS.map((filter) => (
          <button
            key={filter.value}
            type="button"
            onClick={() => setActiveFilter(filter.value)}
            aria-pressed={activeFilter === filter.value}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
              activeFilter === filter.value
                ? "bg-primary text-white"
                : "border border-line bg-white text-secondary hover:bg-page"
            }`}
          >
            {filter.label}
            <span className="ml-2 opacity-75">{counts[filter.value]}</span>
          </button>
        ))}
      </div>

      {visibleRequests.length === 0 ? (
        <div className="card px-6 py-14 text-center">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-primary-soft text-primary">
            <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
              <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v13a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 18.5v-13Z" />
              <path d="M8 8h8M8 12h8M8 16h4" />
            </svg>
          </div>
          <h2 className="mt-5 text-lg font-bold text-heading">
            {activeFilter === "ALL"
              ? "You haven't sent any requests yet"
              : `No ${activeFilter.toLowerCase().replace("_", " ")} requests`}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-secondary">
            {activeFilter === "ALL"
              ? "When you book a technician, your request and its status will appear here."
              : "There are no requests in this status right now."}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {visibleRequests.map((request) => {
            const technicianProfile = request.technicianId || {};
            const technician = technicianProfile.userId || {};
            const canCancel = ["PENDING", "ACCEPTED"].includes(request.status);
            const isCancellationOpen = cancelDialogId === request._id;
            const isCancelling = cancellingId === request._id;
            const review = reviewsByRequestId.get(String(request._id));

            return (
              <article key={request._id} className="card overflow-hidden">
                <div className="flex flex-col gap-3 border-b border-line p-5 sm:flex-row sm:items-start sm:justify-between sm:p-6">
                  <div>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Request #{String(request._id).slice(-6).toUpperCase()}
                    </p>
                    <h2 className="text-lg font-bold text-heading">
                      {technicianProfile.specialty || "Home service"}
                    </h2>
                    <p className="mt-1 text-sm text-secondary">
                      Submitted {formatCreatedAt(request.createdAt) || "recently"}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <RequestStatusBadge status={request.status} />
                    {canCancel && !isCancellationOpen && (
                      <button
                        type="button"
                        onClick={() => openCancellationForm(request._id)}
                        disabled={Boolean(cancellingId)}
                        className="btn-secondary disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        Cancel request
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid gap-6 p-5 sm:grid-cols-2 sm:p-6">
                  <div className="space-y-4">
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                        Technician
                      </p>
                      <p className="mt-1 text-sm font-semibold text-heading">
                        {technician.name || "Technician details will be available soon"}
                      </p>
                      {technician.phone && (
                        <p className="mt-1 text-sm text-secondary">
                          {technician.phone}
                        </p>
                      )}
                      {technician.area && (
                        <p className="mt-1 text-sm text-secondary">
                          {technician.area}
                        </p>
                      )}
                    </div>

                    <div>
                      <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                        Scheduled for
                      </p>
                      <p className="mt-1 text-sm font-semibold text-heading">
                        {formatScheduledAt(request.scheduledAt)}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                        Service address
                      </p>
                      <p className="mt-1 text-sm leading-6 text-heading">
                        {request.address}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                        Problem description
                      </p>
                      <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-heading">
                        {request.description}
                      </p>
                    </div>
                    <RequestStatusTracker status={request.status} />
                    {request.startedAt && (
                      <p className="text-xs text-secondary">
                        Work started: {formatDateTime(request.startedAt)}
                      </p>
                    )}
                    {request.completedAt && (
                      <p className="text-xs text-secondary">
                        Completed: {formatDateTime(request.completedAt)}
                      </p>
                    )}
                    {request.cancelledAt && (
                      <p className="text-xs text-secondary">
                        Cancelled: {formatDateTime(request.cancelledAt)}
                      </p>
                    )}
                    {request.cancellationReason && (
                      <p className="text-sm leading-6 text-secondary">
                        <span className="font-semibold text-heading">Cancellation reason: </span>
                        {request.cancellationReason}
                      </p>
                    )}

                    {canCancel && isCancellationOpen && (
                      <div className="rounded-xl border border-line bg-page p-4">
                        <label
                          htmlFor={`cancellation-reason-${request._id}`}
                          className="block text-sm font-semibold text-heading"
                        >
                          Cancellation reason <span className="font-normal text-secondary">(optional)</span>
                        </label>
                        <textarea
                          id={`cancellation-reason-${request._id}`}
                          value={cancellationReason}
                          onChange={(event) => setCancellationReason(event.target.value)}
                          maxLength={500}
                          rows={3}
                          placeholder="Tell the technician why you are cancelling..."
                          className="mt-2 w-full resize-y rounded-xl border border-line bg-white p-3 text-sm text-heading outline-none transition focus:border-primary"
                        />
                        <p className="mt-1 text-right text-xs text-secondary">
                          {cancellationReason.length}/500
                        </p>
                        <div className="mt-3 flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => handleCancelRequest(request._id)}
                            disabled={Boolean(cancellingId)}
                            className="btn-primary disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            {isCancelling ? "Cancelling..." : "Confirm cancellation"}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setCancelDialogId("");
                              setCancellationReason("");
                            }}
                            disabled={Boolean(cancellingId)}
                            className="btn-secondary disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            Keep request
                          </button>
                        </div>
                      </div>
                    )}

                    {request.status === "COMPLETED" && (
                      <div className="rounded-xl border border-line bg-page p-4">
                        {review ? (
                          <>
                            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                              Your review
                            </p>
                            <div className="mt-2 flex items-center gap-2">
                              <StarRating value={review.rating} />
                              <span className="text-sm font-semibold text-heading">{review.rating}/5</span>
                            </div>
                            {review.comment && (
                              <p dir="auto" className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-heading">
                                {review.comment}
                              </p>
                            )}
                            <p className="mt-2 text-xs text-secondary">
                              Reviewed {formatCreatedAt(review.createdAt)}
                            </p>
                          </>
                        ) : myReviews === null ? (
                          <p className="text-sm text-secondary">
                            Your review for this request could not be loaded. Refresh to try again.
                          </p>
                        ) : reviewFormId === request._id ? (
                          <ReviewForm
                            serviceRequestId={request._id}
                            technicianName={technician.name}
                            onSubmitted={handleReviewSubmitted}
                            onConflict={handleReviewConflict}
                            onCancel={() => setReviewFormId("")}
                          />
                        ) : (
                          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                            <div>
                              <p className="text-sm font-semibold text-heading">How was the service?</p>
                              <p className="mt-0.5 text-sm text-secondary">
                                Rate {technician.name || "your technician"} to help other customers.
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => openReviewForm(request._id)}
                              className="btn-primary shrink-0"
                            >
                              Rate technician
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
