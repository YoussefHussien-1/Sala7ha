import api from "./api";

export const getCustomerStatistics = async () => {
  const response = await api.get("/dashboard/customer");
  return response.data.statistics;
};

export const getTechnicianStatistics = async () => {
  const response = await api.get("/dashboard/technician");
  return response.data.statistics;
};
