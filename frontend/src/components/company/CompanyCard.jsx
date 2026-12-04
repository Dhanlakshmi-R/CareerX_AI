import { Link } from 'react-router-dom';
import { ArrowRight, Building2 } from 'lucide-react';
import CompanyLogo from './CompanyLogo';
import { getRole } from '../../data/companyIntelligence';

export default function CompanyCard({ company }) {
  const roles = company.roles.map((role) => getRole(company, role.id)?.title).filter(Boolean);

  return (
    <div className="bg-white border border-borderc rounded-[14px] p-5 shadow-card flex flex-col hover:border-primary/40 transition-colors">
      <div className="flex items-start gap-3 mb-3">
        <CompanyLogo company={company} />
        <div className="min-w-0">
          <h3 className="font-heading text-[17px] font-semibold text-charcoal truncate">{company.name}</h3>
          <p className="text-xs text-muted flex items-center gap-1">
            <Building2 size={12} /> {company.industry}
          </p>
        </div>
      </div>

      <p className="text-sm text-muted leading-relaxed mb-4 line-clamp-3">{company.description}</p>

      <div className="mb-4">
        <p className="text-[11px] uppercase tracking-wide text-muted font-semibold mb-2">Roles</p>
        <div className="flex flex-wrap gap-1.5">
          {roles.slice(0, 3).map((role) => (
            <span key={role} className="px-2 py-1 rounded-full bg-sage text-primary text-[11px] font-medium">
              {role}
            </span>
          ))}
        </div>
      </div>

      <Link
        to={`/companies/${company.id}`}
        className="mt-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-[8px] bg-primary text-white text-sm font-medium hover:bg-secondary transition-colors"
      >
        View Company <ArrowRight size={14} />
      </Link>
    </div>
  );
}
