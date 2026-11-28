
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
