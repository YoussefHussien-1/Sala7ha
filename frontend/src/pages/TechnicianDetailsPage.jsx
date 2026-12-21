import { useEffect, useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import FavoriteButton from "../components/FavoriteButton";

import { getSavedAddresses } from "../services/savedAddressService";

import {
  getTechnicianDetails,
  createServiceRequest,
} from "../services/serviceRequestService";
import TechnicianReviews from "../components/TechnicianReviews";

const getCurrentDateTime = () => {
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  return now.toISOString().slice(0, 16);
};

const initialForm = {
  description: "",
  address: "",
  scheduledAt: "",
};

// Convert a saved address into the text stored with a service request.
const formatSavedAddress = (address) => {
  return [
    address.addressLine,
    address.governorate,
    address.landmark ? `Landmark: ${address.landmark}` : "",
  ]
    .filter(Boolean)
    .join(", ");
};

export default function TechnicianDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();

  const [technician, setTechnician] = useState(null);
  const [formData, setFormData] = useState(initialForm);
  const [selectedServiceId, setSelectedServiceId] = useState("");

  const [savedAddresses, setSavedAddresses] = useState([]);
  const [savedAddressesLoaded, setSavedAddressesLoaded] = useState(false);
  const [selectedSavedAddressId, setSelectedSavedAddressId] = useState("");
  const [savedAddressError, setSavedAddressError] = useState("");

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [favoriteError, setFavoriteError] = useState("");

  const isCustomer = user?.role === "CUSTOMER";

  // Fetch technician details
  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      navigate("/login");
      return;
    }

    let active = true;

    const fetchTechnician = async () => {
      setLoading(true);
      setError("");
      setSuccess("");
      setFavoriteError("");
      setTechnician(null);
      setFormData(initialForm);
      setSelectedServiceId("");
      setSelectedSavedAddressId("");

      try {
        const data = await getTechnicianDetails(id);

        if (active) {
          setTechnician(data);
        }
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.message ||
              "Failed to load technician details."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    fetchTechnician();

    return () => {
      active = false;
    };
  }, [id, user, authLoading, navigate]);

  // Fetch saved addresses for the signed-in customer.
  useEffect(() => {
    if (authLoading || !isCustomer) return undefined;

    let active = true;

    const fetchSavedAddresses = async () => {
      try {
        const response = await getSavedAddresses();

        if (active) {
          setSavedAddresses(response.addresses || []);
          setSavedAddressError("");
        }
      } catch (err) {
        if (active) {
          setSavedAddresses([]);
          setSavedAddressError(
            err.response?.data?.message ||
              "Failed to load saved addresses. You can enter your address manually."
          );
        }
      } finally {
        if (active) {
          setSavedAddressesLoaded(true);
        }
      }
    };

    fetchSavedAddresses();

    return () => {
      active = false;
    };
  }, [authLoading, isCustomer]);

  // Handle form changes.
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    // Manual address edits should clear the saved-address selection.
    if (name === "address") {
      setSelectedSavedAddressId("");
    }
  };

  // Fill the booking address from a selected saved address.
  const handleSavedAddressChange = (e) => {
    const addressId = e.target.value;
    setSelectedSavedAddressId(addressId);

    const selectedAddress = savedAddresses.find(
      (address) => address._id === addressId
    );

    setFormData((previous) => ({
      ...previous,
      address: selectedAddress ? formatSavedAddress(selectedAddress) : "",
    }));
  };

  // Create booking request
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (submitting) return;

    setError("");
    setSuccess("");

    if (!isCustomer) {
      setError("Only customers can book services.");
      return;
    }

    if (!technician?.isAvailable) {
      setError("This technician is not available.");
      return;
    }

    if (
      !formData.description.trim() ||
      !formData.address.trim() ||
      !formData.scheduledAt
    ) {
      setError("Please fill in all required fields.");
      return;
    }

    const bookingDate = new Date(formData.scheduledAt);

    if (Number.isNaN(bookingDate.getTime()) || bookingDate <= new Date()) {
      setError("Please choose a valid future booking date.");
      return;
    }

    setSubmitting(true);

    try {
      await createServiceRequest({
        technicianId: technician._id,
        description: `${selectedServiceId ? `Requested service: ${technician.services.find((service) => service._id === selectedServiceId)?.name}\n\n` : ""}${formData.description.trim()}`,
        address: formData.address.trim(),
        scheduledAt: formData.scheduledAt.replace("T", " "),
      });

      setSuccess(
        "Your service request has been submitted successfully. Status: PENDING."
      );

      setFormData(initialForm);
      setSelectedSavedAddressId("");
    } catch (err) {
      if (err.response?.status === 409) {
        setTechnician((previous) =>
          previous ? { ...previous, isAvailable: false } : previous
        );
      }

      setError(
        err.response?.data?.message ||
          "Failed to book the service."
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Loading state
  if (authLoading || loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <p className="text-slate-500">
          Loading technician details...
        </p>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  // Technician not found
  if (!technician) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10">
        <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-red-700">
          {error || "Technician not found."}
        </div>

        <button
          type="button"
          onClick={() => navigate("/")}
          className="btn-primary mt-5"
        >
          Back to Home
        </button>
      </div>
    );
  }

  return (
    <div>
      <div className="mx-auto max-w-6xl px-4 py-10">

        {/* Back Button */}
        <button
          type="button"
          onClick={() => navigate("/")}
          className="mb-6 text-sm font-semibold text-primary hover:underline"
        >
          &larr; Back to Home
        </button>

        {/* Page Header */}
        <div className="mb-8">
          <p className="mb-2 text-sm font-semibold text-primary">
            SERVICE BOOKING
          </p>

          <h1 className="text-3xl font-bold text-heading">
            Technician Details
          </h1>

          <p className="mt-2 text-slate-500">
            View technician information and book your service.
          </p>
        </div>

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">

          {/* Technician Information */}
          <section className="card p-6">

            {/* Profile Header */}
            <div className="mb-6 flex flex-wrap items-center gap-4">

              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary-soft text-2xl font-bold text-primary">
                {technician.userId?.name?.charAt(0) || "T"}
              </div>

              <div className="min-w-0 flex-1">
                <h2 className="text-xl font-bold text-heading">
                  {technician.userId?.name}
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  {technician.specialty}
                </p>
              </div>

              <FavoriteButton
                technicianId={technician._id}
                technicianName={technician.userId?.name}
                showLabel
                onError={setFavoriteError}
              />

            </div>

            {favoriteError && (
              <div role="alert" className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                {favoriteError}
              </div>
            )}

            {/* Availability Status */}
            <div className="mb-6">
              <span
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold ${
                  technician.isAvailable
                    ? "bg-green-50 text-green-700"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    technician.isAvailable
                      ? "bg-green-500"
                      : "bg-slate-400"
                  }`}
                />

                {technician.isAvailable ? "Available" : "Busy"}
              </span>
            </div>

            {/* Technician Details */}
            <div className="space-y-5 border-t border-line pt-6">

              <div>
                <p className="text-sm text-slate-500">
                  Specialty
                </p>

                <p className="mt-1 font-semibold text-heading">
                  {technician.specialty}
                </p>
              </div>

              <div>
                <p className="text-sm text-slate-500">
                  Years of Experience
                </p>

                <p className="mt-1 font-semibold text-heading">
                  {technician.experienceYears} years
                </p>
              </div>

              <div>
                <p className="text-sm text-slate-500">
                  Phone Number
                </p>

                <p className="mt-1 font-semibold text-heading">
                  {technician.userId?.phone || "Not provided"}
                </p>
              </div>

              <div>
                <p className="text-sm text-slate-500">
                  Area
                </p>

                <p className="mt-1 font-semibold text-heading">
                  {technician.userId?.area || "Not provided"}
                </p>
              </div>

              <div>
                <p className="text-sm text-slate-500">
                  About Technician
                </p>

                <p className="mt-2 leading-relaxed text-secondary">
                  {technician.bio || "No biography available."}
                </p>
              </div>

            </div>

            <div className="mt-7 border-t border-line pt-6">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-primary">
                    Service menu
                  </p>
                  <h2 className="mt-1 text-xl font-bold text-heading">
                    Offers from this technician
                  </h2>
                </div>
                <span className="text-xs text-secondary">
                  Starting prices · EGP
                </span>
              </div>

              {technician.services?.length ? (
                <ul className="mt-4 divide-y divide-line rounded-xl border border-line">
                  {technician.services.map((service) => (
                    <li
                      key={service._id}
                      className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between"
                    >
                      <div className="min-w-0">
                        <span className="rounded-full bg-primary-soft px-2.5 py-1 text-xs font-semibold text-primary">
                          {service.category}
                        </span>

                        <h3 className="mt-2 font-bold text-heading">
                          {service.name}
                        </h3>

                        <p className="mt-1 text-sm leading-6 text-secondary">
                          {service.description}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center justify-between gap-3 sm:flex-col sm:items-end">
                        <span className="font-bold text-heading">
                          From EGP {Number(service.price).toLocaleString("en-EG")}
                        </span>

                        {isCustomer && (
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedServiceId(
                                selectedServiceId === service._id
                                  ? ""
                                  : service._id
                              )
                            }
                            className={`text-sm font-semibold ${
                              selectedServiceId === service._id
                                ? "text-green-700"
                                : "text-primary hover:underline"
                            }`}
                          >
                            {selectedServiceId === service._id
                              ? "Selected ✓"
                              : "Choose service"}
                          </button>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-4 rounded-xl bg-page p-4 text-sm leading-6 text-secondary">
                  No individual services have been listed. You can still
                  describe the work you need in your request.
                </p>
              )}
            </div>

            <TechnicianReviews technicianId={technician._id} />
          </section>

          {/* Booking Section - Customers Only */}
          {isCustomer ? (
            <section className="card p-6 lg:sticky lg:top-24">

              <div className="mb-6">
                <h2 className="text-xl font-bold text-heading">
                  Book a Service
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Fill in the details below to send a service request.
                </p>
              </div>

              {/* Unavailable Technician */}
              {!technician.isAvailable && (
                <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-700">
                  This technician is currently busy.
                  Please try again later.
                </div>
              )}

              {/* Error Message */}
              {error && (
                <div
                  role="alert"
                  className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
                >
                  {error}
                </div>
              )}

              {/* Success Message */}
              {success && (
                <div
                  role="status"
                  className="mb-5 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700"
                >
                  {success}
                </div>
              )}

              {/* Booking Form */}
              <form
                onSubmit={handleSubmit}
                className="space-y-5"
              >

                {/* Description */}
                <div>
                  <label
                    className="label"
                    htmlFor="description"
                  >
                    Problem Description
                  </label>

                  <textarea
                    id="description"
                    name="description"
                    rows="4"
                    value={formData.description}
                    onChange={handleChange}
                    disabled={submitting || !technician.isAvailable}
                    className="input resize-none"
                    placeholder="Describe the problem you are facing..."
                    required
                  />
                </div>

                {/* Saved Address Selection */}
                <div>
                  <label className="label" htmlFor="savedAddress">
                    Choose a Saved Address (Optional)
                  </label>

                  {savedAddressesLoaded ? (
                    savedAddresses.length > 0 ? (
                      <select
                        id="savedAddress"
                        value={selectedSavedAddressId}
                        onChange={handleSavedAddressChange}
                        disabled={submitting || !technician.isAvailable}
                        className="input"
                      >
                        <option value="">
                          Enter address manually
                        </option>

                        {savedAddresses.map((address) => (
                          <option key={address._id} value={address._id}>
                            {address.label}
                            {address.isDefault ? " (Default)" : ""}
                            {` - ${address.governorate}`}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <p className="text-sm text-secondary">
                        No saved addresses yet. You can enter an address below or{" "}
                        <Link
                          to="/account/addresses"
                          className="font-semibold text-primary hover:underline"
                        >
                          add a saved address
                        </Link>
                        .
                      </p>
                    )
                  ) : (
                    <p className="text-sm text-secondary">
                      Loading saved addresses...
                    </p>
                  )}

                  {savedAddressError && (
                    <p className="mt-2 text-sm text-amber-700">
                      {savedAddressError}
                    </p>
                  )}
                </div>

                {/* Service Address */}
                <div>
                  <label className="label" htmlFor="address">
                    Service Address
                  </label>

                  <input
                    id="address"
                    name="address"
                    type="text"
                    value={formData.address}
                    onChange={handleChange}
                    disabled={submitting || !technician.isAvailable}
                    className="input"
                    placeholder="Enter your detailed address"
                    required
                  />
                </div>

                {/* Scheduled Date */}
                <div>
                  <label
                    className="label"
                    htmlFor="scheduledAt"
                  >
                    Scheduled Date & Time
                  </label>

                  <input
                    id="scheduledAt"
                    name="scheduledAt"
                    type="datetime-local"
                    min={getCurrentDateTime()}
                    step={60}
                    value={formData.scheduledAt}
                    onChange={handleChange}
                    disabled={submitting || !technician.isAvailable}
                    className="input"
                    required
                  />
                </div>

                {/* Booking Information */}
                <div className="rounded-xl border border-primary/20 bg-primary-soft p-4 text-sm text-heading">
                  Your request will remain pending until
                  the technician accepts or rejects it.
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={
                    submitting || !technician.isAvailable
                  }
                  className="btn-primary w-full disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? "Booking..." : "Book Service"}
                </button>

              </form>
            </section>
          ) : (
            <section className="card p-6 lg:sticky lg:top-24">
              <h2 className="text-xl font-bold">
                Service Booking
              </h2>

              <p className="mt-3 text-sm text-slate-500">
                Only customer accounts can book services.
              </p>
            </section>
          )}

        </div>
      </div>
    </div>
  );
}