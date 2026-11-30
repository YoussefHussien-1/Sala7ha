import { Link } from "react-router-dom";
import { EGYPT_GOVERNORATES } from "../constants/egyptGovernorates";

const formatExperience = (years) => {
  if (!years) return "Less than 1 year";
  return years === 1 ? "1 year" : `${years} years`;
};

export default function TechnicianCard({ technician }) {
  const governorate = EGYPT_GOVERNORATES.find(
    (item) => item.value === technician.area
  );

  return (
    <article className="card flex flex-col p-5">
      <div className="flex items-start gap-3">
        <span
          className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary-soft text-lg font-bold uppercase text-primary"
          aria-hidden="true"
        >
          {Array.from(technician.name.trim())[0]}
        </span>

        <div className="min-w-0 flex-1">
          <h2 dir="auto" className="break-words text-left font-bold text-heading">
            {technician.name}
          </h2>
          <p className="break-words text-sm font-medium text-primary">
            {technician.specialty}
          </p>
        </div>

        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-green-50 px-2.5 py-1 text-xs font-semibold text-green-700">
          <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
          Available
        </span>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-line pt-4 text-sm">
        <div>
          <dt className="text-xs text-secondary">Governorate</dt>
          <dd className="mt-1 font-semibold text-heading">
            {governorate?.label || technician.area}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-secondary">Experience</dt>
          <dd className="mt-1 font-semibold text-heading">
            {formatExperience(technician.experienceYears)}
          </dd>
        </div>
      </dl>

      {technician.bio && (
        <p
          dir="auto"
          className="mt-4 line-clamp-3 break-words text-left text-sm leading-6 text-secondary"
        >
          {technician.bio}
        </p>
      )}
      
            <Link
        to={`/technicians/${technician.id}`}
        className="btn-primary mt-5 text-center"
      >
        View Details & Book
      </Link>

    </article>
  );
}
