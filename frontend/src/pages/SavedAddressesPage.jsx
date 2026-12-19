import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";

import { useAuth } from "../context/useAuth";
import { EGYPT_GOVERNORATES } from "../constants/egyptGovernorates";

import {
  getSavedAddresses,
  createSavedAddress,
  updateSavedAddress,
  deleteSavedAddress,
  setDefaultSavedAddress,
} from "../services/savedAddressService";

const initialForm = {
  label: "",
  addressLine: "",
  governorate: "",
  landmark: "",
  isDefault: false,
};

export default function SavedAddressesPage() {
  const { user, loading: authLoading } = useAuth();

  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);

  const [formData, setFormData] = useState(initialForm);
  const [editingId, setEditingId] = useState(null);

  const [saving, setSaving] = useState(false);
  const [actionId, setActionId] = useState(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Load saved addresses
  useEffect(() => {
    let active = true;

    const fetchAddresses = async () => {
      try {
        const response = await getSavedAddresses();

        if (active) {
          setAddresses(response.addresses || []);
        }
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.message ||
              "Failed to load saved addresses."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    fetchAddresses();

    return () => {
      active = false;
    };
  }, []);

  // Refresh addresses after an operation
  const refreshAddresses = async () => {
    const response = await getSavedAddresses();
    setAddresses(response.addresses || []);
  };

  // Handle form changes
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));

    setError("");
    setSuccess("");
  };

  // Reset form
  const resetForm = () => {
    setFormData(initialForm);
    setEditingId(null);
    setError("");
  };

  // Start editing an address
  const handleEdit = (address) => {
    setEditingId(address._id);

    setFormData({
      label: address.label || "",
      addressLine: address.addressLine || "",
      governorate: address.governorate || "",
      landmark: address.landmark || "",
      isDefault: address.isDefault || false,
    });

    setError("");
    setSuccess("");
  };

  // Add or update address
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (saving) return;

    setError("");
    setSuccess("");

    setSaving(true);

    try {
      const addressData = {
        label: formData.label.trim(),
        addressLine: formData.addressLine.trim(),
        governorate: formData.governorate,
        landmark: formData.landmark.trim(),
        isDefault: formData.isDefault,
      };

      if (editingId) {
        await updateSavedAddress(editingId, addressData);
        setSuccess("Address updated successfully.");
      } else {
        await createSavedAddress(addressData);
        setSuccess("Address added successfully.");
      }

      resetForm();
      await refreshAddresses();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to save address. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  // Delete an address
  const handleDelete = async (addressId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this address?"
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");
    setActionId(addressId);

    try {
      const response = await deleteSavedAddress(addressId);

      setAddresses(response.addresses || []);
      setSuccess("Address deleted successfully.");

      if (editingId === addressId) {
        resetForm();
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to delete address."
      );
    } finally {
      setActionId(null);
    }
  };

  // Set default address
  const handleSetDefault = async (addressId) => {
    setError("");
    setSuccess("");
    setActionId(addressId);

    try {
      const response = await setDefaultSavedAddress(addressId);

      setAddresses(response.addresses || []);
      setSuccess("Default address updated successfully.");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to update default address."
      );
    } finally {
      setActionId(null);
    }
  };

  // Authentication checks
  if (authLoading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <p className="text-secondary">Loading...</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role !== "CUSTOMER") {
    return <Navigate to="/" replace />;
  }

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <p className="text-secondary">Loading saved addresses...</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl">

      {/* Page Header */}
      <div className="mb-8">
        <p className="text-sm font-semibold text-primary">
          MY ACCOUNT
        </p>

        <h1 className="mt-2 text-3xl font-bold text-heading">
          Saved Addresses
        </h1>

        <p className="mt-2 text-secondary">
          Manage your home, work, and other service locations.
        </p>
      </div>

      {/* Feedback Messages */}
      {error && (
        <div
          role="alert"
          className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {success && (
        <div
          role="status"
          className="mb-5 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700"
        >
          {success}
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">

        {/* Address Form */}
        <section className="card p-6">

          <div className="mb-6">
            <h2 className="text-xl font-bold text-heading">
              {editingId ? "Edit Address" : "Add New Address"}
            </h2>

            <p className="mt-1 text-sm text-secondary">
              Enter the location where you need our services.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">

            {/* Label */}
            <div>
              <label htmlFor="label" className="label">
                Address Label
              </label>

              <input
                id="label"
                name="label"
                type="text"
                value={formData.label}
                onChange={handleChange}
                className="input"
                placeholder="Home, Work, Family Home..."
                minLength={2}
                maxLength={30}
                required
              />
            </div>

            {/* Address Line */}
            <div>
              <label htmlFor="addressLine" className="label">
                Detailed Address
              </label>

              <textarea
                id="addressLine"
                name="addressLine"
                value={formData.addressLine}
                onChange={handleChange}
                className="input resize-none"
                rows="3"
                placeholder="Building number, street, apartment..."
                minLength={5}
                maxLength={250}
                required
              />
            </div>

            {/* Governorate */}
            <div>
              <label htmlFor="governorate" className="label">
                Governorate
              </label>

              <select
                id="governorate"
                name="governorate"
                value={formData.governorate}
                onChange={handleChange}
                className="input"
                required
              >
                <option value="">
                  Select your governorate
                </option>

                {EGYPT_GOVERNORATES.map((governorate) => (
                  <option
                    key={governorate.value}
                    value={governorate.value}
                  >
                    {governorate.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Landmark */}
            <div>
              <label htmlFor="landmark" className="label">
                Nearby Landmark (Optional)
              </label>

              <input
                id="landmark"
                name="landmark"
                type="text"
                value={formData.landmark}
                onChange={handleChange}
                className="input"
                placeholder="Near a supermarket, mosque..."
                maxLength={100}
              />
            </div>

            {/* Default Address */}
            {!editingId && (
              <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-line bg-page p-4">
                <input
                  type="checkbox"
                  name="isDefault"
                  checked={formData.isDefault}
                  onChange={handleChange}
                  className="h-4 w-4 accent-orange-500"
                />

                <span className="text-sm font-medium text-heading">
                  Set as my default address
                </span>
              </label>
            )}

            {/* Buttons */}
            <div className="flex flex-col-reverse gap-3 border-t border-line pt-5 sm:flex-row sm:justify-end">

              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  disabled={saving}
                  className="btn-secondary"
                >
                  Cancel
                </button>
              )}

              <button
                type="submit"
                disabled={saving}
                className="btn-primary"
              >
                {saving
                  ? "Saving..."
                  : editingId
                    ? "Update Address"
                    : "Save Address"}
              </button>

            </div>
          </form>
        </section>

        {/* Saved Address List */}
        <section>

          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-bold text-heading">
              My Addresses
            </h2>

            <span className="rounded-full bg-primary-soft px-3 py-1 text-sm font-semibold text-primary">
              {addresses.length} Saved
            </span>
          </div>

          {addresses.length === 0 ? (
            <div className="card p-8 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-primary-soft text-2xl">
                📍
              </div>

              <h3 className="font-bold text-heading">
                No Saved Addresses Yet
              </h3>

              <p className="mt-2 text-sm text-secondary">
                Add your first address to make future bookings easier.
              </p>
            </div>
          ) : (
            <div className="space-y-4">

              {addresses.map((address) => (
                <div
                  key={address._id}
                  className={`card p-5 ${
                    address.isDefault
                      ? "border-2 border-primary"
                      : ""
                  }`}
                >

                  {/* Address Header */}
                  <div className="flex items-start justify-between gap-3">

                    <div>
                      <div className="flex flex-wrap items-center gap-2">

                        <h3 className="font-bold text-heading">
                          {address.label}
                        </h3>

                        {address.isDefault && (
                          <span className="rounded-full bg-primary-soft px-2.5 py-1 text-xs font-semibold text-primary">
                            Default
                          </span>
                        )}

                      </div>

                      <p className="mt-2 text-sm leading-6 text-secondary">
                        {address.addressLine}
                      </p>

                      <p className="mt-2 text-sm font-medium text-heading">
                        {address.governorate}
                      </p>

                      {address.landmark && (
                        <p className="mt-1 text-xs text-secondary">
                          Landmark: {address.landmark}
                        </p>
                      )}
                    </div>

                    <span className="text-2xl">
                      📍
                    </span>

                  </div>

                  {/* Address Actions */}
                  <div className="mt-5 flex flex-wrap gap-2 border-t border-line pt-4">

                    {!address.isDefault && (
                      <button
                        type="button"
                        onClick={() => handleSetDefault(address._id)}
                        disabled={actionId === address._id}
                        className="text-sm font-semibold text-primary hover:underline disabled:opacity-50"
                      >
                        Set as Default
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleEdit(address)}
                      className="text-sm font-semibold text-secondary hover:text-heading"
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(address._id)}
                      disabled={actionId === address._id}
                      className="text-sm font-semibold text-red-600 hover:underline disabled:opacity-50"
                    >
                      Delete
                    </button>

                  </div>
                </div>
              ))}

            </div>
          )}
        </section>
      </div>
    </div>
  );
}