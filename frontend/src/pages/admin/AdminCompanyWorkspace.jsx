import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  Briefcase,
  Building2,
  ChevronLeft,
  ChevronRight,
  Edit,
  Loader2,
  Plus,
  RefreshCw,
  Save,
  Search,
  Sparkles,
  Trash2,
  Upload,
  Wrench,
  X,
} from 'lucide-react';
import api from '../../services/api';

const ROLE_OPTIONS = [
  { id: 'software-engineer', title: 'Software Engineer' },
  { id: 'data-scientist', title: 'Data Scientist' },
  { id: 'product-manager', title: 'Product Manager' },
  { id: 'devops-engineer', title: 'DevOps Engineer' },
  { id: 'frontend-developer', title: 'Frontend Developer' },
  { id: 'backend-developer', title: 'Backend Developer' },
  { id: 'fullstack-developer', title: 'Full Stack Developer' },
  { id: 'mobile-developer', title: 'Mobile Developer' },
  { id: 'qa-engineer', title: 'QA Engineer' },
  { id: 'security-engineer', title: 'Security Engineer' },
  { id: 'ml-engineer', title: 'ML Engineer' },
  { id: 'engineering-manager', title: 'Engineering Manager' },
];

const CATEGORIES = ['Technical', 'Coding', 'Aptitude', 'HR'];
const DIFFICULTIES = ['Beginner', 'Intermediate', 'Advanced'];

const TABS = [
  { id: 'basic', label: 'Basic Information', icon: Building2 },
  { id: 'hiring', label: 'Hiring Information', icon: Briefcase },
  { id: 'skills', label: 'Required Skills', icon: Wrench },
  { id: 'questions', label: 'Interview Question Bank', icon: BookOpen },
  { id: 'preparation', label: 'Preparation Topics', icon: Sparkles },
];

const EMPTY_FORM = {
  name: '',
  logoInitials: '',
  logoColor: '#244B35',
  industry: '',
  website: '',
  location: '',
  description: '',
  overview: '',
  productsAndServices: '',
  technologyAreas: '',
  officialCareersUrl: '',
  roles: [{ roleId: '', title: '', focus: '' }],
  eligibility: '',
  eligibleBranches: '',
  eligibleYears: '',
  hiringRounds: '',
  selectionProcess: '',
  programmingLanguages: '',
  technicalSkills: '',
  coreSubjects: '',
  toolsAndTechnologies: '',
  importantConcepts: '',
  topicsToStudy: '',
  interviewTips: '',
  resources: [{ label: '', url: '' }],
};

const EMPTY_QUESTION = {
  question: '',
  category: 'Technical',
  round: '',
  difficulty: 'Intermediate',
  answer: '',
  expectedConcepts: '',
};

const toList = (value) =>
  [...new Set(String(value || '').split(/[\n,;|]+/).map((item) => item.trim()).filter(Boolean))];

const joinList = (value) => (Array.isArray(value) ? value.join(', ') : '');

const formFromCompany = (company) => ({
  name: company.name || '',
  logoInitials: company.logo?.initials || '',
  logoColor: company.logo?.color || '#244B35',
  industry: company.industry || '',
  website: company.website || '',
  location: company.location || company.headquarters || '',
  description: company.description || '',
  overview: company.overview || '',
  productsAndServices: joinList(company.productsAndServices),
  technologyAreas: joinList(company.technologyAreas),
  officialCareersUrl: company.officialCareersUrl || '',
  roles:
    company.roles && company.roles.length
      ? company.roles.map((role) => ({
          roleId: role.roleId || '',
          title: role.title || '',
          focus: role.focus || '',
        }))
      : [{ roleId: '', title: '', focus: '' }],
  eligibility: company.hiringInformation?.eligibility || '',
  eligibleBranches: joinList(company.hiringInformation?.eligibleBranches),
  eligibleYears: joinList(company.hiringInformation?.eligibleYears),
  hiringRounds: joinList(company.hiringInformation?.hiringRounds),
  selectionProcess: company.hiringInformation?.selectionProcess || '',
  programmingLanguages: joinList(company.requiredSkills?.programmingLanguages),
  technicalSkills: joinList(company.requiredSkills?.technicalSkills),
  coreSubjects: joinList(company.requiredSkills?.coreSubjects),
  toolsAndTechnologies: joinList(company.requiredSkills?.toolsAndTechnologies),
  importantConcepts: joinList(company.preparationTopics?.importantConcepts),
  topicsToStudy: joinList(company.preparationTopics?.topicsToStudy),
  interviewTips: joinList(company.preparationTopics?.interviewTips),
  resources:
    company.preparationTopics?.resources?.length
      ? company.preparationTopics.resources.map((entry) => ({
          label: entry.label || '',
          url: entry.url || '',
        }))
      : [{ label: '', url: '' }],
});

export default function AdminCompanyWorkspace() {
  const { companyId } = useParams();
  const navigate = useNavigate();

  const [company, setCompany] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('basic');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [saveMessage, setSaveMessage] = useState('');

  const loadCompany = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const { data } = await api.get(`/admin/companies/${companyId}`);
      setCompany(data.company);
      setForm(formFromCompany(data.company));
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load this company.');
    } finally {
      setLoading(false);
    }
  }, [companyId]);

  useEffect(() => {
    loadCompany();
  }, [loadCompany]);

  const update = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setSaveMessage('');
  };

  const updateRole = (index, field, value) => {
    setForm((current) => ({
      ...current,
      roles: current.roles.map((role, roleIndex) =>
        roleIndex === index ? { ...role, [field]: value } : role
      ),
    }));
  };

  const addRole = () =>
    setForm((current) => ({
      ...current,
      roles: [...current.roles, { roleId: '', title: '', focus: '' }],
    }));

  const removeRole = (index) => {
    setForm((current) => ({
      ...current,
      roles:
        current.roles.length <= 1
          ? current.roles
          : current.roles.filter((_, roleIndex) => roleIndex !== index),
    }));
  };

  const updateResource = (index, field, value) => {
    setForm((current) => ({
      ...current,
      resources: current.resources.map((entry, resourceIndex) =>
        resourceIndex === index ? { ...entry, [field]: value } : entry
      ),
    }));
  };

  const addResource = () =>
    setForm((current) => ({ ...current, resources: [...current.resources, { label: '', url: '' }] }));

  const removeResource = (index) =>
    setForm((current) => ({
      ...current,
      resources:
        current.resources.length <= 1
          ? current.resources
          : current.resources.filter((_, resourceIndex) => resourceIndex !== index),
    }));

  const buildPayload = () => ({
    name: form.name.trim(),
    logo: { initials: form.logoInitials.trim(), color: form.logoColor },
    industry: form.industry.trim(),
    website: form.website.trim(),
    location: form.location.trim(),
    description: form.description.trim(),
    overview: form.overview.trim() || form.description.trim(),
    productsAndServices: toList(form.productsAndServices),
    technologyAreas: toList(form.technologyAreas),
    officialCareersUrl: form.officialCareersUrl.trim(),
    roles: form.roles
      .filter((role) => role.roleId)
      .map((role) => ({
        roleId: role.roleId,
        title: role.title || role.roleId,
        focus: role.focus.trim(),
      })),
    hiringInformation: {
      eligibility: form.eligibility.trim(),
      eligibleBranches: toList(form.eligibleBranches),
      eligibleYears: toList(form.eligibleYears),
      hiringRounds: toList(form.hiringRounds),
      selectionProcess: form.selectionProcess.trim(),
    },
    requiredSkills: {
      programmingLanguages: toList(form.programmingLanguages),
      technicalSkills: toList(form.technicalSkills),
      coreSubjects: toList(form.coreSubjects),
      toolsAndTechnologies: toList(form.toolsAndTechnologies),
    },
    preparationTopics: {
      importantConcepts: toList(form.importantConcepts),
      topicsToStudy: toList(form.topicsToStudy),
      interviewTips: toList(form.interviewTips),
      resources: form.resources.filter((entry) => entry.label.trim() || entry.url.trim()),
    },
  });

  const handleSave = async (event) => {
    event?.preventDefault?.();
    if (!form.name.trim()) {
      setSaveError('Company name is required.');
      return;
    }
    if (!form.roles.some((role) => role.roleId)) {
      setSaveError('Select at least one hiring role.');
      return;
    }
    try {
      setSaving(true);
      setSaveError('');
      setSaveMessage('');
      const payload = buildPayload();
      const { data } = await api.put(`/admin/companies/${companyId}`, payload);
      setCompany((current) => ({
        ...current,
        ...data.company,
        logo: payload.logo,
        location: payload.location,
        headquarters: payload.location,
        hiringInformation: payload.hiringInformation,
        requiredSkills: payload.requiredSkills,
        preparationTopics: payload.preparationTopics,
      }));
      setSaveMessage('Changes saved to MongoDB.');
    } catch (err) {
      setSaveError(err.response?.data?.message || 'Could not save changes.');
    } finally {
      setSaving(false);
    }
  };

  const handleQuestionCount = useCallback((count) => {
    setCompany((current) =>
      current && current.questionCount !== count ? { ...current, questionCount: count } : current
    );
  }, []);

  const toggleActive = async () => {
    if (!company) return;
    const action = company.isActive ? 'Deactivate' : 'Activate';
    if (!window.confirm(`${action} "${company.name}"?`)) return;
    try {
      const { data } = await api.patch(`/admin/companies/${companyId}/deactivate`);
      setCompany((current) => ({ ...current, ...data.company }));
      setSaveMessage(data.message || 'Status updated.');
    } catch (err) {
      alert(err.response?.data?.message || 'Could not update status.');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-warm p-4 sm:p-6 lg:p-8">
        <div className="max-w-[1200px] mx-auto bg-white border border-borderc rounded-[14px] p-10 text-center shadow-card">
          <Loader2 size={26} className="animate-spin text-primary mx-auto mb-3" />
          <p className="text-sm text-muted">Loading company workspace…</p>
        </div>
      </div>
    );
  }

  if (error || !company) {
    return (
      <div className="min-h-screen bg-warm p-4 sm:p-6 lg:p-8">
        <div className="max-w-[720px] mx-auto bg-white border border-borderc rounded-[14px] p-10 text-center shadow-card">
          <AlertCircle size={26} className="text-error mx-auto mb-3" />
          <h1 className="font-heading text-[18px] font-semibold text-charcoal mb-2">
            Company unavailable
          </h1>
          <p className="text-sm text-muted mb-5">{error || 'The company could not be found.'}</p>
          <button
            onClick={loadCompany}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[8px] bg-primary text-white text-sm font-medium hover:bg-secondary"
          >
            <RefreshCw size={14} /> Try again
          </button>
        </div>
      </div>
    );
  }

  const saveBar = (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-t border-borderc pt-4 mt-5">
      <div>
        {saveError ? (
          <p className="text-sm text-error flex items-center gap-1.5">
            <AlertCircle size={14} /> {saveError}
          </p>
        ) : null}
        {saveMessage ? <p className="text-sm text-success">{saveMessage}</p> : null}
        {!saveError && !saveMessage ? (
          <p className="text-[12px] text-muted">Saved directly to the company record in MongoDB.</p>
        ) : null}
      </div>
      <button
        type="submit"
        disabled={saving}
        className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-[8px] bg-primary text-white text-sm font-medium hover:bg-secondary transition-colors disabled:opacity-50"
      >
        {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
        {saving ? 'Saving…' : 'Save changes'}
      </button>
    </div>
  );

  return (
    <div className="min-h-screen bg-warm">
      <div className="p-4 sm:p-6 lg:p-8 max-w-[1200px] mx-auto space-y-5">
        <Link
          to="/admin/companies"
          className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-charcoal"
        >
          <ArrowLeft size={14} /> Back to company management
        </Link>

        <div className="bg-white border border-borderc rounded-[14px] p-5 sm:p-6 shadow-card">
          <div className="flex flex-col lg:flex-row lg:items-start gap-4">
            <div
              className="w-16 h-16 rounded-[14px] flex items-center justify-center font-heading font-bold text-white flex-shrink-0 text-lg"
              style={{ backgroundColor: form.logoColor || '#244B35' }}
              aria-hidden="true"
            >
              {(form.logoInitials || form.name || 'CO').slice(0, 3).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <h1 className="font-heading text-[23px] font-bold text-charcoal">{company.name}</h1>
                <span
                  className={`px-2 py-0.5 text-xs font-medium rounded-full ${
                    company.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'
                  }`}
                >
                  {company.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>
              <p className="text-sm text-muted max-w-3xl">
                {company.description || 'Manage every company fact, hiring detail and interview question.'}
              </p>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[12px] text-muted mt-2">
                <span>{company.industry || 'No industry'}</span>
                <span>{company.location || 'No location'}</span>
                <span>{company.questionCount || 0} interview questions</span>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={toggleActive}
                className="px-3 py-2 rounded-[8px] border border-borderc text-sm font-medium text-charcoal hover:bg-surface transition-colors"
              >
                {company.isActive ? 'Deactivate' : 'Activate'}
              </button>
              <button
                onClick={() => navigate('/admin/companies')}
                className="px-3 py-2 rounded-[8px] border border-borderc text-sm font-medium text-charcoal hover:bg-surface transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        </div>

        <div className="bg-white border border-borderc rounded-[14px] p-1.5 shadow-card overflow-x-auto">
          <div className="flex items-center gap-1 min-w-max">
            {TABS.map((entry) => {
              const Icon = entry.icon;
              const active = tab === entry.id;
              return (
                <button
                  key={entry.id}
                  onClick={() => {
                    setTab(entry.id);
                    setSaveError('');
                    setSaveMessage('');
                  }}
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

        {tab === 'basic' ? (
          <form onSubmit={handleSave} className="bg-white border border-borderc rounded-[14px] p-5 sm:p-6 shadow-card space-y-4">
            <div>
              <h2 className="font-heading text-[17px] font-semibold text-charcoal">Basic information</h2>
              <p className="text-[12.5px] text-muted">Company identity shown to students in Company Intelligence.</p>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Company name" required className="sm:col-span-2">
                <input value={form.name} onChange={(e) => update('name', e.target.value)} className={inputClass} placeholder="e.g., Microsoft" />
              </Field>
              <Field label="Logo initials">
                <input value={form.logoInitials} onChange={(e) => update('logoInitials', e.target.value.slice(0, 3))} className={inputClass} placeholder="MS" maxLength={3} />
              </Field>
              <Field label="Logo colour">
                <div className="flex items-center gap-2">
                  <input type="color" value={form.logoColor || '#244B35'} onChange={(e) => update('logoColor', e.target.value)} className="h-10 w-12 rounded-[8px] border border-borderc bg-white p-1" />
                  <input value={form.logoColor} onChange={(e) => update('logoColor', e.target.value)} className={inputClass} placeholder="#244B35" />
                </div>
              </Field>
              <Field label="Industry">
                <input value={form.industry} onChange={(e) => update('industry', e.target.value)} className={inputClass} placeholder="e.g., Technology" />
              </Field>
              <Field label="Location">
                <input value={form.location} onChange={(e) => update('location', e.target.value)} className={inputClass} placeholder="e.g., Redmond, WA, USA" />
              </Field>
              <Field label="Website">
                <input type="url" value={form.website} onChange={(e) => update('website', e.target.value)} className={inputClass} placeholder="https://example.com" />
              </Field>
              <Field label="Careers URL">
                <input type="url" value={form.officialCareersUrl} onChange={(e) => update('officialCareersUrl', e.target.value)} className={inputClass} placeholder="https://careers.example.com" />
              </Field>
              <Field label="Description" required className="sm:col-span-2">
                <textarea rows={3} value={form.description} onChange={(e) => update('description', e.target.value)} className={`${inputClass} resize-none`} placeholder="Short company summary for students." />
              </Field>
              <Field label="Detailed overview" className="sm:col-span-2">
                <textarea rows={3} value={form.overview} onChange={(e) => update('overview', e.target.value)} className={`${inputClass} resize-none`} placeholder="Longer overview, culture and public information." />
              </Field>
              <Field label="Products & services" className="sm:col-span-2" hint="Comma, semicolon or newline separated.">
                <textarea rows={2} value={form.productsAndServices} onChange={(e) => update('productsAndServices', e.target.value)} className={`${inputClass} resize-none`} placeholder="Azure, Office 365, Windows, Surface" />
              </Field>
              <Field label="Technology areas" className="sm:col-span-2" hint="Comma, semicolon or newline separated.">
                <textarea rows={2} value={form.technologyAreas} onChange={(e) => update('technologyAreas', e.target.value)} className={`${inputClass} resize-none`} placeholder="Cloud Computing, AI/ML, Distributed Systems" />
              </Field>
            </div>

            <div className="border-t border-borderc pt-4">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h3 className="text-sm font-semibold text-charcoal">Hiring roles</h3>
                  <p className="text-[12px] text-muted">At least one role is required.</p>
                </div>
                <button type="button" onClick={addRole} className="text-sm text-primary hover:underline">
                  + Add role
                </button>
              </div>
              <div className="space-y-3">
                {form.roles.map((role, index) => (
                  <div key={index} className="grid sm:grid-cols-[1fr_1fr_1fr_auto] gap-3 items-end bg-surface/60 rounded-[10px] p-3">
                    <Field label="Role">
                      <select value={role.roleId} onChange={(e) => updateRole(index, 'roleId', e.target.value)} className={inputClass}>
                        <option value="">Select a role</option>
                        {ROLE_OPTIONS.map((option) => (
                          <option key={option.id} value={option.id}>{option.title}</option>
                        ))}
                      </select>
                    </Field>
                    <Field label="Custom title">
                      <input value={role.title} onChange={(e) => updateRole(index, 'title', e.target.value)} className={inputClass} placeholder="Optional" />
                    </Field>
                    <Field label="Focus">
                      <input value={role.focus} onChange={(e) => updateRole(index, 'focus', e.target.value)} className={inputClass} placeholder="Role focus" />
                    </Field>
                    <button type="button" onClick={() => removeRole(index)} disabled={form.roles.length <= 1} className="p-2.5 rounded-lg text-muted hover:text-error hover:bg-error/10 disabled:opacity-30" aria-label="Remove role">
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {saveBar}
          </form>
        ) : null}

        {tab === 'hiring' ? (
          <form onSubmit={handleSave} className="bg-white border border-borderc rounded-[14px] p-5 sm:p-6 shadow-card space-y-4">
            <div>
              <h2 className="font-heading text-[17px] font-semibold text-charcoal">Hiring information</h2>
              <p className="text-[12.5px] text-muted">Eligibility and selection details shown to students. Keep claims factual.</p>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Eligibility" className="sm:col-span-2" hint="Degrees, experience or eligibility notes.">
                <textarea rows={3} value={form.eligibility} onChange={(e) => update('eligibility', e.target.value)} className={`${inputClass} resize-none`} placeholder="e.g., Final-year B.Tech / B.E. students in Computer Science or related branches." />
              </Field>
              <Field label="Eligible branches" hint="Comma, semicolon or newline separated.">
                <textarea rows={2} value={form.eligibleBranches} onChange={(e) => update('eligibleBranches', e.target.value)} className={`${inputClass} resize-none`} placeholder="CSE, IT, ECE" />
              </Field>
              <Field label="Eligible years" hint="Comma, semicolon or newline separated.">
                <textarea rows={2} value={form.eligibleYears} onChange={(e) => update('eligibleYears', e.target.value)} className={`${inputClass} resize-none`} placeholder="2026, 2027" />
              </Field>
              <Field label="Hiring rounds" className="sm:col-span-2" hint="One round per line or comma separated.">
                <textarea rows={3} value={form.hiringRounds} onChange={(e) => update('hiringRounds', e.target.value)} className={`${inputClass} resize-none`} placeholder="Online assessment, Coding round, Technical interview, HR interview" />
              </Field>
              <Field label="Selection process" className="sm:col-span-2">
                <textarea rows={4} value={form.selectionProcess} onChange={(e) => update('selectionProcess', e.target.value)} className={`${inputClass} resize-none`} placeholder="Describe the selection process and what each stage evaluates." />
              </Field>
            </div>
            {saveBar}
          </form>
        ) : null}

        {tab === 'skills' ? (
          <form onSubmit={handleSave} className="bg-white border border-borderc rounded-[14px] p-5 sm:p-6 shadow-card space-y-4">
            <div>
              <h2 className="font-heading text-[17px] font-semibold text-charcoal">Required skills</h2>
              <p className="text-[12.5px] text-muted">Skill groups surfaced in the student Company Intelligence and preparation views.</p>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Programming languages" hint="Comma or newline separated.">
                <textarea rows={3} value={form.programmingLanguages} onChange={(e) => update('programmingLanguages', e.target.value)} className={`${inputClass} resize-none`} placeholder="Java, Python, C++, JavaScript" />
              </Field>
              <Field label="Technical skills" hint="Comma or newline separated.">
                <textarea rows={3} value={form.technicalSkills} onChange={(e) => update('technicalSkills', e.target.value)} className={`${inputClass} resize-none`} placeholder="Data Structures, Algorithms, System Design" />
              </Field>
              <Field label="Core subjects" hint="Comma or newline separated.">
                <textarea rows={3} value={form.coreSubjects} onChange={(e) => update('coreSubjects', e.target.value)} className={`${inputClass} resize-none`} placeholder="DBMS, Operating Systems, Computer Networks" />
              </Field>
              <Field label="Tools & technologies" hint="Comma or newline separated.">
                <textarea rows={3} value={form.toolsAndTechnologies} onChange={(e) => update('toolsAndTechnologies', e.target.value)} className={`${inputClass} resize-none`} placeholder="Git, Docker, AWS, React" />
              </Field>
            </div>
            {saveBar}
          </form>
        ) : null}

        {tab === 'questions' ? (
          <QuestionBank companyId={companyId} company={company} onCountChange={handleQuestionCount} />
        ) : null}

        {tab === 'preparation' ? (
          <form onSubmit={handleSave} className="bg-white border border-borderc rounded-[14px] p-5 sm:p-6 shadow-card space-y-4">
            <div>
              <h2 className="font-heading text-[17px] font-semibold text-charcoal">Preparation topics</h2>
              <p className="text-[12.5px] text-muted">Concepts, study topics, interview tips and resources for students.</p>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Important concepts" hint="Comma or newline separated.">
                <textarea rows={4} value={form.importantConcepts} onChange={(e) => update('importantConcepts', e.target.value)} className={`${inputClass} resize-none`} placeholder="Time complexity, Normalisation, Indexing" />
              </Field>
              <Field label="Topics to study" hint="Comma or newline separated.">
                <textarea rows={4} value={form.topicsToStudy} onChange={(e) => update('topicsToStudy', e.target.value)} className={`${inputClass} resize-none`} placeholder="Arrays, Trees, Dynamic Programming" />
              </Field>
              <Field label="Interview tips" className="sm:col-span-2" hint="One tip per line or comma separated.">
                <textarea rows={4} value={form.interviewTips} onChange={(e) => update('interviewTips', e.target.value)} className={`${inputClass} resize-none`} placeholder="Explain your approach before coding. Discuss trade-offs. Ask clarifying questions." />
              </Field>
            </div>

            <div className="border-t border-borderc pt-4">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h3 className="text-sm font-semibold text-charcoal">Resources</h3>
                  <p className="text-[12px] text-muted">Optional links to official study material.</p>
                </div>
                <button type="button" onClick={addResource} className="text-sm text-primary hover:underline">
                  + Add resource
                </button>
              </div>
              <div className="space-y-3">
                {form.resources.map((resource, index) => (
                  <div key={index} className="grid sm:grid-cols-[1fr_1.4fr_auto] gap-3 items-end bg-surface/60 rounded-[10px] p-3">
                    <Field label="Label">
                      <input value={resource.label} onChange={(e) => updateResource(index, 'label', e.target.value)} className={inputClass} placeholder="e.g., Official careers page" />
                    </Field>
                    <Field label="URL">
                      <input type="url" value={resource.url} onChange={(e) => updateResource(index, 'url', e.target.value)} className={inputClass} placeholder="https://..." />
                    </Field>
                    <button type="button" onClick={() => removeResource(index)} disabled={form.resources.length <= 1} className="p-2.5 rounded-lg text-muted hover:text-error hover:bg-error/10 disabled:opacity-30" aria-label="Remove resource">
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
            {saveBar}
          </form>
        ) : null}
      </div>
    </div>
  );
}

const inputClass =
  'w-full px-3.5 py-2.5 rounded-[8px] bg-white border border-borderc focus:outline-none focus:ring-2 focus:ring-primary text-sm text-charcoal placeholder-muted';

function Field({ label, children, className = '', hint = '', required = false }) {
  return (
    <div className={className}>
      <label className="block text-sm font-medium text-charcoal mb-1.5">
        {label} {required ? <span className="text-error">*</span> : null}
      </label>
      {children}
      {hint ? <p className="mt-1 text-[11px] text-muted">{hint}</p> : null}
    </div>
  );
}

function QuestionBank({ companyId, company, onCountChange }) {
  const [questions, setQuestions] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 0 });
  const [filters, setFilters] = useState({ search: '', category: 'all', difficulty: 'all', round: 'all' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState(null);
  const [questionForm, setQuestionForm] = useState(EMPTY_QUESTION);
  const [questionError, setQuestionError] = useState('');
  const [savingQuestion, setSavingQuestion] = useState(false);

  const [importOpen, setImportOpen] = useState(false);
  const [csvText, setCsvText] = useState('');
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState(null);
  const [importError, setImportError] = useState('');

  const roundOptions = [...new Set([...(company?.hiringInformation?.hiringRounds || [])])];

  const fetchQuestions = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const { data } = await api.get(`/admin/companies/${companyId}/questions`, {
        params: {
          search: filters.search || undefined,
          category: filters.category,
          difficulty: filters.difficulty,
          round: filters.round,
          page: pagination.page,
          limit: pagination.limit,
        },
      });
      setQuestions(data.questions || []);
      setPagination((current) => ({ ...current, ...(data.pagination || {}) }));
      onCountChange?.(data.pagination?.total || 0);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load questions.');
    } finally {
      setLoading(false);
    }
  }, [companyId, filters, pagination.page, pagination.limit, onCountChange]);

  useEffect(() => {
    fetchQuestions();
  }, [fetchQuestions, reloadKey]);

  const applyFilter = (field, value) => {
    setFilters((current) => ({ ...current, [field]: value }));
    setPagination((current) => ({ ...current, page: 1 }));
  };

  const openAdd = () => {
    setEditingQuestion(null);
    setQuestionForm(EMPTY_QUESTION);
    setQuestionError('');
    setModalOpen(true);
  };

  const openEdit = (question) => {
    setEditingQuestion(question);
    setQuestionForm({
      question: question.question || '',
      category: question.category || 'Technical',
      round: question.round || '',
      difficulty: question.difficulty || 'Intermediate',
      answer: question.answer || '',
      expectedConcepts: joinList(question.expectedConcepts),
    });
    setQuestionError('');
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingQuestion(null);
    setQuestionForm(EMPTY_QUESTION);
    setQuestionError('');
  };

  const saveQuestion = async (event) => {
    event.preventDefault();
    if (!questionForm.question.trim()) {
      setQuestionError('Question text is required.');
      return;
    }
    const payload = {
      question: questionForm.question.trim(),
      category: questionForm.category,
      round: questionForm.round.trim(),
      difficulty: questionForm.difficulty,
      answer: questionForm.answer,
      expectedConcepts: toList(questionForm.expectedConcepts),
    };
    try {
      setSavingQuestion(true);
      setQuestionError('');
      if (editingQuestion) {
        await api.put(`/admin/companies/${companyId}/questions/${editingQuestion.id}`, payload);
      } else {
        await api.post(`/admin/companies/${companyId}/questions`, payload);
      }
      closeModal();
      setReloadKey((value) => value + 1);
    } catch (err) {
      setQuestionError(err.response?.data?.message || 'Could not save the question.');
    } finally {
      setSavingQuestion(false);
    }
  };

  const deleteQuestion = async (question) => {
    if (!window.confirm('Delete this question? This cannot be undone.')) return;
    try {
      await api.delete(`/admin/companies/${companyId}/questions/${question.id}`);
      setReloadKey((value) => value + 1);
    } catch (err) {
      alert(err.response?.data?.message || 'Could not delete the question.');
    }
  };

  const readCsvFile = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setCsvText(String(reader.result || ''));
    reader.readAsText(file);
  };

  const runImport = async () => {
    if (!csvText.trim()) {
      setImportError('Paste CSV content or choose a CSV file first.');
      return;
    }
    try {
      setImporting(true);
      setImportError('');
      setImportResult(null);
      const { data } = await api.post(`/admin/companies/${companyId}/questions/import`, { csv: csvText });
      setImportResult(data);
      setReloadKey((value) => value + 1);
    } catch (err) {
      setImportError(err.response?.data?.message || 'Could not import questions.');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border border-borderc rounded-[14px] p-5 sm:p-6 shadow-card">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 mb-4">
          <div>
            <h2 className="font-heading text-[17px] font-semibold text-charcoal">Interview question bank</h2>
            <p className="text-[12.5px] text-muted">
              {pagination.total} question{pagination.total === 1 ? '' : 's'} linked to {company.name}. Active students see these in interview preparation.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button onClick={() => { setImportOpen(true); setImportResult(null); setImportError(''); }} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[8px] border border-borderc text-sm font-medium text-charcoal hover:bg-surface">
              <Upload size={14} /> Import CSV
            </button>
            <button onClick={openAdd} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[8px] bg-primary text-white text-sm font-medium hover:bg-secondary">
              <Plus size={14} /> Add question
            </button>
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_150px_150px_150px_auto]">
          <div className="flex items-center gap-2 bg-surface border border-borderc rounded-[8px] px-3 py-2.5">
            <Search size={16} className="text-muted flex-shrink-0" />
            <input value={filters.search} onChange={(e) => applyFilter('search', e.target.value)} placeholder="Search questions, answers or concepts" className="bg-transparent outline-none text-sm text-charcoal placeholder-muted w-full" aria-label="Search questions" />
          </div>
          <select value={filters.category} onChange={(e) => applyFilter('category', e.target.value)} className="px-3 py-2.5 rounded-[8px] bg-surface border border-borderc text-sm text-charcoal" aria-label="Filter by category">
            <option value="all">All categories</option>
            {CATEGORIES.map((category) => <option key={category} value={category}>{category}</option>)}
          </select>
          <select value={filters.difficulty} onChange={(e) => applyFilter('difficulty', e.target.value)} className="px-3 py-2.5 rounded-[8px] bg-surface border border-borderc text-sm text-charcoal" aria-label="Filter by difficulty">
            <option value="all">All difficulties</option>
            {DIFFICULTIES.map((difficulty) => <option key={difficulty} value={difficulty}>{difficulty}</option>)}
          </select>
          <select value={filters.round} onChange={(e) => applyFilter('round', e.target.value)} className="px-3 py-2.5 rounded-[8px] bg-surface border border-borderc text-sm text-charcoal" aria-label="Filter by round">
            <option value="all">All rounds</option>
            {roundOptions.map((round) => <option key={round} value={round}>{round}</option>)}
          </select>
          <button onClick={() => setReloadKey((value) => value + 1)} disabled={loading} className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-[8px] border border-borderc text-sm font-medium text-charcoal hover:bg-surface disabled:opacity-40">
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
          </button>
        </div>
      </div>

      {loading ? (
        <div className="bg-white border border-borderc rounded-[14px] p-8 text-center shadow-card">
          <Loader2 size={22} className="animate-spin text-primary mx-auto mb-2" />
          <p className="text-sm text-muted">Loading questions…</p>
        </div>
      ) : error ? (
        <div className="bg-white border border-borderc rounded-[14px] p-8 text-center shadow-card">
          <AlertCircle size={22} className="text-error mx-auto mb-2" />
          <p className="text-sm text-muted mb-3">{error}</p>
          <button onClick={() => setReloadKey((value) => value + 1)} className="px-4 py-2 rounded-[8px] bg-primary text-white text-sm font-medium">Retry</button>
        </div>
      ) : questions.length ? (
        <div className="space-y-3">
          {questions.map((question) => (
            <div key={question.id} className="bg-white border border-borderc rounded-[14px] p-4 sm:p-5 shadow-card">
              <div className="flex flex-wrap items-center gap-1.5 mb-2">
                <span className="px-2 py-0.5 rounded-full bg-sage text-primary text-[11px] font-medium">{question.category}</span>
                <span className="px-2 py-0.5 rounded-full bg-surface border border-borderc text-[11px] text-muted">{question.difficulty}</span>
                {question.round ? <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[11px] font-medium">{question.round}</span> : null}
                <div className="flex items-center gap-1 ml-auto">
                  <button onClick={() => openEdit(question)} className="p-1.5 rounded-lg text-muted hover:text-primary hover:bg-primary/10" aria-label="Edit question" title="Edit">
                    <Edit size={14} />
                  </button>
                  <button onClick={() => deleteQuestion(question)} className="p-1.5 rounded-lg text-muted hover:text-error hover:bg-error/10" aria-label="Delete question" title="Delete">
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
              <h3 className="text-sm font-semibold text-charcoal mb-1.5">{question.question}</h3>
              {question.answer ? (
                <p className="text-[12.5px] text-muted whitespace-pre-line line-clamp-3">{question.answer}</p>
              ) : null}
              {question.expectedConcepts?.length ? (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {question.expectedConcepts.map((concept) => (
                    <span key={concept} className="px-2 py-0.5 rounded-full bg-surface border border-borderc text-[10.5px] text-muted">{concept}</span>
                  ))}
                </div>
              ) : null}
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white border border-borderc rounded-[14px] p-10 text-center shadow-card">
          <BookOpen size={22} className="text-primary mx-auto mb-2" />
          <h3 className="font-heading text-[16px] font-semibold text-charcoal mb-1">No questions yet</h3>
          <p className="text-sm text-muted mb-4">Add questions individually or import a CSV file.</p>
          <button onClick={openAdd} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[8px] bg-primary text-white text-sm font-medium">
            <Plus size={14} /> Add the first question
          </button>
        </div>
      )}

      {pagination.totalPages > 1 ? (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white border border-borderc rounded-[14px] p-3 shadow-card">
          <p className="text-[12px] text-muted">
            Page {pagination.page} of {pagination.totalPages} · {pagination.total} total
          </p>
          <div className="flex items-center gap-2">
            <button onClick={() => setPagination((current) => ({ ...current, page: Math.max(1, current.page - 1) }))} disabled={pagination.page <= 1} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-[8px] border border-borderc text-[12px] text-charcoal hover:bg-surface disabled:opacity-40">
              <ChevronLeft size={13} /> Previous
            </button>
            <button onClick={() => setPagination((current) => ({ ...current, page: Math.min(current.totalPages, current.page + 1) }))} disabled={pagination.page >= pagination.totalPages} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-[8px] border border-borderc text-[12px] text-charcoal hover:bg-surface disabled:opacity-40">
              Next <ChevronRight size={13} />
            </button>
          </div>
        </div>
      ) : null}

      {modalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={closeModal} role="dialog" aria-modal="true" aria-labelledby="question-modal-title">
          <div className="bg-white rounded-[16px] w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-xl" onClick={(event) => event.stopPropagation()}>
            <div className="sticky top-0 bg-white border-b border-borderc p-4 flex items-center justify-between">
              <h2 id="question-modal-title" className="font-heading text-[18px] font-semibold text-charcoal">
                {editingQuestion ? 'Edit question' : 'Add question'}
              </h2>
              <button onClick={closeModal} className="p-2 rounded-lg text-muted hover:text-charcoal hover:bg-surface" aria-label="Close">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={saveQuestion} className="p-4 space-y-4">
              {questionError ? <div className="bg-error/10 border border-error rounded-lg p-3 text-error text-sm" role="alert">{questionError}</div> : null}
              <Field label="Question" required>
                <textarea rows={3} value={questionForm.question} onChange={(e) => setQuestionForm((current) => ({ ...current, question: e.target.value }))} className={`${inputClass} resize-none`} placeholder="Enter the interview question." />
              </Field>
              <div className="grid sm:grid-cols-3 gap-4">
                <Field label="Category">
                  <select value={questionForm.category} onChange={(e) => setQuestionForm((current) => ({ ...current, category: e.target.value }))} className={inputClass}>
                    {CATEGORIES.map((category) => <option key={category} value={category}>{category}</option>)}
                  </select>
                </Field>
                <Field label="Round">
                  <input list="question-round-options" value={questionForm.round} onChange={(e) => setQuestionForm((current) => ({ ...current, round: e.target.value }))} className={inputClass} placeholder="e.g., Technical interview" />
                  <datalist id="question-round-options">
                    {roundOptions.map((round) => <option key={round} value={round} />)}
                  </datalist>
                </Field>
                <Field label="Difficulty">
                  <select value={questionForm.difficulty} onChange={(e) => setQuestionForm((current) => ({ ...current, difficulty: e.target.value }))} className={inputClass}>
                    {DIFFICULTIES.map((difficulty) => <option key={difficulty} value={difficulty}>{difficulty}</option>)}
                  </select>
                </Field>
              </div>
              <Field label="Answer / explanation">
                <textarea rows={4} value={questionForm.answer} onChange={(e) => setQuestionForm((current) => ({ ...current, answer: e.target.value }))} className={`${inputClass} resize-none`} placeholder="Model answer or explanation shown to students." />
              </Field>
              <Field label="Expected concepts" hint="Comma, semicolon or newline separated.">
                <input value={questionForm.expectedConcepts} onChange={(e) => setQuestionForm((current) => ({ ...current, expectedConcepts: e.target.value }))} className={inputClass} placeholder="concept one, concept two" />
              </Field>
              <div className="flex justify-end gap-3 border-t border-borderc pt-4">
                <button type="button" onClick={closeModal} className="px-4 py-2.5 rounded-[8px] border border-borderc text-sm font-medium text-charcoal hover:bg-surface">Cancel</button>
                <button type="submit" disabled={savingQuestion} className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-[8px] bg-primary text-white text-sm font-medium hover:bg-secondary disabled:opacity-50">
                  {savingQuestion ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                  {savingQuestion ? 'Saving…' : editingQuestion ? 'Update question' : 'Add question'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {importOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={() => setImportOpen(false)} role="dialog" aria-modal="true" aria-labelledby="import-modal-title">
          <div className="bg-white rounded-[16px] w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-xl" onClick={(event) => event.stopPropagation()}>
            <div className="sticky top-0 bg-white border-b border-borderc p-4 flex items-center justify-between">
              <h2 id="import-modal-title" className="font-heading text-[18px] font-semibold text-charcoal">Import questions from CSV</h2>
              <button onClick={() => setImportOpen(false)} className="p-2 rounded-lg text-muted hover:text-charcoal hover:bg-surface" aria-label="Close">
                <X size={20} />
              </button>
            </div>
            <div className="p-4 space-y-4">
              <div className="bg-surface border border-borderc rounded-[10px] p-3">
                <p className="text-[12px] text-charcoal font-medium mb-1">Supported columns</p>
                <p className="text-[11.5px] text-muted">
                  question, category, round, difficulty, answer, expectedConcepts. Category must be Technical, Coding, Aptitude or HR. Difficulty must be Beginner, Intermediate or Advanced.
                </p>
                <p className="text-[11px] text-muted mt-1">expectedConcepts can be separated with | or ; inside a quoted cell.</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-charcoal mb-1.5">Upload CSV file</label>
                <input type="file" accept=".csv,text/csv" onChange={readCsvFile} className="block w-full text-sm text-muted file:mr-3 file:px-3 file:py-2 file:rounded-[8px] file:border-0 file:bg-primary file:text-white file:text-sm file:font-medium hover:file:bg-secondary" />
              </div>
              <div>
                <label className="block text-sm font-medium text-charcoal mb-1.5">Or paste CSV content</label>
                <textarea rows={8} value={csvText} onChange={(e) => setCsvText(e.target.value)} className={`${inputClass} resize-none font-mono text-[12px]`} placeholder={'question,category,round,difficulty,answer,expectedConcepts\n"What is a deadlock?","Technical","Technical interview","Intermediate","A deadlock is ...","deadlock|mutual exclusion"'} />
              </div>
              {importError ? <p className="text-sm text-error flex items-center gap-1.5"><AlertCircle size={14} /> {importError}</p> : null}
              {importResult ? (
                <div className="bg-sage/70 border border-borderc rounded-[10px] p-3 space-y-1">
                  <p className="text-sm font-semibold text-charcoal">Import complete</p>
                  <p className="text-[12px] text-muted">
                    {importResult.imported} imported · {importResult.skipped} skipped · {importResult.failed || 0} invalid rows
                  </p>
                  {importResult.errors?.length ? (
                    <ul className="list-disc pl-4 space-y-0.5">
                      {importResult.errors.slice(0, 5).map((entry) => <li key={entry} className="text-[11px] text-error">{entry}</li>)}
                    </ul>
                  ) : null}
                </div>
              ) : null}
              <div className="flex justify-end gap-3 border-t border-borderc pt-4">
                <button type="button" onClick={() => setImportOpen(false)} className="px-4 py-2.5 rounded-[8px] border border-borderc text-sm font-medium text-charcoal hover:bg-surface">Close</button>
                <button type="button" onClick={runImport} disabled={importing} className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-[8px] bg-primary text-white text-sm font-medium hover:bg-secondary disabled:opacity-50">
                  {importing ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                  {importing ? 'Importing…' : 'Import questions'}
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
