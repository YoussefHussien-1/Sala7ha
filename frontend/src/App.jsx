import { Routes, Route } from "react-router-dom";
import CustomerAccountSettingsPage from "./pages/CustomerAccountSettingsPage";
import Navbar from "./components/Navbar";
import SavedAddressesPage from "./pages/SavedAddressesPage";
import HomePage from "./pages/HomePage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import TechniciansPage from "./pages/TechniciansPage";
import TechnicianProfilePage from "./pages/TechnicianProfilePage";
import TechnicianRequestsPage from "./pages/TechnicianRequestsPage";
import MyRequestsPage from "./pages/MyRequestsPage";
import TechnicianDetailsPage from "./pages/TechnicianDetailsPage";
import FavoritesPage from "./pages/FavoritesPage";

// Placeholder Pages
function PlaceholderPage({ title, description }) {
  return (
    <section className="card p-8">
      <h1 className="text-2xl font-bold text-heading">
        {title}
      </h1>

      <p className="mt-3 text-secondary">
        {description}
      </p>

      <span className="mt-5 inline-block rounded-full bg-primary-soft px-3 py-1 text-sm text-primary">
        Coming Soon
      </span>
    </section>
  );
}

// Main App
export default function App() {
  return (
    <div className="min-h-screen bg-page">

      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">

        <Routes>

          <Route path="/" element={<HomePage />} />

          <Route path="/technicians" element={<TechniciansPage />} />
          <Route path="/technicians/:id" element={<TechnicianDetailsPage />} />

          <Route
            path="/technician/profile"
            element={<TechnicianProfilePage />}
          />

          <Route path="/requests" element={<MyRequestsPage />} />
          <Route path="/favorites" element={<FavoritesPage />} />

          <Route
            path="/technician/requests"
            element={<TechnicianRequestsPage />}
          />

          {/* Authentication Pages */}
          <Route
            path="/login"
            element={<LoginPage />}
          />

          <Route
            path="/register"
            element={<RegisterPage />}
          />

          <Route
            path="/account/settings"
            element={<CustomerAccountSettingsPage />}
          />
          {/* Saved Service Addresses */}
<Route
  path="/account/addresses"
  element={<SavedAddressesPage />}
/>
          {/* 404 */}
          <Route
            path="*"
            element={
              <PlaceholderPage
                title="404"
                description="Page not found."
              />
            }
          />

        </Routes>

      </main>

    </div>
  );
}
