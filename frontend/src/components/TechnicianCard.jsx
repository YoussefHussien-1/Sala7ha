import { Link } from "react-router-dom";
import FavoriteButton from "./FavoriteButton";
import { EGYPT_GOVERNORATES } from "../constants/egyptGovernorates";
import StarRating from "./StarRating";

const formatExperience = (years) => {
  if (!years) return "Less than 1 year";
  return `${years} ${years === 1 ? "year" : "years"}`;
};

export default function TechnicianCard({ technician, onFavoriteError }) {
  const governorate = EGYPT_GOVERNORATES.find((item) => item.value === technician.area);
  // Search only lists available technicians; saved favorites may be busy.
  const isAvailable = technician.isAvailable !== false;
  const services = technician.services || [];
  const listedPrices = services.map((service) => Number(service.price)).filter(Number.isFinite);
  const startingPrice = technician.startingPrice ?? (listedPrices.length ? Math.min(...listedPrices) : null);

  return (
    <article className="card flex min-w-0 flex-col p-5 transition-shadow hover:shadow-md">
      <div className="flex items-start gap-3">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-primary-soft text-lg font-bold uppercase text-primary" aria-hidden="true">{Array.from(technician.name.trim())[0]}</span>
        <div className="min-w-0 flex-1">
          <h2 dir="auto" className="break-words text-left font-bold text-heading">{technician.name}</h2>
          <p className="mt-0.5 break-words text-sm font-medium text-primary">{technician.specialty}</p>
          <p className="mt-1 text-xs text-secondary">{governorate?.label || technician.area} <span aria-hidden="true">·</span> {formatExperience(technician.experienceYears)} experience</p>
          {/* Rating line only when the data includes ratings (search results do). */}
          {typeof technician.reviewCount === "number" && (technician.reviewCount > 0 ? <p className="mt-1.5 flex items-center gap-1.5 text-xs text-secondary"><StarRating value={technician.averageRating} size="sm" /><span className="font-semibold text-heading">{Number(technician.averageRating).toFixed(1)}</span><span>({technician.reviewCount} {technician.reviewCount === 1 ? "review" : "reviews"})</span></p> : <p className="mt-1.5 text-xs text-secondary">No reviews yet</p>)}
        </div>
        <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${isAvailable ? "bg-green-50 text-green-700" : "bg-slate-100 text-slate-600"}`}><span className={`h-1.5 w-1.5 rounded-full ${isAvailable ? "bg-green-500" : "bg-slate-400"}`} />{isAvailable ? "Available" : "Busy"}</span>
      </div>

      {services.length > 0 ? (
        <div className="mt-4 flex-1 border-t border-line pt-4">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-secondary">Services offered</h3>
            <span className="text-xs text-secondary">{services.length} listed</span>
          </div>
          <ul className="space-y-2">
            {services.slice(0, 2).map((service) => (
              <li key={service._id} className="flex items-start justify-between gap-3 text-sm">
                <span className="min-w-0"><span className="block truncate font-semibold text-heading">{service.name}</span><span className="mt-0.5 block line-clamp-1 text-xs text-secondary">{service.description}</span></span>
                <span className="shrink-0 text-right"><span className="block text-[10px] text-secondary">From</span><span className="block font-bold text-heading">EGP {Number(service.price).toLocaleString("en-EG")}</span></span>
              </li>
            ))}
          </ul>
          {services.length > 2 && <p className="mt-2 text-xs text-secondary">+{services.length - 2} more services</p>}
        </div>
      ) : (
        <p dir="auto" className="mt-4 min-h-12 flex-1 border-t border-line pt-4 text-sm leading-6 text-secondary">{technician.bio || "View this technician’s profile for more information."}</p>
      )}

      <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-4">
        <div><p className="text-xs text-secondary">Starting price</p><p className="mt-0.5 font-bold text-heading">{startingPrice === null ? "Ask for price" : `From EGP ${Number(startingPrice).toLocaleString("en-EG")}`}</p></div>
        <div className="flex shrink-0 items-center gap-2">
          <FavoriteButton technicianId={technician.id} technicianName={technician.name} onError={onFavoriteError} />
          <Link to={`/technicians/${technician.id}`} className="btn-primary !px-3.5 !py-2.5 text-center">View profile</Link>
        </div>
      </div>
    </article>
  );
}
