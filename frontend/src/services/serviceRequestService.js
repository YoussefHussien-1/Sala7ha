import api from "./api";

// Get technician details
export const getTechnicianDetails = async (id) => {
  const response = await api.get(`/technicians/${id}`);
  return response.data.technician;
};

// Create a booking request
export const createServiceRequest = async (bookingData) => {
  const response = await api.post("/requests", bookingData);
  return response.data;
};

// Update the status of a request assigned to the signed-in technician.
export const updateServiceRequestStatus = async (requestId, status) => {
  const response = await api.patch(`/requests/${requestId}/status`, { status });
  return response.data;
};

// Cancel a request owned by the signed-in customer before work begins.
export const cancelServiceRequest = async (requestId, reason = "") => {
  const response = await api.patch(`/requests/${requestId}/cancel`, { reason });
  return response.data;
};
