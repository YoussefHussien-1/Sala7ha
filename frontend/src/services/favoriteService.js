import api from "./api";

// List the signed-in customer's saved technicians, newest first.
export const getFavorites = async ({ signal } = {}) => {
  const response = await api.get("/favorites", { signal });
  return response.data.favorites || [];
};

// Save a technician (by TechnicianProfile ID) to the customer's favorites.
export const addFavorite = async (technicianId) => {
  const response = await api.post("/favorites", { technicianId });
  return response.data.favorite;
};

// Remove a technician from the customer's favorites.
export const removeFavorite = async (technicianId) => {
  const response = await api.delete(`/favorites/${encodeURIComponent(technicianId)}`);
  return response.data;
};
