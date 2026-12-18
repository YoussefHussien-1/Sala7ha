import api from "./api";

// Review a technician for one of the signed-in customer's completed requests.
export const createReview = async ({ serviceRequestId, rating, comment = "" }) => {
  const response = await api.post("/reviews", { serviceRequestId, rating, comment });
  return response.data.review;
};

// The signed-in customer's own reviews.
export const getMyReviews = async ({ signal } = {}) => {
  const response = await api.get("/reviews/mine", { signal });
  return response.data.reviews || [];
};

const toRatingResult = (data) => ({
  averageRating: data.averageRating ?? null,
  reviewCount: data.reviewCount || 0,
  reviews: data.reviews || [],
});

// A technician's rating summary and most recent reviews.
export const getTechnicianReviews = async (technicianId, { signal } = {}) => {
  const response = await api.get(`/reviews/technician/${encodeURIComponent(technicianId)}`, { signal });
  return toRatingResult(response.data);
};

// The signed-in technician's rating summary and all reviews they received.
// Each review includes its serviceRequestId.
export const getReceivedReviews = async ({ signal } = {}) => {
  const response = await api.get("/reviews/received", { signal });
  return toRatingResult(response.data);
};
