import { Link } from "react-router-dom";

import CategoryIcon from "../components/CategoryIcon";
import { SERVICE_CATEGORIES } from "../constants/serviceCategories";
import { useAuth } from "../context/useAuth";

function CategoryCard({ to, icon, name, arabicName, description }) {
  return (
    <Link
      to={to}
      className="card group flex items-start gap-4 p-5 transition hover:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
    >
      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary transition group-hover:bg-primary group-hover:text-white">
        <CategoryIcon category={icon} />
      </span>

      <span className="min-w-0">
        <span className="flex flex-wrap items-baseline gap-x-2">
          <span className="font-bold text-heading">{name}</span>
          <span lang="ar" dir="rtl" className="font-sans text-sm text-secondary">
            {arabicName}
          </span>
        </span>
        <span className="mt-1 block text-sm leading-6 text-secondary">
          {description}
        </span>
      </span>
    </Link>
  );
}

// Technicians don't book services, so their home page links to their own tools.
function TechnicianHome({ name }) {
  return (
    <section className="card px-6 py-10 sm:px-10">
      <h1 className="break-words text-3xl font-bold tracking-tight text-heading">
        Welcome, {name}
      </h1>
      <p className="mt-3 max-w-xl text-secondary">
        Review your incoming requests and keep your availability up to date so
        customers can find you.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link to="/technician/requests" className="btn-primary">
          View incoming requests
        </Link>
        <Link to="/technician/profile" className="btn-secondary">
          Manage my profile
        </Link>
      </div>
    </section>
  );
}

export default function HomePage() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-[55vh] items-center justify-center">
        <p className="text-sm font-medium text-secondary">Loading...</p>
      </div>
    );
  }

  if (user?.role === "TECHNICIAN") {
    return <TechnicianHome name={user.name} />;
  }

  return (
    <div className="space-y-10">
      <section className="card px-6 py-10 text-center sm:px-10 sm:py-14">
        <h1 className="text-3xl font-bold tracking-tight text-heading sm:text-4xl">
          Trusted help for your home
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-secondary">
          Choose a service and find technicians who are available now in your
          governorate.
        </p>
        <Link to="/technicians" className="btn-primary mt-6">
          Find technicians
        </Link>
      </section>

      <section aria-labelledby="categories-heading">
        <h2 id="categories-heading" className="text-xl font-bold text-heading">
          Service categories
        </h2>
        <p className="mt-1 text-sm text-secondary">
          What do you need help with?
        </p>

        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {SERVICE_CATEGORIES.map((category) => (
            <CategoryCard
              key={category.value}
              to={`/technicians?specialty=${category.value}`}
              icon={category.value}
              name={category.name}
              arabicName={category.arabicName}
              description={category.description}
            />
          ))}

          <CategoryCard
            to="/technicians"
            icon="All"
            name="All Services"
            arabicName="كل الخدمات"
            description="Browse every technician who is available now."
          />
        </div>
      </section>
    </div>
  );
}
