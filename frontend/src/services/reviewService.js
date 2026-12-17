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

// A technician's rating summary and most recent reviews.
export const getTechnicianReviews = async (technicianId, { signal } = {}) => {
  const response = await api.get(`/reviews/technician/${encodeURIComponent(technicianId)}`, { signal });
  return {
    averageRating: response.data.averageRating ?? null,
    reviewCount: response.data.reviewCount || 0,
    reviews: response.data.reviews || [],
  };
};
