import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Building2,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  ExternalLink,
  FileText,
  Globe,
  History,
  Lightbulb,
  ListChecks,
  Loader2,
  MapPin,
  Mic,
  Play,
  Target,
  Trash2,
} from 'lucide-react';
import CompanyLogo from '../components/company/CompanyLogo';
import api from '../services/api';
import { saveLastCompany } from '../utils/lastCompany';
import {
  DIFFICULTIES,
  IMPORTANCE_STYLES,
  INTERVIEW_TYPES,
  STATUS_STYLES,
  formatDate,
  interviewTypeLabel,
} from '../data/interviewPreparation';

const TABS = [
  { id: 'overview', label: 'Company Overview', icon: Building2 },
  { id: 'role', label: 'Role Expectations', icon: Target },
  { id: 'technical', label: 'Technical Preparation', icon: BookOpen },
  { id: 'rounds', label: 'Interview Rounds', icon: ClipboardList },
  { id: 'questions', label: 'Practice Questions', icon: ListChecks },
  { id: 'mock', label: 'Mock Interview', icon: Mic },
  { id: 'history', label: 'Performance History', icon: History },
];

const SOURCE_LABELS = {
  'company-role': 'Company + role baseline',
  'job-match': 'Reusing a saved job match',
  'skill-gap': 'Reusing a saved skill gap analysis',
  mixed: 'Reusing job match + skill gap data',
};

const STATUS_OPTIONS = ['Not Started', 'In Progress', 'Completed'];

function SectionCard({ title, description, icon: Icon, action, children, className = '' }) {
  return (
    <section className={`bg-white border border-borderc rounded-[14px] p-5 sm:p-6 shadow-card ${className}`}>
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 mb-4">
        <div className="flex items-start gap-2.5">
          {Icon ? (
            <span className="w-9 h-9 rounded-[9px] bg-sage flex items-center justify-center flex-shrink-0">
              <Icon size={17} className="text-primary" />
            </span>
          ) : null}
          <div>
            <h2 className="font-heading text-[17px] font-semibold text-charcoal">{title}</h2>
            {description ? <p className="text-[12.5px] text-muted mt-0.5">{description}</p> : null}
          </div>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

function Tag({ children, className = '' }) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium ${className}`}>
      {children}
    </span>
  );
}

function StatusControl({ value, onChange, saving }) {
  return (
    <label className="inline-flex items-center gap-1.5 text-[11px] text-muted">
      Status
      <select
        value={value || 'Not Started'}
        onChange={(event) => onChange(event.target.value)}
        disabled={saving}
        className={`px-2 py-1 rounded-[6px] border text-[11px] font-medium outline-none ${
          STATUS_STYLES[value || 'Not Started']
        }`}
      >
        {STATUS_OPTIONS.map((status) => (
          <option key={status} value={status}>
            {status}
          </option>
        ))}
      </select>
      {saving ? <Loader2 size={12} className="animate-spin" /> : null}
    </label>
  );
}

function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="bg-white border border-borderc rounded-[14px] p-10 text-center shadow-card">
      <div className="w-12 h-12 rounded-full bg-sage flex items-center justify-center mx-auto mb-3">
        <Icon size={20} className="text-primary" />
      </div>
      <h3 className="font-heading text-[16px] font-semibold text-charcoal mb-1">{title}</h3>
      <p className="text-sm text-muted max-w-md mx-auto mb-4">{description}</p>
      {action}
    </div>
  );
}

function LoadingBlock({ label = 'Loading…' }) {
  return (
    <div className="bg-white border border-borderc rounded-[14px] p-10 text-center shadow-card" aria-busy="true">
      <Loader2 size={22} className="text-primary animate-spin mx-auto mb-3" />
      <p className="text-sm text-muted">{label}</p>
    </div>
  );
}

export default function CompanyProfile() {
  const { companyId } = useParams();
  const navigate = useNavigate();

  const [company, setCompany] = useState(null);
  const [companyLoading, setCompanyLoading] = useState(true);
  const [companyError, setCompanyError] = useState('');
  const [roleId, setRoleId] = useState('');
  const [tab, setTab] = useState('overview');

  const [preparation, setPreparation] = useState(null);
  const [prepLoading, setPrepLoading] = useState(false);
  const [prepError, setPrepError] = useState('');
  const [warnings, setWarnings] = useState([]);
  const [prepReloadKey, setPrepReloadKey] = useState(0);
  const [savingItem, setSavingItem] = useState('');
  const [allPreparations, setAllPreparations] = useState([]);

  const [resumes, setResumes] = useState([]);
  const [matches, setMatches] = useState([]);
  const [analyses, setAnalyses] = useState([]);
  const [selectedResume, setSelectedResume] = useState('');
  const [selectedMatch, setSelectedMatch] = useState('');
  const [selectedGap, setSelectedGap] = useState('');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');

  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState('');

  const [questionType, setQuestionType] = useState('all');
  const [questionDifficulty, setQuestionDifficulty] = useState('all');

  const [mockType, setMockType] = useState('technical');
  const [mockDifficulty, setMockDifficulty] = useState('Intermediate');
  const [mockCount, setMockCount] = useState(5);

  useEffect(() => {
    setRoleId('');
    setPreparation(null);
    setWarnings([]);
    setTab('overview');
  }, [companyId]);

  useEffect(() => {
    let active = true;
    setCompanyLoading(true);
    setCompanyError('');
    api
      .get(`/companies/${companyId}`, { params: roleId ? { roleId } : {} })
      .then((res) => {
        if (!active) return;
        const value = res.data.company;
        setCompany(value);
        if (!roleId && value.selectedRoleId) setRoleId(value.selectedRoleId);
      })
      .catch((requestError) => {
        if (!active) return;
        setCompanyError(requestError.message || 'Could not load this company.');
        setCompany(null);
      })
      .finally(() => {
        if (active) setCompanyLoading(false);
      });
    return () => {
      active = false;
    };
  }, [companyId, roleId]);

  useEffect(() => {
    if (!company?.id) return;
    const roleTitle =
      company.roles?.find((entry) => entry.roleId === roleId)?.title || company.roles?.[0]?.title || '';
    saveLastCompany({ companyId: company.slug || company.id, name: company.name, roleId, roleTitle });
  }, [company, roleId]);

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      api.get('/resume/history'),
      api.get('/jobs/matches/history'),
      api.get('/skill-gap/history'),
    ]).then((results) => {
      if (!active) return;
      if (results[0].status === 'fulfilled') setResumes(results[0].value.data.resumes || []);
      if (results[1].status === 'fulfilled') setMatches(results[1].value.data.matches || []);
      if (results[2].status === 'fulfilled') setAnalyses(results[2].value.data.analyses || []);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!company?.id) {
      setAllPreparations([]);
      return undefined;
    }
    let active = true;
    api
      .get('/company-preparation', { params: { companyId: company.id } })
      .then((res) => {
        if (active) setAllPreparations(res.data.preparations || []);
      })
      .catch(() => {
        if (active) setAllPreparations([]);
      });
    return () => {
      active = false;
    };
  }, [company?.id, prepReloadKey]);

  useEffect(() => {
    if (!company?.id || !roleId) {
      setPreparation(null);
      return undefined;
    }
    const summary = allPreparations.find((entry) => entry.roleId === roleId);
    if (!summary) {
      setPreparation(null);
      setPrepError('');
      return undefined;
    }
    let active = true;
    setPrepLoading(true);
    setPrepError('');
    api
      .get(`/company-preparation/${summary.id}`)
      .then((res) => {
        if (active) setPreparation(res.data.preparation);
      })
      .catch((requestError) => {
        if (active) {
          setPreparation(null);
          setPrepError(requestError.message || 'Could not load the preparation workspace.');
        }
      })
      .finally(() => {
        if (active) setPrepLoading(false);
      });
    return () => {
      active = false;
    };
  }, [company?.id, roleId, allPreparations]);

  useEffect(() => {
    if (!company?.id) return undefined;
    let active = true;
    setHistoryLoading(true);
    setHistoryError('');
    api
      .get('/mock-interviews', { params: { companyId: company.id } })
      .then((res) => {
        if (active) setHistory(res.data.interviews || []);
      })
      .catch((requestError) => {
        if (active) {
          setHistory([]);
          setHistoryError(requestError.message || 'Could not load performance history.');
        }
      })
      .finally(() => {
        if (active) setHistoryLoading(false);
      });
    return () => {
      active = false;
    };
  }, [company?.id, tab]);

  const roleChoices = useMemo(() => {
    const base = (company?.roles || []).map((entry) => ({
      roleId: entry.roleId,
      title: entry.title,
      focus: entry.focus,
    }));
    const extra = (company?.roleOptions || [])
      .filter((option) => !base.some((entry) => entry.roleId === option.id))
      .map((option) => ({ roleId: option.id, title: option.title, focus: option.summary }));
    return [...base, ...extra];
  }, [company]);

  const roleTitle =
    roleChoices.find((entry) => entry.roleId === roleId)?.title || roleChoices[0]?.title || '';

  const topicGroups = preparation?.topicGroups || [];
  const rounds = preparation?.interviewRounds || [];
  const filteredQuestions = useMemo(() => {
    const questionBank = preparation?.questionBank || [];
    return questionBank.filter((question) => {
      const matchesType = questionType === 'all' || question.interviewType === questionType;
      const matchesDifficulty = questionDifficulty === 'all' || question.difficulty === questionDifficulty;
      return matchesType && matchesDifficulty;
    });
  }, [preparation, questionType, questionDifficulty]);

  const updateProgress = async (item, itemType, status) => {
    if (!preparation?.id) return;
    setSavingItem(item.id);
    try {
      const res = await api.patch(`/company-preparation/${preparation.id}/progress`, {
        itemId: item.id,
        itemType,
        status,
      });
      setPreparation(res.data.preparation);
      setAllPreparations((current) =>
        current.map((entry) =>
          entry.id === res.data.preparation.id
            ? { ...entry, counts: res.data.preparation.counts }
            : entry
        )
      );
    } catch (requestError) {
      setPrepError(requestError.message || 'Could not save preparation progress.');
    } finally {
      setSavingItem('');
    }
  };

  const createPreparation = async () => {
    if (!company?.id || !roleId) return;
    setCreating(true);
    setCreateError('');
    try {
      const res = await api.post('/company-preparation', {
        companyId: company.id,
        roleId,
        resumeId: selectedResume || undefined,
        jobMatchId: selectedMatch || undefined,
        skillGapAnalysisId: selectedGap || undefined,
      });
      setPreparation(res.data.preparation);
      setWarnings(res.data.warnings || []);
      setPrepReloadKey((value) => value + 1);
      setTab('technical');
    } catch (requestError) {
      setCreateError(requestError.message || 'Could not create the preparation workspace.');
    } finally {
      setCreating(false);
    }
  };

  const deletePreparation = async () => {
    if (!preparation?.id) return;
    const confirmed = window.confirm(
      'Remove this preparation workspace? Saved mock interview reports will be kept.'
    );
    if (!confirmed) return;
    try {
      await api.delete(`/company-preparation/${preparation.id}`);
      setPreparation(null);
      setWarnings([]);
      setPrepReloadKey((value) => value + 1);
      setTab('overview');
    } catch (requestError) {
      setPrepError(requestError.message || 'Could not remove the preparation workspace.');
    }
  };

  const openPreparation = (prep) => {
    setRoleId(prep.roleId);
    setTab('technical');
  };

  const startMock = () => {
    const params = new URLSearchParams();
    if (preparation?.id) params.set('preparationId', preparation.id);
    else {
      params.set('companyId', company.id);
      params.set('roleId', roleId);
    }
    params.set('type', mockType);
    params.set('difficulty', mockDifficulty);
    params.set('count', String(mockCount));
    navigate(`/companies/${company.slug || companyId}/interview?${params.toString()}`);
  };

  const openInterview = (interview) => {
    navigate(`/companies/${company.slug || companyId}/interview?interviewId=${interview.id}`);
  };

  if (companyLoading) {
    return (
      <div className="min-h-screen bg-warm">
        <div className="p-4 sm:p-6 lg:p-8 max-w-[1240px] mx-auto">
          <LoadingBlock label="Loading company profile…" />
        </div>
      </div>
    );
  }

  if (companyError || !company) {
    return (
      <div className="min-h-screen bg-warm flex items-center justify-center p-6">
        <div className="bg-white border border-borderc rounded-[14px] p-8 text-center max-w-md shadow-card">
          <AlertCircle size={28} className="text-error mx-auto mb-3" />
          <h1 className="font-heading text-[18px] font-semibold text-charcoal mb-2">Company unavailable</h1>
          <p className="text-sm text-muted mb-5">{companyError || 'The company could not be found.'}</p>
          <Link
            to="/companies"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-[8px] bg-primary text-white text-sm font-medium"
          >
            <ArrowLeft size={14} /> Back to companies
          </Link>
        </div>
      </div>
    );
  }

  const counts = preparation?.counts;
  const hasPreparation = Boolean(preparation?.id);
  const prepTopics = company.preparationTopics || {};
  const hasPrepTopics = Boolean(
    (prepTopics.importantConcepts || []).length ||
      (prepTopics.topicsToStudy || []).length ||
      (prepTopics.interviewTips || []).length ||
      (prepTopics.resources || []).length
  );

  return (
    <div className="min-h-screen bg-warm">
      <div className="p-4 sm:p-6 lg:p-8 max-w-[1240px] mx-auto space-y-5">
        <Link to="/companies" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-charcoal">
          <ArrowLeft size={14} /> Back to companies
        </Link>

        <div className="bg-white border border-borderc rounded-[14px] p-5 sm:p-6 shadow-card">
          <div className="flex flex-col lg:flex-row lg:items-start gap-4">
            <CompanyLogo company={company} size="lg" />
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <h1 className="font-heading text-[23px] font-bold text-charcoal">{company.name}</h1>
                <Tag className={company.isUserProvided ? 'bg-warning/10 text-warning' : 'bg-sage text-primary'}>
                  {company.isUserProvided ? 'User-provided company' : 'Public overview'}
                </Tag>
                <Tag className="bg-surface text-muted border border-borderc">Rule-based preparation</Tag>
              </div>
              <p className="text-sm text-muted max-w-3xl mb-3">
                {company.overview || company.description}
              </p>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <Building2 size={14} /> {company.industry || 'Company'}
                </span>
                {company.headquarters ? (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin size={14} /> {company.headquarters}
                  </span>
                ) : null}
                {company.website ? (
                  <a
                    href={company.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-primary hover:underline"
                  >
                    <Globe size={14} /> Official website
                  </a>
                ) : null}
                {company.officialCareersUrl ? (
                  <a
                    href={company.officialCareersUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-primary hover:underline"
                  >
                    <ExternalLink size={14} /> Official careers page
                  </a>
                ) : null}
              </div>
            </div>
            <div className="w-full lg:w-[260px] flex-shrink-0">
              <label htmlFor="company-role" className="text-xs font-medium text-muted mb-1 block">
                Preparing for role
              </label>
              <select
                id="company-role"
                value={roleId}
                onChange={(event) => {
                  setRoleId(event.target.value);
                  setWarnings([]);
                }}
                className="w-full px-3 py-2.5 rounded-[8px] bg-surface border border-borderc text-sm text-charcoal"
              >
                {(roleChoices || []).map((entry) => (
                  <option key={entry.roleId} value={entry.roleId}>
                    {entry.title}
                  </option>
                ))}
              </select>
              {hasPreparation && counts ? (
                <div className="mt-3 bg-sage/70 rounded-[10px] p-3">
                  <p className="text-[11px] uppercase tracking-wide text-muted font-semibold">Workspace progress</p>
                  <p className="text-sm text-charcoal font-medium mt-0.5">
                    {counts.completedTopics}/{counts.totalTopics} topics completed
                  </p>
                  <div className="h-1.5 bg-white rounded-full overflow-hidden mt-2" role="progressbar" aria-valuenow={counts.topicCompletionPercent} aria-valuemin={0} aria-valuemax={100} aria-label="Workspace progress">
                    <div
                      className="h-full bg-primary rounded-full"
                      style={{ width: `${counts.topicCompletionPercent}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-muted mt-1">
                    {SOURCE_LABELS[preparation.requirementsSource] || 'Role baseline'}
                  </p>
                </div>
              ) : null}
            </div>
          </div>
        </div>

        {warnings.length ? (
          <div className="bg-warning/10 border border-warning/20 rounded-[12px] p-4">
            <p className="text-sm font-semibold text-charcoal mb-1">Personalisation notes</p>
            <ul className="space-y-1">
              {warnings.map((warning) => (
                <li key={warning} className="text-[12.5px] text-muted flex items-start gap-1.5">
                  <AlertCircle size={13} className="text-warning mt-0.5 flex-shrink-0" /> {warning}
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {prepError ? (
          <div role="alert" className="bg-error/10 border border-error/20 rounded-[12px] p-4 flex items-start gap-2">
            <AlertCircle size={15} className="text-error mt-0.5 flex-shrink-0" />
            <p className="text-[12.5px] text-charcoal flex-1">{prepError}</p>
            <button onClick={() => setPrepReloadKey((value) => value + 1)} className="text-[12px] font-medium text-primary">
              Retry
            </button>
          </div>
        ) : null}

        <div className="bg-white border border-borderc rounded-[14px] p-1.5 shadow-card overflow-x-auto">
          <div className="flex items-center gap-1 min-w-max">
            {TABS.map((entry) => {
              const Icon = entry.icon;
              const active = tab === entry.id;
              return (
                <button
                  key={entry.id}
                  onClick={() => setTab(entry.id)}
                  aria-pressed={active}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-[8px] text-[12.5px] font-medium transition-colors ${
                    active ? 'bg-primary text-white' : 'text-muted hover:bg-surface hover:text-charcoal'
                  }`}
                >
                  <Icon size={14} /> {entry.label}
                </button>
              );
            })}
          </div>
        </div>

        {!hasPreparation && !prepLoading && ['technical', 'rounds', 'questions'].includes(tab) ? (
          <EmptyState
            icon={BookOpen}
            title="Create your preparation workspace"
            description="Generate role topics, interview rounds and a practice question bank from the company overview, the role baseline and any saved resume, job match or skill gap analysis you choose."
            action={
              <button
                onClick={() => setTab('overview')}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-[8px] bg-primary text-white text-sm font-medium hover:bg-secondary transition-colors"
              >
                Go to workspace setup <ArrowRight size={14} />
              </button>
            }
          />
        ) : null}

        {tab === 'overview' ? (
          <div className="space-y-5">
            <SectionCard
              title="Company overview"
              description="Curated from the company's official public website. Not a claim about current hiring."
              icon={Building2}
            >
              <p className="text-sm text-muted leading-relaxed mb-4">{company.overview || company.description}</p>
              <div className="grid sm:grid-cols-2 gap-5">
                <div>
                  <h3 className="text-xs uppercase tracking-wide text-muted font-semibold mb-2">Products & services</h3>
                  <ul className="space-y-1.5">
                    {(company.productsAndServices || []).map((product) => (
                      <li key={product} className="flex items-start gap-2 text-sm text-charcoal">
                        <CheckCircle2 size={14} className="text-success mt-0.5 flex-shrink-0" /> {product}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="text-xs uppercase tracking-wide text-muted font-semibold mb-2">Technology areas</h3>
                  <div className="flex flex-wrap gap-1.5">
                    {(company.technologyAreas || []).map((area) => (
                      <Tag key={area} className="bg-sage text-primary">
                        {area}
                      </Tag>
                    ))}
                  </div>
                </div>
              </div>
            </SectionCard>

            <SectionCard
              title="Hiring information"
              description="Role baseline and preparation context. Current openings and eligibility must be checked on the official careers page."
              icon={ClipboardList}
            >
              <div className="grid lg:grid-cols-2 gap-5">
                <div>
                  <h3 className="text-xs uppercase tracking-wide text-muted font-semibold mb-2">Roles on this profile</h3>
                  <div className="space-y-2">
                    {(company.hiringInformation?.commonRoles || []).map((entry) => (
                      <div key={entry.roleId} className="bg-surface rounded-[8px] p-3">
                        <p className="text-sm font-medium text-charcoal">{entry.title}</p>
                        <p className="text-[12px] text-muted">{entry.focus}</p>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="space-y-4">
                  <div>
                    <h3 className="text-xs uppercase tracking-wide text-muted font-semibold mb-2">
                      Common technical areas
                    </h3>
                    <div className="flex flex-wrap gap-1.5">
                      {(company.hiringInformation?.requiredSkills || []).slice(0, 10).map((skill) => (
                        <Tag key={skill} className="bg-sage text-primary">
                          {skill}
                        </Tag>
                      ))}
                    </div>
                  </div>
                  <div>
                    <h3 className="text-xs uppercase tracking-wide text-muted font-semibold mb-2">
                      Additional preparation areas
                    </h3>
                    <div className="flex flex-wrap gap-1.5">
                      {(company.hiringInformation?.preferredSkills || []).slice(0, 8).map((skill) => (
                        <Tag key={skill} className="bg-surface text-muted border border-borderc">
                          {skill}
                        </Tag>
                      ))}
                    </div>
                  </div>
                  <p className="text-[11px] text-muted">{company.hiringInformation?.sourceNote}</p>
                </div>
              </div>
            </SectionCard>

            {company.hiringInformation?.hasStoredContent ? (
              <SectionCard
                title="Eligibility and selection process"
                description="Company-managed hiring details. Always confirm live eligibility on the official careers page."
                icon={ClipboardList}
              >
                <div className="grid lg:grid-cols-2 gap-5">
                  <div className="space-y-3">
                    {company.hiringInformation?.eligibility ? (
                      <div>
                        <h3 className="text-xs uppercase tracking-wide text-muted font-semibold mb-1">
                          Eligibility
                        </h3>
                        <p className="text-sm text-muted leading-relaxed">
                          {company.hiringInformation.eligibility}
                        </p>
                      </div>
                    ) : null}
                    {(company.hiringInformation?.eligibleBranches || []).length ? (
                      <div>
                        <h3 className="text-xs uppercase tracking-wide text-muted font-semibold mb-1">
                          Eligible branches
                        </h3>
                        <div className="flex flex-wrap gap-1.5">
                          {company.hiringInformation.eligibleBranches.map((branch) => (
                            <Tag key={branch} className="bg-sage text-primary">
                              {branch}
                            </Tag>
                          ))}
                        </div>
                      </div>
                    ) : null}
                    {(company.hiringInformation?.eligibleYears || []).length ? (
                      <div>
                        <h3 className="text-xs uppercase tracking-wide text-muted font-semibold mb-1">
                          Eligible years
                        </h3>
                        <div className="flex flex-wrap gap-1.5">
                          {company.hiringInformation.eligibleYears.map((year) => (
                            <Tag key={year} className="bg-surface text-muted border border-borderc">
                              {year}
                            </Tag>
                          ))}
                        </div>
                      </div>
                    ) : null}
                  </div>
                  <div className="space-y-3">
                    {(company.hiringInformation?.hiringRounds || []).length ? (
                      <div>
                        <h3 className="text-xs uppercase tracking-wide text-muted font-semibold mb-1">
                          Hiring rounds
                        </h3>
                        <ol className="space-y-1.5">
                          {company.hiringInformation.hiringRounds.map((round, index) => (
                            <li key={round} className="text-sm text-charcoal flex items-start gap-2">
                              <span className="w-5 h-5 rounded-full bg-sage text-primary text-[11px] font-semibold flex items-center justify-center flex-shrink-0">
                                {index + 1}
                              </span>
                              {round}
                            </li>
                          ))}
                        </ol>
                      </div>
                    ) : null}
                    {company.hiringInformation?.selectionProcess ? (
                      <div>
                        <h3 className="text-xs uppercase tracking-wide text-muted font-semibold mb-1">
                          Selection process
                        </h3>
                        <p className="text-sm text-muted leading-relaxed whitespace-pre-line">
                          {company.hiringInformation.selectionProcess}
                        </p>
                      </div>
                    ) : null}
                  </div>
                </div>
              </SectionCard>
            ) : null}

            {hasPrepTopics ? (
              <SectionCard
                title="Preparation topics"
                description="Curated concepts, study topics and tips for this company."
                icon={Lightbulb}
              >
                <div className="grid lg:grid-cols-2 gap-5">
                  {(prepTopics.importantConcepts || []).length ? (
                    <div>
                      <h3 className="text-xs uppercase tracking-wide text-muted font-semibold mb-2">
                        Important concepts
                      </h3>
                      <div className="flex flex-wrap gap-1.5">
                        {prepTopics.importantConcepts.map((concept) => (
                          <Tag key={concept} className="bg-sage text-primary">
                            {concept}
                          </Tag>
                        ))}
                      </div>
                    </div>
                  ) : null}
                  {(prepTopics.topicsToStudy || []).length ? (
                    <div>
                      <h3 className="text-xs uppercase tracking-wide text-muted font-semibold mb-2">
                        Topics to study
                      </h3>
                      <ul className="space-y-1.5">
                        {prepTopics.topicsToStudy.map((topic) => (
                          <li key={topic} className="text-sm text-muted flex items-start gap-2">
                            <ChevronRight size={14} className="text-primary mt-0.5 flex-shrink-0" />
                            {topic}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                  {(prepTopics.interviewTips || []).length ? (
                    <div>
                      <h3 className="text-xs uppercase tracking-wide text-muted font-semibold mb-2">
                        Interview tips
                      </h3>
                      <ul className="space-y-1.5">
                        {prepTopics.interviewTips.map((tip) => (
                          <li key={tip} className="text-sm text-muted flex items-start gap-2">
                            <CheckCircle2 size={14} className="text-success mt-0.5 flex-shrink-0" />
                            {tip}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                  {(prepTopics.resources || []).length ? (
                    <div>
                      <h3 className="text-xs uppercase tracking-wide text-muted font-semibold mb-2">
                        Resources
                      </h3>
                      <div className="space-y-1.5">
                        {prepTopics.resources.map((resource) => (
                          <a
                            key={`${resource.label}-${resource.url}`}
                            href={resource.url || '#'}
                            target={resource.url ? '_blank' : undefined}
                            rel={resource.url ? 'noopener noreferrer' : undefined}
                            className="flex items-center justify-between gap-3 bg-surface rounded-[8px] px-3 py-2 text-sm text-charcoal hover:bg-sage transition-colors"
                          >
                            <span>{resource.label || resource.url}</span>
                            {resource.url ? (
                              <ExternalLink size={13} className="text-muted flex-shrink-0" />
                            ) : null}
                          </a>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </div>
              </SectionCard>
            ) : null}

            <SectionCard
              title="Sources and verification"
              description="Public information used for this profile. Interview guidance is separated from company facts."
              icon={FileText}
            >
              <div className="space-y-2">
                {(company.sources || []).map((source) => (
                  <a
                    key={`${source.label}-${source.url}`}
                    href={source.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between gap-3 bg-surface rounded-[8px] px-3 py-2 text-sm text-charcoal hover:bg-sage transition-colors"
                  >
                    <span>{source.label}</span>
                    <ExternalLink size={13} className="text-muted flex-shrink-0" />
                  </a>
                ))}
              </div>
              <p className="text-[11px] text-muted mt-3">{company.limitationNote}</p>
            </SectionCard>

            {!hasPreparation ? (
              <SectionCard
                title="Create the preparation workspace"
                description="Optional: reuse an existing resume, saved job match or skill gap analysis. Those records are read only and are never overwritten."
                icon={Target}
              >
                <div className="grid md:grid-cols-3 gap-3">
                  <div>
                    <label htmlFor="prep-resume" className="text-xs font-medium text-muted mb-1 block">
                      Saved resume
                    </label>
                    <select
                      id="prep-resume"
                      value={selectedResume}
                      onChange={(event) => setSelectedResume(event.target.value)}
                      className="w-full px-3 py-2.5 rounded-[8px] bg-surface border border-borderc text-sm text-charcoal"
                    >
                      <option value="">Use most recent (if any)</option>
                      {resumes.map((resume) => (
                        <option key={resume.id} value={resume.id}>
                          {resume.originalFileName || 'Resume'} · {formatDate(resume.createdAt)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="prep-match" className="text-xs font-medium text-muted mb-1 block">
                      Saved job match
                    </label>
                    <select
                      id="prep-match"
                      value={selectedMatch}
                      onChange={(event) => setSelectedMatch(event.target.value)}
                      className="w-full px-3 py-2.5 rounded-[8px] bg-surface border border-borderc text-sm text-charcoal"
                    >
                      <option value="">No job match</option>
                      {matches.map((match) => (
                        <option key={match.id} value={match.id}>
                          {match.jobTitle || 'Job match'}
                          {match.companyName ? ` · ${match.companyName}` : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="prep-gap" className="text-xs font-medium text-muted mb-1 block">
                      Saved skill gap analysis
                    </label>
                    <select
                      id="prep-gap"
                      value={selectedGap}
                      onChange={(event) => setSelectedGap(event.target.value)}
                      className="w-full px-3 py-2.5 rounded-[8px] bg-surface border border-borderc text-sm text-charcoal"
                    >
                      <option value="">No skill gap analysis</option>
                      {analyses.map((analysis) => (
                        <option key={analysis.id} value={analysis.id}>
                          {analysis.targetRole || 'Analysis'} · {formatDate(analysis.createdAt)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                {!resumes.length && !matches.length && !analyses.length ? (
                  <p className="text-[12px] text-muted mt-3">
                    No saved resume, job match or skill gap analysis was found. The workspace will still work from the
                    company and role baseline.
                  </p>
                ) : null}
                {createError ? (
                  <p className="text-[12.5px] text-error mt-3 flex items-start gap-1.5">
                    <AlertCircle size={14} className="mt-0.5 flex-shrink-0" /> {createError}
                  </p>
                ) : null}
                <button
                  onClick={createPreparation}
                  disabled={creating || !roleId}
                  className="mt-4 inline-flex items-center gap-2 px-4 py-2.5 rounded-[8px] bg-primary text-white text-sm font-medium hover:bg-secondary transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {creating ? <Loader2 size={15} className="animate-spin" /> : <Play size={15} />}
                  {creating ? 'Building workspace…' : `Build ${roleTitle} preparation`}
                </button>
              </SectionCard>
            ) : null}
          </div>
        ) : null}

        {tab === 'role' ? (
          <div className="space-y-5">
            <SectionCard
              title={`Role expectations: ${roleTitle}`}
              description={company.interviewInformation?.roleSpecificGuidance}
              icon={Target}
            >
              <div className="grid lg:grid-cols-2 gap-5">
                <div>
                  <h3 className="text-xs uppercase tracking-wide text-muted font-semibold mb-2">Technical focus</h3>
                  <div className="flex flex-wrap gap-1.5">
                    {(company.interviewInformation?.technicalTopics || []).map((topic) => (
                      <Tag key={topic} className="bg-sage text-primary">
                        {topic}
                      </Tag>
                    ))}
                  </div>
                </div>
                <div>
                  <h3 className="text-xs uppercase tracking-wide text-muted font-semibold mb-2">
                    Skills baseline for this company profile
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {(company.hiringInformation?.requiredSkills || []).slice(0, 12).map((skill) => (
                      <Tag key={skill} className="bg-surface text-muted border border-borderc">
                        {skill}
                      </Tag>
                    ))}
                  </div>
                </div>
              </div>
            </SectionCard>

            <div className="grid md:grid-cols-2 gap-5">
              <SectionCard title="HR preparation" icon={Lightbulb}>
                <ul className="space-y-2">
                  {(company.interviewInformation?.hrPreparation || []).map((item) => (
                    <li key={item} className="text-sm text-muted flex items-start gap-2">
                      <ChevronRight size={14} className="text-primary mt-0.5 flex-shrink-0" /> {item}
                    </li>
                  ))}
                </ul>
              </SectionCard>
              <SectionCard title="Behavioural preparation" icon={Lightbulb}>
                <ul className="space-y-2">
                  {(company.interviewInformation?.behavioralPreparation || []).map((item) => (
                    <li key={item} className="text-sm text-muted flex items-start gap-2">
                      <ChevronRight size={14} className="text-primary mt-0.5 flex-shrink-0" /> {item}
                    </li>
                  ))}
                </ul>
              </SectionCard>
            </div>

            <SectionCard
              title="General interview guidance"
              description="These are common preparation categories, not a confirmed company process."
              icon={ClipboardList}
            >
              <p className="text-sm text-muted mb-3">{company.interviewInformation?.codingExpectations}</p>
              <p className="text-[11px] text-muted">{company.interviewInformation?.sourceNote}</p>
            </SectionCard>
          </div>
        ) : null}

        {tab === 'technical' && hasPreparation ? (
          <div className="space-y-5">
            <div className="bg-sage/70 border border-borderc rounded-[12px] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-charcoal">
                  {counts?.completedTopics || 0} of {counts?.totalTopics || 0} topics completed
                </p>
                <p className="text-[12px] text-muted">
                  {SOURCE_LABELS[preparation.requirementsSource]} · {preparation.aiGenerated ? 'AI generated' : 'Rule-based, deterministic'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setTab('mock')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[8px] bg-primary text-white text-[12px] font-medium hover:bg-secondary"
                >
                  <Mic size={13} /> Practise now
                </button>
                <button
                  onClick={deletePreparation}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[8px] border border-borderc text-error text-[12px] font-medium hover:bg-white"
                >
                  <Trash2 size={13} /> Remove
                </button>
              </div>
            </div>

            {prepLoading ? <LoadingBlock label="Loading preparation topics…" /> : null}

            {topicGroups.map((group) => (
              <SectionCard
                key={group.category}
                title={group.category}
                description={`${group.topics.length} topic${group.topics.length === 1 ? '' : 's'} in this group`}
                icon={BookOpen}
              >
                <div className="space-y-3">
                  {group.topics.map((topic) => (
                    <div key={topic.id} className="border border-borderc rounded-[10px] p-4">
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 mb-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-semibold text-charcoal">{topic.name}</h3>
                          <Tag className={IMPORTANCE_STYLES[topic.importance] || 'bg-surface text-muted'}>
                            {topic.importance} importance
                          </Tag>
                          {topic.companyContext ? (
                            <Tag className="bg-sage text-primary">Company context</Tag>
                          ) : null}
                        </div>
                        <StatusControl
                          value={topic.status}
                          saving={savingItem === topic.id}
                          onChange={(status) => updateProgress(topic, 'topic', status)}
                        />
                      </div>
                      <p className="text-[12.5px] text-muted mb-2">{topic.explanation}</p>
                      <div className="flex flex-wrap gap-1.5 mb-2">
                        {(topic.keyConcepts || []).map((concept) => (
                          <Tag key={concept} className="bg-surface text-muted border border-borderc">
                            {concept}
                          </Tag>
                        ))}
                      </div>
                      {topic.exampleQuestions?.length ? (
                        <div className="mt-2">
                          <p className="text-[11px] uppercase tracking-wide text-muted font-semibold mb-1">
                            Example questions
                          </p>
                          <ul className="space-y-1">
                            {topic.exampleQuestions.map((question) => (
                              <li key={question} className="text-[12px] text-charcoal flex items-start gap-1.5">
                                <ChevronRight size={12} className="text-primary mt-0.5 flex-shrink-0" /> {question}
                              </li>
                            ))}
                          </ul>
                        </div>
                      ) : null}
                      {topic.practiceActivity ? (
                        <div className="mt-2 bg-sage/60 rounded-[8px] p-2.5">
                          <p className="text-[11px] font-semibold text-charcoal mb-0.5">Practice activity</p>
                          <p className="text-[12px] text-muted">{topic.practiceActivity}</p>
                        </div>
                      ) : null}
                    </div>
                  ))}
                </div>
              </SectionCard>
            ))}
            <p className="text-[11px] text-muted">{preparation.limitationNote}</p>
          </div>
        ) : null}

        {tab === 'rounds' && hasPreparation ? (
          <div className="space-y-5">
            {rounds.map((round) => (
              <SectionCard
                key={round.id}
                title={round.title}
                description={round.purpose}
                icon={ClipboardList}
                action={
                  <StatusControl
                    value={round.status}
                    saving={savingItem === round.id}
                    onChange={(status) => updateProgress(round, 'round', status)}
                  />
                }
              >
                <div className="grid lg:grid-cols-2 gap-5">
                  <div>
                    <h3 className="text-xs uppercase tracking-wide text-muted font-semibold mb-2">Skills assessed</h3>
                    <div className="flex flex-wrap gap-1.5">
                      {(round.skillsEvaluated || []).map((skill) => (
                        <Tag key={skill} className="bg-sage text-primary">
                          {skill}
                        </Tag>
                      ))}
                    </div>
                    {round.topics?.length ? (
                      <div className="mt-3">
                        <h3 className="text-xs uppercase tracking-wide text-muted font-semibold mb-2">
                          Relevant topics
                        </h3>
                        <div className="flex flex-wrap gap-1.5">
                          {round.topics.slice(0, 8).map((topic) => (
                            <Tag key={topic} className="bg-surface text-muted border border-borderc">
                              {topic}
                            </Tag>
                          ))}
                        </div>
                      </div>
                    ) : null}
                  </div>
                  <div>
                    <h3 className="text-xs uppercase tracking-wide text-muted font-semibold mb-2">Preparation tips</h3>
                    <ul className="space-y-1.5">
                      {(round.preparationTips || []).map((tip) => (
                        <li key={tip} className="text-[12.5px] text-muted flex items-start gap-1.5">
                          <CheckCircle2 size={13} className="text-success mt-0.5 flex-shrink-0" /> {tip}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
                {round.exampleQuestions?.length ? (
                  <div className="mt-3">
                    <h3 className="text-xs uppercase tracking-wide text-muted font-semibold mb-1.5">
                      Example practice questions
                    </h3>
                    <ul className="space-y-1">
                      {round.exampleQuestions.map((question) => (
                        <li key={question} className="text-[12px] text-charcoal flex items-start gap-1.5">
                          <ChevronRight size={12} className="text-primary mt-0.5 flex-shrink-0" /> {question}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
                <p className="text-[11px] text-muted mt-3">{round.source}</p>
              </SectionCard>
            ))}
            <p className="text-[11px] text-muted">{preparation.limitationNote}</p>
          </div>
        ) : null}

        {tab === 'questions' && hasPreparation ? (
          <div className="space-y-5">
            <div className="bg-white border border-borderc rounded-[14px] p-4 shadow-card flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="flex items-center gap-2 text-sm text-muted">
                <ListChecks size={16} className="text-primary" />
                {filteredQuestions.length} practice question{filteredQuestions.length === 1 ? '' : 's'}
              </div>
              <div className="flex flex-wrap gap-2 sm:ml-auto">
                <select
                  value={questionType}
                  onChange={(event) => setQuestionType(event.target.value)}
                  className="px-3 py-2 rounded-[8px] bg-surface border border-borderc text-[12px] text-charcoal"
                  aria-label="Filter questions by type"
                >
                  <option value="all">All types</option>
                  {INTERVIEW_TYPES.map((type) => (
                    <option key={type.id} value={type.id}>
                      {type.label}
                    </option>
                  ))}
                </select>
                <select
                  value={questionDifficulty}
                  onChange={(event) => setQuestionDifficulty(event.target.value)}
                  className="px-3 py-2 rounded-[8px] bg-surface border border-borderc text-[12px] text-charcoal"
                  aria-label="Filter questions by difficulty"
                >
                  <option value="all">All difficulties</option>
                  {DIFFICULTIES.map((difficulty) => (
                    <option key={difficulty} value={difficulty}>
                      {difficulty}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-3">
              {filteredQuestions.map((question, index) => (
                <div key={question.id} className="bg-white border border-borderc rounded-[14px] p-4 sm:p-5 shadow-card">
                  <div className="flex flex-wrap items-center gap-1.5 mb-2">
                    <Tag className="bg-sage text-primary">{question.category}</Tag>
                    <Tag className="bg-surface text-muted border border-borderc">{question.difficulty}</Tag>
                    <Tag className="bg-surface text-muted border border-borderc">
                      {interviewTypeLabel(question.interviewType)}
                    </Tag>
                    <span className="text-[11px] text-muted ml-auto">#{index + 1}</span>
                  </div>
                  <h3 className="text-sm font-semibold text-charcoal mb-1.5">{question.question}</h3>
                  <p className="text-[12px] text-muted mb-2">Evaluates: {question.evaluates}</p>
                  {question.hint ? (
                    <p className="text-[12px] text-muted bg-sage/60 rounded-[8px] p-2.5 mb-2">
                      <span className="font-semibold text-charcoal">Hint:</span> {question.hint}
                    </p>
                  ) : null}
                  {question.answer ? (
                    <div className="text-[12px] text-muted bg-sage/60 rounded-[8px] p-2.5 mb-2">
                      <p className="font-semibold text-charcoal mb-1">Answer guidance</p>
                      <p className="whitespace-pre-line">{question.answer}</p>
                    </div>
                  ) : null}
                  {question.expectedConcepts?.length ? (
                    <div>
                      <p className="text-[11px] uppercase tracking-wide text-muted font-semibold mb-1">
                        Concept checklist (study aid)
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {question.expectedConcepts.map((concept) => (
                          <Tag key={concept} className="bg-surface text-muted border border-borderc">
                            {concept}
                          </Tag>
                        ))}
                      </div>
                    </div>
                  ) : null}
                  <p className="text-[10.5px] text-muted mt-2">Source: {question.source}</p>
                </div>
              ))}
            </div>
            {!filteredQuestions.length ? (
              <EmptyState
                icon={ListChecks}
                title="No questions match these filters"
                description="Try a different interview type or difficulty."
                action={
                  <button
                    onClick={() => {
                      setQuestionType('all');
                      setQuestionDifficulty('all');
                    }}
                    className="px-4 py-2 rounded-[8px] bg-primary text-white text-sm font-medium"
                  >
                    Clear filters
                  </button>
                }
              />
            ) : null}
            <p className="text-[11px] text-muted">
              Practice questions combine role-baseline prompts with any company-curated questions managed by the
              CareerX team. They are preparation guidance, not guaranteed to be asked in a live interview.
            </p>
          </div>
        ) : null}

        {tab === 'mock' ? (
          <div className="grid lg:grid-cols-[minmax(0,1fr)_320px] gap-5 items-start">
            <SectionCard
              title="Start a mock interview"
              description="Questions are presented one at a time. Expected concepts and feedback appear only after you submit an answer."
              icon={Mic}
            >
              <div className="space-y-4">
                <div>
                  <p className="text-xs font-medium text-muted mb-2">Interview type</p>
                  <div className="grid sm:grid-cols-2 gap-2">
                    {INTERVIEW_TYPES.map((type) => (
                      <label
                        key={type.id}
                        className={`flex items-start gap-2 p-2.5 rounded-[8px] border cursor-pointer transition-colors ${
                          mockType === type.id ? 'border-primary bg-sage' : 'border-borderc hover:bg-surface'
                        }`}
                      >
                        <input
                          type="radio"
                          name="mock-type"
                          value={type.id}
                          checked={mockType === type.id}
                          onChange={() => setMockType(type.id)}
                          className="mt-0.5 accent-[#244B35]"
                        />
                        <span>
                          <span className="block text-sm font-medium text-charcoal">{type.label}</span>
                          <span className="block text-[11px] text-muted">{type.description}</span>
                        </span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="mock-difficulty" className="text-xs font-medium text-muted mb-1 block">
                      Difficulty
                    </label>
                    <select
                      id="mock-difficulty"
                      value={mockDifficulty}
                      onChange={(event) => setMockDifficulty(event.target.value)}
                      className="w-full px-3 py-2.5 rounded-[8px] bg-surface border border-borderc text-sm text-charcoal"
                    >
                      {DIFFICULTIES.map((difficulty) => (
                        <option key={difficulty} value={difficulty}>
                          {difficulty}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="mock-count" className="text-xs font-medium text-muted mb-1 block">
                      Questions
                    </label>
                    <select
                      id="mock-count"
                      value={mockCount}
                      onChange={(event) => setMockCount(Number(event.target.value))}
                      className="w-full px-3 py-2.5 rounded-[8px] bg-surface border border-borderc text-sm text-charcoal"
                    >
                      {[3, 5, 8, 10].map((count) => (
                        <option key={count} value={count}>
                          {count}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {!hasPreparation ? (
                  <p className="text-[12px] text-warning bg-warning/10 rounded-[8px] p-2.5">
                    You can start without a saved workspace, but creating one first adds company context and any
                    resume, job match or skill gap personalisation you selected.
                  </p>
                ) : null}

                <button
                  onClick={startMock}
                  disabled={!roleId}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[8px] bg-primary text-white text-sm font-medium hover:bg-secondary transition-colors disabled:opacity-40"
                >
                  <Play size={15} /> Start {interviewTypeLabel(mockType)} interview
                </button>
              </div>
            </SectionCard>

            <aside className="space-y-4">
              <div className="bg-sage rounded-[14px] p-4">
                <div className="flex items-center gap-2 mb-1.5">
                  <Lightbulb size={15} className="text-primary" />
                  <p className="text-sm font-semibold text-charcoal">How feedback works</p>
                </div>
                <p className="text-[12px] text-muted leading-relaxed">
                  Each answer is checked with a deterministic rule-based engine for relevance, concept coverage,
                  examples, structure and clarity. Behavioural answers also receive a STAR structure check. This is
                  not semantic AI evaluation.
                </p>
              </div>
              <div className="bg-white border border-borderc rounded-[14px] p-4 shadow-card">
                <div className="flex items-center gap-2 mb-1.5">
                  <History size={15} className="text-primary" />
                  <p className="text-sm font-semibold text-charcoal">Saved history</p>
                </div>
                <p className="text-[12px] text-muted">
                  {history.length} mock interview{history.length === 1 ? '' : 's'} for {company.name}. Completed
                  reports can be reopened but not edited.
                </p>
                <button
                  onClick={() => setTab('history')}
                  className="mt-2 text-[12px] font-medium text-primary hover:underline"
                >
                  Open performance history
                </button>
              </div>
            </aside>
          </div>
        ) : null}

        {tab === 'history' ? (
          <div className="space-y-5">
            <SectionCard
              title="Mock interview performance history"
              description="Saved automatically. Completed results are read-only."
              icon={History}
              action={
                <button
                  onClick={() => setTab('mock')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[8px] bg-primary text-white text-[12px] font-medium hover:bg-secondary"
                >
                  <Mic size={13} /> New mock interview
                </button>
              }
            >
              {historyLoading ? (
                <div className="py-6 text-center">
                  <Loader2 size={20} className="text-primary animate-spin mx-auto mb-2" />
                  <p className="text-sm text-muted">Loading performance history…</p>
                </div>
              ) : historyError ? (
                <p className="text-sm text-error">{historyError}</p>
              ) : history.length ? (
                <div className="space-y-2">
                  {history.map((interview) => (
                    <div
                      key={interview.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border border-borderc rounded-[10px] p-3"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="text-sm font-medium text-charcoal">
                            {interviewTypeLabel(interview.interviewType)} · {interview.targetRole}
                          </p>
                          <Tag
                            className={
                              interview.status === 'completed'
                                ? 'bg-success/10 text-success'
                                : 'bg-warning/10 text-warning'
                            }
                          >
                            {interview.status === 'completed' ? 'Completed' : 'In progress'}
                          </Tag>
                          <Tag className="bg-surface text-muted border border-borderc">{interview.difficulty}</Tag>
                        </div>
                        <p className="text-[11.5px] text-muted mt-1">
                          {formatDate(interview.completedAt || interview.startedAt)} · {interview.answeredCount}/
                          {interview.questionCount} answered
                          {interview.status === 'completed' && interview.overallScore != null
                            ? ` · Score ${interview.overallScore}/100`
                            : ''}
                        </p>
                      </div>
                      <button
                        onClick={() => openInterview(interview)}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-[8px] border border-borderc text-[12px] font-medium text-charcoal hover:bg-surface flex-shrink-0"
                      >
                        {interview.status === 'completed' ? 'Open report' : 'Continue'}
                        <ArrowRight size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-6">
                  <Mic size={22} className="text-muted mx-auto mb-2" />
                  <p className="text-sm text-muted">No mock interviews for this company yet.</p>
                  <button
                    onClick={() => setTab('mock')}
                    className="mt-2 text-[12px] font-medium text-primary hover:underline"
                  >
                    Start your first mock interview
                  </button>
                </div>
              )}
            </SectionCard>

            <SectionCard
              title="Saved preparation workspaces"
              description="Reopen a workspace for any role on this company."
              icon={BookOpen}
            >
              {allPreparations.length ? (
                <div className="space-y-2">
                  {allPreparations.map((prep) => (
                    <div
                      key={prep.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border border-borderc rounded-[10px] p-3"
                    >
                      <div>
                        <p className="text-sm font-medium text-charcoal">{prep.targetRole}</p>
                        <p className="text-[11.5px] text-muted">
                          {SOURCE_LABELS[prep.requirementsSource] || 'Role baseline'} ·{' '}
                          {prep.counts?.completedTopics || 0}/{prep.counts?.totalTopics || 0} topics completed ·{' '}
                          {formatDate(prep.updatedAt || prep.createdAt)}
                        </p>
                      </div>
                      <button
                        onClick={() => openPreparation(prep)}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-[8px] border border-borderc text-[12px] font-medium text-charcoal hover:bg-surface flex-shrink-0"
                      >
                        Open workspace <ArrowRight size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted">No preparation workspace has been created for this company yet.</p>
              )}
            </SectionCard>
          </div>
        ) : null}

        <p className="text-[11px] text-muted pb-2">
          {company.limitationNote}
        </p>
      </div>
    </div>
  );
}
