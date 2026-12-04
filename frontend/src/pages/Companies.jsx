import { useMemo, useState } from 'react';
import { Search, SlidersHorizontal, X, Building2 } from 'lucide-react';
import CompanyCard from '../components/company/CompanyCard';
import DemoBadge from '../components/ui/DemoBadge';
import { companies, industries, getRole } from '../data/companyIntelligence';

export default function Companies() {
  const [search, setSearch] = useState('');
  const [industry, setIndustry] = useState('all');
  const [role, setRole] = useState('all');

  const roleFilterOptions = useMemo(() => {
    const set = new Map();
    companies.forEach((company) => {
      company.roles.forEach((entry) => {
        const resolved = getRole(company, entry.id);
        if (resolved) set.set(resolved.id, resolved.title);
      });
    });
    return [...set.entries()].map(([id, title]) => ({ id, title }));
  }, []);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return companies.filter((company) => {
      const matchesSearch =
        !term ||
        company.name.toLowerCase().includes(term) ||
        company.description.toLowerCase().includes(term) ||
        company.industry.toLowerCase().includes(term);
      const matchesIndustry = industry === 'all' || company.industry === industry;
      const matchesRole = role === 'all' || company.roles.some((entry) => entry.id === role);
      return matchesSearch && matchesIndustry && matchesRole;
    });
  }, [search, industry, role]);

  const hasFilters = search.trim() || industry !== 'all' || role !== 'all';

  const clearFilters = () => {
    setSearch('');
    setIndustry('all');
    setRole('all');
  };

  return (
    <div className="min-h-screen bg-[#F4F6F3]">
      <div className="p-4 sm:p-6 lg:p-8 max-w-[1240px] mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
          <div>
            <h1 className="font-heading text-[24px] font-bold text-charcoal mb-1">Explore Companies</h1>
            <p className="text-sm text-muted max-w-2xl">
              Discover company expectations, understand hiring processes and prepare for interviews with
              company-specific intelligence.
            </p>
          </div>
          <DemoBadge>Demo company data</DemoBadge>
        </div>

        {/* Search + filters */}
        <div className="bg-white border border-borderc rounded-[14px] p-4 shadow-card">
          <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_180px_190px_auto]">
            <div className="flex items-center gap-2 bg-surface border border-borderc rounded-[8px] px-3 py-2.5">
              <Search size={16} className="text-muted flex-shrink-0" />
              <input
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search companies by name or industry"
                className="bg-transparent outline-none text-sm text-charcoal placeholder-muted w-full"
                aria-label="Search companies"
              />
            </div>

            <div className="flex items-center gap-2 bg-surface border border-borderc rounded-[8px] px-3 py-2.5">
              <SlidersHorizontal size={15} className="text-muted flex-shrink-0" />
              <select
                value={industry}
                onChange={(event) => setIndustry(event.target.value)}
                className="bg-transparent outline-none text-sm text-charcoal w-full"
                aria-label="Filter by industry"
              >
                <option value="all">All industries</option>
                {industries.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2 bg-surface border border-borderc rounded-[8px] px-3 py-2.5">
              <Building2 size={15} className="text-muted flex-shrink-0" />
              <select
                value={role}
                onChange={(event) => setRole(event.target.value)}
                className="bg-transparent outline-none text-sm text-charcoal w-full"
                aria-label="Filter by job role"
              >
                <option value="all">All job roles</option>
                {roleFilterOptions.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.title}
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={clearFilters}
              disabled={!hasFilters}
              className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-[8px] border border-borderc text-sm font-medium text-charcoal hover:bg-surface transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <X size={14} /> Clear
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between">
          <p className="text-sm text-muted">
            {filtered.length} {filtered.length === 1 ? 'company' : 'companies'} available
          </p>
        </div>

        {filtered.length > 0 ? (
          <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">
            {filtered.map((company) => (
              <CompanyCard key={company.id} company={company} />
            ))}
          </div>
        ) : (
          <div className="bg-white border border-borderc rounded-[14px] p-10 text-center shadow-card">
            <div className="w-12 h-12 rounded-full bg-sage flex items-center justify-center mx-auto mb-3">
              <Search size={20} className="text-primary" />
            </div>
            <h3 className="font-heading text-[16px] font-semibold text-charcoal mb-1">No companies found</h3>
            <p className="text-sm text-muted mb-4">Try a different search term or clear your filters.</p>
            <button
              onClick={clearFilters}
              className="px-4 py-2 rounded-[8px] bg-primary text-white text-sm font-medium hover:bg-secondary transition-colors"
            >
              Clear filters
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
