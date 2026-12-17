import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";

import TechnicianCard from "../components/TechnicianCard";
import { EGYPT_GOVERNORATES } from "../constants/egyptGovernorates";
import { SERVICE_CATEGORIES } from "../constants/serviceCategories";
import api from "../services/api";

const CATEGORY_FILTERS = [{ value: "", name: "All services" }, ...SERVICE_CATEGORIES];

export default function TechniciansPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedSpecialty = searchParams.get("specialty")?.toLowerCase();
  const specialty = SERVICE_CATEGORIES.find((item) => item.value.toLowerCase() === requestedSpecialty)?.value || "";
  const area = EGYPT_GOVERNORATES.find((item) => item.value === searchParams.get("area"))?.value || "";
  const query = (searchParams.get("q") || "").slice(0, 80);
  const sort = searchParams.get("sort") === "price" ? "price" : "experience";
  const [inputReset, setInputReset] = useState(0);
  const searchFormRef = useRef(null);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState({ key: "", technicians: [], error: "" });
  const [favoriteError, setFavoriteError] = useState("");

  const requestKey = `${specialty}|${area}|${query}|${sort}|${attempt}`;
  const loading = result.key !== requestKey;
  const { technicians, error } = result;

  useEffect(() => {
    const controller = new AbortController();
    api.get("/technicians", {
      params: { specialty: specialty || undefined, area: area || undefined, q: query || undefined, sort },
      signal: controller.signal,
    }).then((response) => {
      if (!controller.signal.aborted) setResult({ key: requestKey, technicians: response.data.technicians || [], error: "" });
    }).catch((requestError) => {
      if (!controller.signal.aborted) setResult({
        key: requestKey,
        technicians: [],
        error: requestError.response?.data?.message || "Could not load technicians. Please try again.",
      });
    });
    return () => controller.abort();
  }, [specialty, area, query, sort, requestKey]);

  const updateFilters = (changes) => {
    const currentInput = searchFormRef.current
      ? new FormData(searchFormRef.current).get("q")
      : query;
    const next = { specialty, area, q: String(currentInput || "").trim().slice(0, 80), sort, ...changes };
    setSearchParams(Object.fromEntries(Object.entries(next).filter(([, value]) => value)));
  };

  const hasFilters = Boolean(specialty || area || query || sort !== "experience");
  const clearFilters = () => {
    setInputReset((current) => current + 1);
    setSearchParams({});
  };
  const submitSearch = (event) => {
    event.preventDefault();
    const submittedQuery = new FormData(event.currentTarget).get("q");
    updateFilters({ q: String(submittedQuery || "").trim().slice(0, 80) });
  };

  return (
    <section className="py-2 sm:py-4">
      <div className="mb-7 border-b border-line pb-6">
        <p className="text-sm font-semibold text-primary">Browse local professionals</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-heading sm:text-4xl">Find the right technician</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-secondary">Compare available technicians, their service offers, and starting prices before you book.</p>
        <form ref={searchFormRef} onSubmit={submitSearch} className="mt-5 flex max-w-3xl gap-2">
          <label className="sr-only" htmlFor="technician-query">Search by technician or service</label>
          <div className="flex min-w-0 flex-1 items-center gap-3 rounded-xl border border-line bg-white px-4 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20">
            <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0 text-secondary" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4.5 4.5"/></svg>
            <input key={`${query}:${inputReset}`} id="technician-query" name="q" defaultValue={query} className="min-w-0 flex-1 border-0 py-3 text-sm text-heading outline-none placeholder:text-slate-400 focus:ring-0" placeholder="Name, service, or keyword" />
          </div>
          <button className="btn-primary shrink-0" type="submit">Search</button>
        </form>
      </div>

      <div className="grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)]">
        <aside className="h-fit rounded-xl border border-line bg-white p-5 lg:sticky lg:top-24">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-bold text-heading">Filters</h2>
            {hasFilters && <button type="button" onClick={clearFilters} className="text-xs font-semibold text-primary hover:underline">Reset</button>}
          </div>

          <fieldset>
            <legend className="mb-2 text-sm font-semibold text-heading">Service category</legend>
            <div className="space-y-1">
              {CATEGORY_FILTERS.map((category) => {
                const active = specialty === category.value;
                return <button key={category.value || "all"} type="button" aria-pressed={active} onClick={() => updateFilters({ specialty: category.value })} className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition ${active ? "bg-primary-soft font-semibold text-primary" : "text-secondary hover:bg-page hover:text-heading"}`}><span>{category.name}</span>{active && <span aria-hidden="true">✓</span>}</button>;
              })}
            </div>
          </fieldset>

          <div className="mt-5 border-t border-line pt-5">
            <label className="label" htmlFor="area">Governorate</label>
            <select id="area" value={area} onChange={(event) => updateFilters({ area: event.target.value })} className="input">
              <option value="">All governorates</option>
              {EGYPT_GOVERNORATES.map((governorate) => <option key={governorate.value} value={governorate.value}>{governorate.label}</option>)}
            </select>
          </div>

          <div className="mt-5 border-t border-line pt-5">
            <label className="label" htmlFor="sort">Sort by</label>
            <select id="sort" value={sort} onChange={(event) => updateFilters({ sort: event.target.value })} className="input">
              <option value="experience">Most experienced</option>
              <option value="price">Lowest starting price</option>
            </select>
          </div>
        </aside>

        <div className="min-w-0">
          <div className="mb-4 flex min-h-11 flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
            <p role="status" className="text-sm text-secondary">{loading ? "Searching..." : !error && <><strong className="text-heading">{technicians.length}</strong> available {technicians.length === 1 ? "technician" : "technicians"}</>}</p>
            <span className="text-xs text-secondary">Only currently available technicians</span>
          </div>

          {!loading && error && <div role="alert" className="flex flex-col items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 sm:flex-row sm:items-center sm:justify-between"><span>{error}</span><button type="button" onClick={() => setAttempt((current) => current + 1)} className="btn-secondary">Try again</button></div>}

          {!loading && !error && technicians.length === 0 && <div className="card px-6 py-14 text-center"><h2 className="text-lg font-bold text-heading">No technicians match these filters</h2><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-secondary">Try another service, keyword, or governorate.</p>{hasFilters && <button type="button" onClick={clearFilters} className="btn-primary mt-5">Clear filters</button>}</div>}

          {favoriteError && <div role="alert" className="mb-4 flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"><span>{favoriteError}</span><button type="button" onClick={() => setFavoriteError("")} className="shrink-0 font-semibold hover:underline">Dismiss</button></div>}

          {!loading && technicians.length > 0 && <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">{technicians.map((technician) => <TechnicianCard key={technician.id} technician={technician} onFavoriteError={setFavoriteError} />)}</div>}
        </div>
      </div>
    </section>
  );
}
