import { useState } from "react";
import { Navigate } from "react-router-dom";

import { useAuth } from "../context/useAuth";
import api from "../services/api";
import { EGYPT_GOVERNORATES } from "../constants/egyptGovernorates";

export default function CustomerAccountSettingsPage() {
  const { user, loading: authLoading, updateUser } = useAuth();

  // Wait until authentication finishes loading
  if (authLoading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <p className="text-secondary">Loading account settings...</p>
      </div>
    );
  }

  // Redirect unauthenticated users
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Only customers can access this page
  if (user.role !== "CUSTOMER") {
    return <Navigate to="/" replace />;
  }

  return (
    <CustomerAccountSettingsForm
      key={user._id}
      user={user}
      updateUser={updateUser}
    />
  );
}

// Customer Account Settings Form
function CustomerAccountSettingsForm({ user, updateUser }) {
  const [formData, setFormData] = useState({
    name: user.name || "",
    email: user.email || "",
    phone: user.phone || "",
    area: user.area || "",
  });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Handle input changes
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError("");
    setSuccess("");
  };

  // Reset form to current user data
  const handleCancel = () => {
    setFormData({
      name: user.name || "",
      email: user.email || "",
      phone: user.phone || "",
      area: user.area || "",
    });

    setError("");
    setSuccess("");
  };

  // Save account changes
  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!formData.name.trim()) {
      setError("Please enter your full name.");
      return;
    }

    if (!formData.phone.trim()) {
      setError("Please enter your phone number.");
      return;
    }

    if (!formData.area) {
      setError("Please select your governorate.");
      return;
    }

    setSaving(true);

    try {
      const response = await api.put("/auth/me", {
        name: formData.name.trim(),
        phone: formData.phone.trim(),
        area: formData.area,
      });

      const updatedUser = response.data.user;

      // Update the global authentication context
      updateUser(updatedUser);

      // Update the form with the saved data
      setFormData({
        name: updatedUser.name || "",
        email: updatedUser.email || "",
        phone: updatedUser.phone || "",
        area: updatedUser.area || "",
      });

      setSuccess("Your account has been updated successfully.");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to update your account. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl">

      {/* Page Header */}
      <div className="mb-8">
        <p className="text-sm font-semibold text-primary">
          MY ACCOUNT
        </p>

        <h1 className="mt-2 text-3xl font-bold text-heading">
          Account Settings
        </h1>

        <p className="mt-2 text-secondary">
          Manage your personal information and keep your account up to date.
        </p>
      </div>

      {/* Settings Card */}
      <div className="card p-6 sm:p-8">

        {/* Section Header */}
        <div className="mb-6">
          <h2 className="text-xl font-bold text-heading">
            Personal Information
          </h2>

          <p className="mt-1 text-sm text-secondary">
            Update the information associated with your account.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">

          {/* Full Name */}
          <div>
            <label htmlFor="name" className="label">
              Full Name
            </label>

            <input
              id="name"
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              className="input"
              placeholder="Enter your full name"
              required
            />
          </div>

          {/* Email Address */}
          <div>
            <label htmlFor="email" className="label">
              Email Address
            </label>

            <input
              id="email"
              type="email"
              name="email"
              value={formData.email}
              className="input cursor-not-allowed bg-page"
              disabled
            />

            <p className="mt-1 text-xs text-secondary">
              Your email address cannot be changed here.
            </p>
          </div>

          {/* Phone Number */}
          <div>
            <label htmlFor="phone" className="label">
              Phone Number
            </label>

            <input
              id="phone"
              type="tel"
              name="phone"
              value={formData.phone}
              onChange={handleChange}
              className="input"
              placeholder="01xxxxxxxxx"
              required
            />
          </div>

          {/* Governorate */}
          <div>
            <label htmlFor="area" className="label">
              Governorate
            </label>

            <select
              id="area"
              name="area"
              value={formData.area}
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

          {/* Error Message */}
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {/* Success Message */}
          {success && (
            <div className="rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-700">
              {success}
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-col-reverse gap-3 border-t border-line pt-5 sm:flex-row sm:justify-end">

            <button
              type="button"
              onClick={handleCancel}
              disabled={saving}
              className="btn-secondary"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="btn-primary"
            >
              {saving ? "Saving Changes..." : "Save Changes"}
            </button>

          </div>

        </form>
      </div>
    </div>
  );
}