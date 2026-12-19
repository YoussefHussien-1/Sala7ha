import api from "./api";

// Get all saved addresses
export const getSavedAddresses = async () => {
  const response = await api.get("/saved-addresses");
  return response.data;
};

// Add a new saved address
export const createSavedAddress = async (addressData) => {
  const response = await api.post("/saved-addresses", addressData);
  return response.data;
};

// Update an existing saved address
export const updateSavedAddress = async (addressId, addressData) => {
  const response = await api.put(
    `/saved-addresses/${addressId}`,
    addressData
  );

  return response.data;
};

// Delete a saved address
export const deleteSavedAddress = async (addressId) => {
  const response = await api.delete(`/saved-addresses/${addressId}`);
  return response.data;
};

// Set an address as default
export const setDefaultSavedAddress = async (addressId) => {
  const response = await api.patch(
    `/saved-addresses/${addressId}/default`
  );

  return response.data;
};
