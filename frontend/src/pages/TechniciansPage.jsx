import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";

import TechnicianCard from "../components/TechnicianCard";
import { EGYPT_GOVERNORATES } from "../constants/egyptGovernorates";
import { SERVICE_CATEGORIES } from "../constants/serviceCategories";
import api from "../services/api";

const CATEGORY_FILTERS = [
  { value: "", name: "All services" },
  ...SERVICE_CATEGORIES,
];

export default function TechniciansPage() {
  // The filters live in the URL so they survive refresh, back and sharing.
  const [searchParams, setSearchParams] = useSearchParams();

  // Ignore values in the URL that we don't recognise.
  const requestedSpecialty = searchParams.get("specialty")?.toLowerCase();
  const specialty =
    SERVICE_CATEGORIES.find(
      (item) => item.value.toLowerCase() === requestedSpecialty
    )?.value || "";
  const area =
    EGYPT_GOVERNORATES.find((item) => item.value === searchParams.get("area"))
      ?.value || "";

  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState({
    key: "",
    technicians: [],
    error: "",
  });

  // Loading until the stored result belongs to the current filters.
  const requestKey = `${specialty}|${area}|${attempt}`;
  const loading = result.key !== requestKey;
  const { technicians, error } = result;

  useEffect(() => {
    // Aborting stops a slow, outdated search from replacing a newer one.
    const controller = new AbortController();

    api
      .get("/technicians", {
        params: {
          specialty: specialty || undefined,
          area: area || undefined,
        },
        signal: controller.signal,
      })
      .then((response) => {
        if (controller.signal.aborted) return;

        setResult({
          key: requestKey,
          technicians: response.data.technicians || [],
          error: "",
        });
      })
      .catch((requestError) => {
        if (controller.signal.aborted) return;

        setResult({
          key: requestKey,
          technicians: [],
          error:
            requestError.response?.data?.message ||
            "Could not load technicians. Please try again.",
        });
      });

    return () => controller.abort();
  }, [specialty, area, requestKey]);

  const updateFilters = (changes) => {
    const next = { specialty, area, ...changes };

    // Re-picking the current filter shouldn't add a history entry.
    if (next.specialty === specialty && next.area === area) return;

    setSearchParams(
      Object.fromEntries(Object.entries(next).filter(([, value]) => value))
    );
  };

  const hasFilters = Boolean(specialty || area);

  const clearFilters = () => updateFilters({ specialty: "", area: "" });

  return (
    <section className="py-2 sm:py-4">
      <div className="mb-7">
        <h1 className="text-3xl font-bold tracking-tight text-heading sm:text-4xl">
          Find Technicians
        </h1>
        <p className="mt-2 text-sm leading-6 text-secondary">
          Filter by service and governorate. Only technicians who are currently
          available are shown.
        </p>
      </div>

      <div className="card mb-6 space-y-5 p-5">
        <fieldset>
          <legend className="label">Service</legend>
          <div className="flex flex-wrap gap-2">
            {CATEGORY_FILTERS.map((category) => {
              const active = specialty === category.value;

              return (
                <button
                  key={category.value || "all"}
                  type="button"
                  aria-pressed={active}
                  onClick={() => updateFilters({ specialty: category.value })}
                  className={`rounded-full px-4 py-2 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
                    active
                      ? "bg-primary text-white"
                      : "border border-line bg-white text-secondary hover:bg-page"
                  }`}
                >
                  {category.name}
                </button>
              );
            })}
          </div>
        </fieldset>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="w-full sm:max-w-xs">
            <label className="label" htmlFor="area">
              Governorate / المحافظة
            </label>
            <select
              id="area"
              value={area}
              onChange={(event) => updateFilters({ area: event.target.value })}
              className="input"
            >
              <option value="">All governorates / كل المحافظات</option>
              {EGYPT_GOVERNORATES.map((governorate) => (
                <option key={governorate.value} value={governorate.value}>
                  {governorate.label}
                </option>
              ))}
            </select>
          </div>

          {hasFilters && (
            <button type="button" onClick={clearFilters} className="btn-secondary">
              Clear filters
            </button>
          )}
        </div>
      </div>

      <p role="status" className="mb-4 text-sm font-medium text-secondary">
        {loading
          ? "Searching for technicians..."
          : !error &&
            `${technicians.length} available ${
              technicians.length === 1 ? "technician" : "technicians"
            }`}
      </p>

      {!loading && error && (
        <div
          role="alert"
          className="flex flex-col items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 sm:flex-row sm:items-center sm:justify-between"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setAttempt((current) => current + 1)}
            className="btn-secondary"
          >
            Try again
          </button>
        </div>
      )}

      {!loading && !error && technicians.length === 0 && (
        <div className="card px-6 py-14 text-center">
          <h2 className="text-lg font-bold text-heading">
            No available technicians found
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-secondary">
            {hasFilters
              ? "Try another service or governorate."
              : "Please check back later."}
          </p>
          {hasFilters && (
            <button type="button" onClick={clearFilters} className="btn-primary mt-5">
              Show all technicians
            </button>
          )}
        </div>
      )}

      {!loading && technicians.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {technicians.map((technician) => (
            <TechnicianCard key={technician.id} technician={technician} />
          ))}
        </div>
      )}
    </section>
  );
}
