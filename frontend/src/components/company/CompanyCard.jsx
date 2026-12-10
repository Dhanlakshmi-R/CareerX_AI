import { Link } from 'react-router-dom';
import { ArrowRight, Building2, MapPin } from 'lucide-react';
import CompanyLogo from './CompanyLogo';

export default function CompanyCard({ company }) {
  const roles = (company.roles || []).filter((role) => role?.title);
  const slug = company.slug || company.id;

  return (
    <div className="bg-white border border-borderc rounded-[14px] p-5 shadow-card flex flex-col hover:border-primary/40 transition-colors">
      <div className="flex items-start gap-3 mb-3">
        <CompanyLogo company={company} />
        <div className="min-w-0">
          <h3 className="font-heading text-[17px] font-semibold text-charcoal truncate">{company.name}</h3>
          <p className="text-xs text-muted flex items-center gap-1">
            <Building2 size={12} /> {company.industry || 'Company'}
          </p>
          {company.headquarters ? (
            <p className="text-[11px] text-muted flex items-center gap-1 mt-0.5">
              <MapPin size={11} /> {company.headquarters}
            </p>
          ) : null}
        </div>
      </div>

      <p className="text-sm text-muted leading-relaxed mb-4 line-clamp-3">
        {company.description || 'Public company overview and role-based interview preparation.'}
      </p>

      <div className="mb-4">
        <p className="text-[11px] uppercase tracking-wide text-muted font-semibold mb-2">Roles to prepare for</p>
        <div className="flex flex-wrap gap-1.5">
          {roles.slice(0, 3).map((role) => (
            <span
              key={role.roleId || role.title}
              className="px-2 py-1 rounded-full bg-sage text-primary text-[11px] font-medium"
            >
              {role.title}
            </span>
          ))}
          {roles.length > 3 ? (
            <span className="px-2 py-1 rounded-full bg-surface border border-borderc text-muted text-[11px]">
              +{roles.length - 3} more
            </span>
          ) : null}
        </div>
      </div>

      <div className="mt-auto flex items-center justify-between gap-3">
        <span
          className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
            company.isUserProvided ? 'bg-warning/10 text-warning' : 'bg-sage text-primary'
          }`}
        >
          {company.isUserProvided ? 'User-provided' : 'Public overview'}
        </span>
        <Link
          to={`/companies/${slug}`}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-[8px] bg-primary text-white text-sm font-medium hover:bg-secondary transition-colors"
        >
          Prepare <ArrowRight size={14} />
        </Link>
      </div>
    </div>
  );
}
