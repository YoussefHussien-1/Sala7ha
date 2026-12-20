import { useEffect, useState } from "react";
import {
  getCustomerStatistics,
  getTechnicianStatistics,
} from "../services/dashboardService";

export default function useDashboardStatistics(role, requests, enabled) {
  const [statistics, setStatistics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!enabled) return;

    let active = true;

    const loadStatistics = async () => {
      setLoading(true);
      setError("");

      try {
        const data =
          role === "CUSTOMER"
            ? await getCustomerStatistics()
            : await getTechnicianStatistics();

        if (active) setStatistics(data);
      } catch (err) {
        if (active) {
          setStatistics(null);
          setError(
            err.response?.data?.message ||
            "Failed to load dashboard statistics."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadStatistics();

    return () => {
      active = false;
    };
  }, [role, requests, enabled]);

  return { statistics, loading, error };
}
