import { useCallback, useEffect, useMemo, useState } from 'react';
import { Search, SlidersHorizontal, X, Building2, AlertCircle, RefreshCw } from 'lucide-react';
import CompanyCard from '../components/company/CompanyCard';
import api from '../services/api';
import { ROLE_OPTIONS } from '../data/interviewPreparation';

const SUGGESTED = ['Microsoft', 'Google', 'Amazon', 'Infosys', 'Deloitte'];

export default function Companies() {
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [industry, setIndustry] = useState('all');
  const [role, setRole] = useState('all');

  const [companies, setCompanies] = useState([]);
  const [industries, setIndustries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => setSearch(searchInput.trim()), 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let active = true;
    api
      .get('/companies/industries')
      .then((res) => {
        if (active) setIndustries(res.data.industries || []);
      })
      .catch(() => {
        // Industry filters are optional; the directory still works without them.
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    const params = {};
    if (search) params.search = search;
    if (industry !== 'all') params.industry = industry;
    if (role !== 'all') params.role = role;

    api
      .get('/companies', { params })
      .then((res) => {
        if (!active) return;
        setCompanies(res.data.companies || []);
      })
      .catch((requestError) => {
        if (!active) return;
        setError(requestError.message || 'Could not load companies.');
        setCompanies([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [search, industry, role, reloadKey]);

  const hasFilters = Boolean(search) || industry !== 'all' || role !== 'all';

  const clearFilters = useCallback(() => {
    setSearchInput('');
    setSearch('');
    setIndustry('all');
    setRole('all');
  }, []);

  const resultLabel = useMemo(() => {
    if (loading) return 'Loading companies…';
    return `${companies.length} ${companies.length === 1 ? 'company' : 'companies'} available`;
  }, [companies.length, loading]);

  return (
    <div className="min-h-screen bg-warm">
      <div className="p-4 sm:p-6 lg:p-8 max-w-[1240px] mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
          <div>
            <h1 className="font-heading text-[24px] font-bold text-charcoal mb-1">Explore Companies</h1>
            <p className="text-sm text-muted max-w-2xl">
              Review public company overviews, compare role expectations and build a structured interview
              preparation workspace.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-sage text-primary text-[11px] font-semibold self-start">
            Rule-based preparation
          </span>
        </div>

        <div className="bg-white border border-borderc rounded-[14px] p-4 shadow-card">
          <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_180px_200px_auto]">
            <div className="flex items-center gap-2 bg-surface border border-borderc rounded-[8px] px-3 py-2.5">
              <Search size={16} className="text-muted flex-shrink-0" />
              <input
                type="text"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search by company, product or industry"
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
                {ROLE_OPTIONS.map((item) => (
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

          <div className="flex flex-wrap items-center gap-2 mt-3">
            <span className="text-[11px] uppercase tracking-wide text-muted font-semibold">Try</span>
            {SUGGESTED.map((name) => (
              <button
                key={name}
                onClick={() => setSearchInput(name)}
                className="px-2.5 py-1 rounded-full bg-surface border border-borderc text-[11px] text-muted hover:text-primary hover:border-primary/30 transition-colors"
              >
                {name}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between">
          <p className="text-sm text-muted">{resultLabel}</p>
          {hasFilters ? (
            <button onClick={clearFilters} className="text-xs font-medium text-primary hover:underline">
              Reset filters
            </button>
          ) : null}
        </div>

        {loading ? (
          <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5" aria-busy="true">
            {[0, 1, 2, 3, 4, 5].map((item) => (
              <div key={item} className="bg-white border border-borderc rounded-[14px] p-5 shadow-card">
                <div className="flex items-start gap-3 mb-3">
                  <div className="w-12 h-12 rounded-[12px] bg-surface animate-pulse" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-surface rounded animate-pulse w-2/3" />
                    <div className="h-3 bg-surface rounded animate-pulse w-1/2" />
                  </div>
                </div>
                <div className="space-y-2 mb-4">
                  <div className="h-3 bg-surface rounded animate-pulse" />
                  <div className="h-3 bg-surface rounded animate-pulse w-5/6" />
                </div>
                <div className="h-9 bg-surface rounded-[8px] animate-pulse" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="bg-white border border-borderc rounded-[14px] p-10 text-center shadow-card">
            <div className="w-12 h-12 rounded-full bg-error/10 flex items-center justify-center mx-auto mb-3">
              <AlertCircle size={20} className="text-error" />
            </div>
            <h3 className="font-heading text-[16px] font-semibold text-charcoal mb-1">
              Could not load companies
            </h3>
            <p className="text-sm text-muted mb-4">{error}</p>
            <button
              onClick={() => setReloadKey((value) => value + 1)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[8px] bg-primary text-white text-sm font-medium hover:bg-secondary transition-colors"
            >
              <RefreshCw size={14} /> Try again
            </button>
          </div>
        ) : companies.length > 0 ? (
          <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">
            {companies.map((company) => (
              <CompanyCard key={company.id} company={company} />
            ))}
          </div>
        ) : (
          <div className="bg-white border border-borderc rounded-[14px] p-10 text-center shadow-card">
            <div className="w-12 h-12 rounded-full bg-sage flex items-center justify-center mx-auto mb-3">
              <Search size={20} className="text-primary" />
            </div>
            <h3 className="font-heading text-[16px] font-semibold text-charcoal mb-1">No companies found</h3>
            <p className="text-sm text-muted mb-4">
              Try a different search term or clear the industry and role filters.
            </p>
            <button
              onClick={clearFilters}
              className="px-4 py-2 rounded-[8px] bg-primary text-white text-sm font-medium hover:bg-secondary transition-colors"
            >
              Clear filters
            </button>
          </div>
        )}

        <p className="text-[12px] text-muted">
          Company overviews are curated from official public websites. Interview rounds, practice questions and
          answer feedback are rule-based preparation guidance, not confirmed company processes, actual interview
          questions or semantic AI evaluation.
        </p>
      </div>
    </div>
  );
}
