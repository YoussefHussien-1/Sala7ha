import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import RequestStatusBadge from "../components/RequestStatusBadge";
import StarRating from "../components/StarRating";
import { useAuth } from "../context/useAuth";
import api from "../services/api";
import useDashboardStatistics from "../hooks/useDashboardStatistics";
import { getReceivedReviews } from "../services/reviewService";
import { updateServiceRequestStatus } from "../services/serviceRequestService";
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

function InfoItem({ label, value }) {
  if (!value) return null;

  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
        {label}
      </p>
      <p className="mt-1 break-words text-sm font-medium text-heading">
        {value}
      </p>
    </div>
  );
}

export default function TechnicianRequestsPage() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [requests, setRequests] = useState([]);
  const [activeFilter, setActiveFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updatingId, setUpdatingId] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  // Rating summary and reviews received; null if they could not be loaded.
  const [received, setReceived] = useState(null);

  const loadRequests = useCallback(async (showRefresh = false) => {
    if (showRefresh) setRefreshing(true);
    else setLoading(true);
    setError("");

    try {
      const [response, receivedReviews] = await Promise.all([
        api.get("/requests/technician"),
        getReceivedReviews().catch(() => null),
      ]);
      setRequests(response.data.requests || []);
      setReceived(receivedReviews);
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          "Could not load your incoming requests. Please try again."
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

    if (user.role !== "TECHNICIAN") {
      navigate("/requests", { replace: true });
      return;
    }

    let isActive = true;

    Promise.all([
      api.get("/requests/technician"),
      getReceivedReviews().catch(() => null),
    ])
      .then(([response, receivedReviews]) => {
        if (isActive) {
          setRequests(response.data.requests || []);
          setReceived(receivedReviews);
        }
      })
      .catch((requestError) => {
        if (isActive) {
          setError(
            requestError.response?.data?.message ||
              "Could not load your incoming requests. Please try again."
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
      "TECHNICIAN",
      requests,
      !authLoading && user?.role === "TECHNICIAN"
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
    () => new Map((received?.reviews || []).map((review) => [String(review.serviceRequestId), review])),
    [received]
  );

  const handleStatusUpdate = async (requestId, status) => {
    if (updatingId) return;

    setUpdatingId(requestId);
    setError("");
    setSuccess("");

    try {
      const response = await updateServiceRequestStatus(requestId, status);

      setRequests((currentRequests) =>
        currentRequests.map((request) =>
          request._id === requestId ? response.request : request
        )
      );

      const successMessages = {
        ACCEPTED: "Request accepted successfully.",
        REJECTED: "Request rejected successfully.",
        IN_PROGRESS: "You started this job.",
        COMPLETED: "Request marked as completed.",
      };
      setSuccess(successMessages[status] || "Request updated successfully.");
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          "Could not update this request. Please try again."
      );
    } finally {
      setUpdatingId("");
    }
  };

  if (authLoading || loading) {
    return (
      <div className="flex min-h-[55vh] items-center justify-center">
        <p className="text-sm font-medium text-secondary">
          Loading incoming requests...
        </p>
      </div>
    );
  }

  if (!user || user.role !== "TECHNICIAN") return null;

  return (
    <section className="mx-auto max-w-7xl py-6 sm:py-10">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-primary">
            Technician dashboard
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-heading sm:text-4xl">
            Incoming Requests
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-secondary">
            Review assigned requests, accept suitable jobs, and update their progress through completion. Customer cancellations are shown here as well.
          </p>
          {received?.reviewCount > 0 && (
            <p className="mt-3 flex flex-wrap items-center gap-2 text-sm text-secondary">
              <StarRating value={received.averageRating} size="sm" />
              <span className="font-semibold text-heading">{Number(received.averageRating).toFixed(1)}</span>
              <span>
                average from {received.reviewCount} {received.reviewCount === 1 ? "review" : "reviews"}
              </span>
            </p>
          )}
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
              ? "No incoming requests yet"
              : `No ${activeFilter.toLowerCase().replace("_", " ")} requests`}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-secondary">
            {activeFilter === "ALL"
              ? "New service requests assigned to your technician profile will appear here."
              : "There are no requests in this status right now."}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {visibleRequests.map((request) => {
            const customer = request.customerId || {};
            const isPending = request.status === "PENDING";
            const isAccepted = request.status === "ACCEPTED";
            const isInProgress = request.status === "IN_PROGRESS";
            const isUpdating = updatingId === request._id;
            const review = reviewsByRequestId.get(String(request._id));

            return (
              <article key={request._id} className="card overflow-hidden">
                <div className="flex flex-col gap-4 border-b border-line p-5 sm:flex-row sm:items-start sm:justify-between sm:p-6">
                  <div className="min-w-0">
                    <div className="mb-2 flex flex-wrap items-center gap-3">
                      <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                        Request #{String(request._id).slice(-6).toUpperCase()}
                      </span>
                      <RequestStatusBadge status={request.status} />
                    </div>
                    <h2 className="text-lg font-bold text-heading">
                      {customer.name || "Customer"}
                    </h2>
                    <p className="mt-1 text-sm text-secondary">
                      Submitted {formatCreatedAt(request.createdAt) || "recently"}
                    </p>
                  </div>

                  {isPending ? (
                    <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
                      <button
                        type="button"
                        onClick={() => handleStatusUpdate(request._id, "ACCEPTED")}
                        disabled={Boolean(updatingId)}
                        className="btn-primary disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {isUpdating ? "Saving..." : "Accept request"}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStatusUpdate(request._id, "REJECTED")}
                        disabled={Boolean(updatingId)}
                        className="btn-secondary disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {isUpdating ? "Saving..." : "Reject"}
                      </button>
                    </div>
                  ) : isAccepted ? (
                    <button
                      type="button"
                      onClick={() => handleStatusUpdate(request._id, "IN_PROGRESS")}
                      disabled={Boolean(updatingId)}
                      className="btn-primary shrink-0 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {isUpdating ? "Saving..." : "Start job"}
                    </button>
                  ) : isInProgress ? (
                    <button
                      type="button"
                      onClick={() => handleStatusUpdate(request._id, "COMPLETED")}
                      disabled={Boolean(updatingId)}
                      className="btn-primary shrink-0 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {isUpdating ? "Saving..." : "Mark completed"}
                    </button>
                  ) : null}
                </div>

                <div className="grid gap-5 p-5 sm:grid-cols-2 sm:p-6 lg:grid-cols-3">
                  <InfoItem label="Customer phone" value={customer.phone} />
                  <InfoItem label="Governorate" value={customer.area} />
                  <InfoItem label="Scheduled for" value={formatScheduledAt(request.scheduledAt)} />
                  <div className="sm:col-span-2 lg:col-span-3">
                    <InfoItem label="Service address" value={request.address} />
                  </div>
                  <div className="sm:col-span-2 lg:col-span-3">
                    <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                      Problem description
                    </p>
                    <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-heading">
                      {request.description}
                    </p>
                  </div>
                  {request.startedAt && (
                    <InfoItem label="Work started" value={formatDateTime(request.startedAt)} />
                  )}
                  {request.completedAt && (
                    <InfoItem label="Completed at" value={formatDateTime(request.completedAt)} />
                  )}
                  {request.cancelledAt && (
                    <InfoItem label="Cancelled at" value={formatDateTime(request.cancelledAt)} />
                  )}
                  {request.cancellationReason && (
                    <div className="sm:col-span-2 lg:col-span-3">
                      <InfoItem label="Customer cancellation reason" value={request.cancellationReason} />
                    </div>
                  )}
                  {request.status === "COMPLETED" && received && (
                    <div className="sm:col-span-2 lg:col-span-3">
                      <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                        Customer review
                      </p>
                      {review ? (
                        <div className="mt-2 rounded-xl border border-line bg-page p-4">
                          <div className="flex flex-wrap items-center gap-2">
                            <StarRating value={review.rating} />
                            <span className="text-sm font-semibold text-heading">{review.rating}/5</span>
                            <span className="text-xs text-secondary">· {formatCreatedAt(review.createdAt)}</span>
                          </div>
                          {review.comment && (
                            <p dir="auto" className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-heading">
                              {review.comment}
                            </p>
                          )}
                        </div>
                      ) : (
                        <p className="mt-1 text-sm text-secondary">
                          The customer has not reviewed this job yet.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
