import { useState } from "react";
import api from "../services/api";
import { SERVICE_CATEGORIES } from "../constants/serviceCategories";

const blankService = { name: "", description: "", category: "General", price: "" };

export default function TechnicianServicesManager({ services = [], onChange }) {
  const [form, setForm] = useState(blankService);
  const [editingId, setEditingId] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const reset = () => {
    setForm(blankService);
    setEditingId("");
  };

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");
    const payload = { ...form, price: Number(form.price) };

    try {
      const response = editingId
        ? await api.put(`/technician/services/${editingId}`, payload)
        : await api.post("/technician/services", payload);
      onChange(editingId
        ? services.map((service) => service._id === editingId ? response.data.service : service)
        : [...services, response.data.service]);
      setSuccess(editingId ? "Service updated." : "Service added to your profile.");
      reset();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not save this service.");
    } finally {
      setSaving(false);
    }
  };

  const edit = (service) => {
    setEditingId(service._id);
    setForm({ name: service.name, description: service.description, category: service.category, price: String(service.price) });
    setError("");
    setSuccess("");
  };

  const remove = async (serviceId) => {
    setError("");
    setSuccess("");
    try {
      await api.delete(`/technician/services/${serviceId}`);
      onChange(services.filter((service) => service._id !== serviceId));
      if (editingId === serviceId) reset();
      setSuccess("Service removed.");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not remove this service.");
    }
  };

  return (
    <section className="card mt-6 p-5 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Marketplace profile</p>
          <h2 className="mt-1 text-xl font-bold text-heading">Services and starting prices</h2>
          <p className="mt-1 text-sm text-secondary">Customers can compare these offers before requesting a booking.</p>
        </div>
        <span className="rounded-full bg-primary-soft px-3 py-1.5 text-xs font-semibold text-primary">{services.length} listed</span>
      </div>

      {error && <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {success && <p role="status" className="mt-4 rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-700">{success}</p>}

      {services.length ? (
        <ul className="mt-5 divide-y divide-line rounded-xl border border-line">
          {services.map((service) => (
            <li key={service._id} className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-bold text-heading">{service.name}</h3>
                  <span className="rounded-full bg-page px-2.5 py-1 text-xs font-medium text-secondary">{service.category}</span>
                </div>
                <p className="mt-1 text-sm leading-6 text-secondary">{service.description}</p>
                <p className="mt-2 text-sm font-bold text-primary">From EGP {Number(service.price).toLocaleString("en-EG")}</p>
              </div>
              <div className="flex shrink-0 gap-2">
                <button type="button" className="btn-secondary !px-3 !py-2" onClick={() => edit(service)}>Edit</button>
                <button type="button" className="rounded-xl border border-red-200 bg-white px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-50" onClick={() => remove(service._id)}>Remove</button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-5 rounded-xl border border-dashed border-line bg-page px-5 py-7 text-center">
          <p className="font-semibold text-heading">No services listed yet</p>
          <p className="mt-1 text-sm text-secondary">Add your first offer so customers can see what you do and where your price starts.</p>
        </div>
      )}

      <form onSubmit={submit} className="mt-6 grid gap-4 border-t border-line pt-5 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="service-name">Service name</label>
          <input id="service-name" className="input" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} maxLength={80} placeholder="e.g. Faucet repair" required />
        </div>
        <div>
          <label className="label" htmlFor="service-category">Category</label>
          <select id="service-category" className="input" value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>
            {SERVICE_CATEGORIES.map((category) => <option key={category.value} value={category.value}>{category.name}</option>)}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="service-description">Short description</label>
          <textarea id="service-description" className="input resize-none" rows="2" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} maxLength={240} placeholder="Describe what this offer includes" required />
        </div>
        <div>
          <label className="label" htmlFor="service-price">Starting price (EGP)</label>
          <input id="service-price" className="input" type="number" min="0" step="0.01" value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} placeholder="250" required />
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <button type="submit" className="btn-primary" disabled={saving}>{saving ? "Saving..." : editingId ? "Save changes" : "Add service"}</button>
          {editingId && <button type="button" className="btn-secondary" onClick={reset}>Cancel edit</button>}
        </div>
      </form>
    </section>
  );
}
