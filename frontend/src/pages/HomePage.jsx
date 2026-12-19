import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import CategoryIcon from "../components/CategoryIcon";
import { SERVICE_CATEGORIES } from "../constants/serviceCategories";
import { useAuth } from "../context/useAuth";

function CategoryCard({ category, to, isAll = false }) {
  return (
    <Link
      to={to}
      className="group flex min-h-36 flex-col items-center justify-center rounded-2xl border border-[#F5E8DC] bg-white px-5 py-6 text-center shadow-[0_5px_12px_rgba(23,32,51,0.08)] transition duration-200 hover:-translate-y-1 hover:border-primary/30 hover:shadow-[0_12px_24px_rgba(23,32,51,0.11)] focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
    >
      <span className="mb-3 grid h-12 w-12 place-items-center rounded-full bg-[#FFF0DB] text-primary transition group-hover:bg-primary group-hover:text-white">
        <CategoryIcon category={isAll ? "All" : category.value} className="h-6 w-6" />
      </span>
      <span className="font-bold text-heading">{isAll ? "All Services" : category.name}</span>
      {!isAll && <span className="mt-1 text-sm text-secondary" lang="ar" dir="rtl">{category.arabicName}</span>}
    </Link>
  );
}

function TechnicianHome({ name }) {
  return (
    <section className="mx-auto max-w-3xl rounded-3xl border border-line bg-white px-6 py-12 text-center shadow-sm sm:px-10 sm:py-16">
      <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-primary-soft text-primary">
        <CategoryIcon category="General" className="h-7 w-7" />
      </span>
      <p className="mt-6 text-sm font-semibold uppercase tracking-[0.18em] text-primary">Technician workspace</p>
      <h1 className="mt-3 break-words text-3xl font-extrabold tracking-tight text-heading sm:text-4xl">Welcome, {name}</h1>
      <p className="mx-auto mt-3 max-w-xl leading-7 text-secondary">
        Review your incoming requests and keep your availability up to date so customers can find you.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Link to="/technician/requests" className="btn-primary">View incoming requests</Link>
        <Link to="/technician/profile" className="btn-secondary">Manage my profile</Link>
      </div>
    </section>
  );
}

export default function HomePage() {
  const { user, loading } = useAuth();
  const [service, setService] = useState("");
  const navigate = useNavigate();

  if (loading) {
    return <div className="flex min-h-[55vh] items-center justify-center"><p className="text-sm font-medium text-secondary">Loading...</p></div>;
  }

  if (user?.role === "TECHNICIAN") return <TechnicianHome name={user.name} />;

  const search = (event) => {
    event.preventDefault();
    const query = service.trim().toLowerCase();
    const match = SERVICE_CATEGORIES.find((category) =>
      category.name.toLowerCase().includes(query) ||
      category.value.toLowerCase().includes(query) ||
      category.arabicName.includes(service.trim())
    );
    navigate(match ? `/technicians?specialty=${encodeURIComponent(match.value)}` : "/technicians");
  };

  return (
    <div className="-mx-4 -mt-8 pb-12 sm:-mx-6 lg:-mx-8">
      <section className="px-4 pb-12 pt-14 text-center sm:px-6 sm:pb-14 sm:pt-20">
        <p className="mb-4 text-sm font-bold uppercase tracking-[0.2em] text-primary">Sala7ha · Home services</p>
        <h1 className="mx-auto max-w-4xl text-4xl font-extrabold leading-tight tracking-tight text-heading sm:text-5xl lg:text-6xl">
          Find Your Perfect <span className="text-primary">Home</span> Service
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-base leading-7 text-secondary sm:text-lg">
          Connecting you with trusted professionals for all your home needs
        </p>

        <form onSubmit={search} className="mx-auto mt-8 flex max-w-xl items-center rounded-full border border-[#F1E5D8] bg-white p-1.5 pl-5 shadow-[0_8px_24px_rgba(23,32,51,0.10)] focus-within:ring-2 focus-within:ring-primary/20">
          <label htmlFor="service-search" className="sr-only">Search for a service</label>
          <input
            id="service-search"
            list="service-options"
            value={service}
            onChange={(event) => setService(event.target.value)}
            placeholder="Search for a service..."
            className="min-w-0 flex-1 border-0 bg-transparent py-3 text-sm text-heading outline-none placeholder:text-slate-400 focus:ring-0"
          />
          <datalist id="service-options">
            {SERVICE_CATEGORIES.flatMap((category) => [
              <option key={category.value} value={category.name} />,
              <option key={`${category.value}-ar`} value={category.arabicName} />,
            ])}
          </datalist>
          <button type="submit" aria-label="Find technicians" className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-primary text-white transition hover:bg-primary-hover focus:outline-none focus:ring-2 focus:ring-primary/40">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 4.5 4.5" /></svg>
          </button>
        </form>
      </section>

      <section aria-labelledby="categories-heading" className="mx-auto max-w-5xl px-4 sm:px-6">
        <div className="mb-5 text-center">
          <h2 id="categories-heading" className="text-xl font-bold text-heading">Explore our services</h2>
          <p className="mt-1 text-sm text-secondary">Choose a service to find available professionals</p>
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          {SERVICE_CATEGORIES.map((category) => (
            <CategoryCard key={category.value} category={category} to={`/technicians?specialty=${encodeURIComponent(category.value)}`} />
          ))}
          <CategoryCard isAll to="/technicians" />
        </div>
      </section>
    </div>
  );
}
