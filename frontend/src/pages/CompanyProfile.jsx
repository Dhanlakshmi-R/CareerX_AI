import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Globe,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  BookOpen,
  ClipboardList,
  Lightbulb,
  Users,
  Target,
  Building2,
  Play,
} from 'lucide-react';
import CompanyLogo from '../components/company/CompanyLogo';
import DemoBadge from '../components/ui/DemoBadge';
import {
  getCompanyById,
  getRole,
  getPreparationTopics,
  saveLastCompany,
  buildInterviewQuestions,
} from '../data/companyIntelligence';

const interviewTypes = [
  { id: 'technical', label: 'Technical Interview', description: 'Fundamentals, coding and role-specific questions.' },
  { id: 'hr', label: 'HR Interview', description: 'Behavioural, motivation and company-fit questions.' },
  { id: 'mock', label: 'Company-Specific Mock', description: 'Mixed technical and HR simulation for this company.' },
];

export default function CompanyProfile() {
  const { companyId } = useParams();
  const navigate = useNavigate();
  const company = getCompanyById(companyId);

  const [roleId, setRoleId] = useState(company?.roles?.[0]?.id || '');
  const [type, setType] = useState('technical');
  const [difficulty, setDifficulty] = useState('Intermediate');
  const [count, setCount] = useState(5);

  const role = useMemo(() => getRole(company, roleId), [company, roleId]);
  const topics = useMemo(() => getPreparationTopics(company, roleId), [company, roleId]);

  useEffect(() => {
    if (company) {
      saveLastCompany({ companyId: company.id, name: company.name, roleId, roleTitle: role?.title });
    }
  }, [company, roleId, role]);

  if (!company) {
    return (
      <div className="min-h-screen bg-[#F4F6F3] flex items-center justify-center p-6">
        <div className="bg-white border border-borderc rounded-[14px] p-8 text-center max-w-md shadow-card">
          <Building2 size={28} className="text-muted mx-auto mb-3" />
          <h1 className="font-heading text-[18px] font-semibold text-charcoal mb-2">Company not found</h1>
          <p className="text-sm text-muted mb-5">The company you selected is not available in the demo data.</p>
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

  const startInterview = () => {
    const params = new URLSearchParams({ role: roleId, type, difficulty, count: String(count) });
    navigate(`/companies/${company.id}/interview?${params.toString()}`);
  };

  const skillGapLink = `/skill-gap?company=${company.id}&role=${roleId}`;

  return (
    <div className="min-h-screen bg-[#F4F6F3]">
      <div className="p-4 sm:p-6 lg:p-8 max-w-[1240px] mx-auto space-y-6">
        <Link to="/companies" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-charcoal">
          <ArrowLeft size={14} /> Back to companies
        </Link>

        {/* Company header */}
        <div className="bg-white border border-borderc rounded-[14px] p-5 sm:p-6 shadow-card">
          <div className="flex flex-col lg:flex-row lg:items-start gap-4">
            <CompanyLogo company={company} size="lg" />
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <h1 className="font-heading text-[24px] font-bold text-charcoal">
                  {company.name} – Company Intelligence
                </h1>
                <DemoBadge>Sample information</DemoBadge>
              </div>
              <p className="text-sm text-muted mb-3 max-w-3xl">{company.overview}</p>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <Building2 size={14} /> {company.industry}
                </span>
                {company.website && (
                  <a
                    href={company.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-primary hover:underline"
                  >
                    <Globe size={14} /> Official website
                  </a>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5 mt-4">
                {company.roles.map((entry) => {
                  const resolved = getRole(company, entry.id);
                  return (
                    <span key={entry.id} className="px-2.5 py-1 rounded-full bg-sage text-primary text-[12px] font-medium">
                      {resolved?.title}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>
          <p className="mt-4 pt-4 border-t border-borderc text-[12px] text-muted">
            Demo notice: hiring process and experience information below is illustrative sample content, not
            verified or official company data.
          </p>
        </div>

        <div className="grid lg:grid-cols-[minmax(0,1fr)_340px] gap-6 items-start">
          {/* Main content */}
          <div className="space-y-6">
            {/* Overview */}
            <section className="bg-white border border-borderc rounded-[14px] p-5 sm:p-6 shadow-card">
              <h2 className="font-heading text-[17px] font-semibold text-charcoal mb-3 flex items-center gap-2">
                <Building2 size={17} className="text-primary" /> Company overview
              </h2>
              <p className="text-sm text-muted leading-relaxed mb-4">{company.description}</p>
              <div className="grid sm:grid-cols-2 gap-5">
                <div>
                  <h3 className="text-xs uppercase tracking-wide text-muted font-semibold mb-2">Products & services</h3>
                  <ul className="space-y-1.5">
                    {company.products.map((product) => (
                      <li key={product} className="flex items-start gap-2 text-sm text-charcoal">
                        <CheckCircle2 size={14} className="text-success mt-0.5 flex-shrink-0" /> {product}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="text-xs uppercase tracking-wide text-muted font-semibold mb-2">Key business areas</h3>
                  <ul className="space-y-1.5">
                    {company.businessAreas.map((area) => (
                      <li key={area} className="flex items-start gap-2 text-sm text-charcoal">
                        <CheckCircle2 size={14} className="text-success mt-0.5 flex-shrink-0" /> {area}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>

            {/* Skills */}
            <section className="bg-white border border-borderc rounded-[14px] p-5 sm:p-6 shadow-card">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
                <h2 className="font-heading text-[17px] font-semibold text-charcoal flex items-center gap-2">
                  <Target size={17} className="text-primary" /> Technical skills & requirements
                </h2>
                <select
                  value={roleId}
                  onChange={(event) => setRoleId(event.target.value)}
                  className="px-3 py-2 rounded-[8px] bg-surface border border-borderc text-sm text-charcoal"
                  aria-label="Select job role"
                >
                  {company.roles.map((entry) => (
                    <option key={entry.id} value={entry.id}>
                      {getRole(company, entry.id)?.title}
                    </option>
                  ))}
                </select>
              </div>
              <p className="text-sm text-muted mb-4">
                Skills commonly expected for <span className="text-charcoal font-medium">{role?.title}</span> at{' '}
                {company.name}. Sample role requirements for demo purposes.
              </p>
              <div className="flex flex-wrap gap-2">
                {role?.skills.map((skill) => (
                  <span key={skill} className="px-3 py-1.5 rounded-full bg-sage text-primary text-[12px] font-medium">
                    {skill}
                  </span>
                ))}
              </div>
              <Link
                to={skillGapLink}
                className="inline-flex items-center gap-1.5 mt-4 text-sm font-medium text-primary hover:underline"
              >
                Analyse your skill gap for this role <ArrowRight size={14} />
              </Link>
            </section>

            {/* Hiring process */}
            <section className="bg-white border border-borderc rounded-[14px] p-5 sm:p-6 shadow-card">
              <h2 className="font-heading text-[17px] font-semibold text-charcoal mb-4 flex items-center gap-2">
                <ClipboardList size={17} className="text-primary" /> Hiring process & patterns
              </h2>
              <ol className="space-y-3">
                {company.hiringProcess.map((step, index) => (
                  <li key={step.title} className="flex gap-3">
                    <span className="w-7 h-7 rounded-full bg-sage text-primary text-xs font-semibold flex items-center justify-center flex-shrink-0">
                      {index + 1}
                    </span>
                    <div>
                      <p className="text-sm font-medium text-charcoal">{step.title}</p>
                      <p className="text-sm text-muted">{step.description}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>

            {/* Experiences */}
            <section className="bg-white border border-borderc rounded-[14px] p-5 sm:p-6 shadow-card">
              <div className="flex items-center justify-between gap-3 mb-4">
                <h2 className="font-heading text-[17px] font-semibold text-charcoal flex items-center gap-2">
                  <Users size={17} className="text-primary" /> Interview experiences
                </h2>
                <DemoBadge>Reported topics – sample</DemoBadge>
              </div>
              <div className="space-y-3">
                {company.experiences.map((experience) => (
                  <div key={experience.topic} className="bg-surface rounded-[10px] p-4">
                    <p className="text-sm font-medium text-charcoal">{experience.topic}</p>
                    <p className="text-sm text-muted mt-0.5">{experience.detail}</p>
                  </div>
                ))}
              </div>
              <p className="text-[12px] text-muted mt-3">
                These are illustrative reported-topic summaries, not generated practice questions.
              </p>
            </section>

            {/* Preparation topics */}
            <section className="bg-white border border-borderc rounded-[14px] p-5 sm:p-6 shadow-card">
              <h2 className="font-heading text-[17px] font-semibold text-charcoal mb-4 flex items-center gap-2">
                <BookOpen size={17} className="text-primary" /> Preparation topics
              </h2>
              <div className="grid sm:grid-cols-2 gap-4">
                {topics.map((group) => (
                  <div key={group.category}>
                    <h3 className="text-sm font-semibold text-charcoal mb-1.5">{group.category}</h3>
                    <div className="flex flex-wrap gap-1.5">
                      {group.topics.length ? (
                        group.topics.map((topic) => (
                          <span key={topic} className="px-2 py-1 rounded-[6px] bg-surface border border-borderc text-[12px] text-muted">
                            {topic}
                          </span>
                        ))
                      ) : (
                        <span className="text-[12px] text-muted">—</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Prepare for interview – central action */}
          <aside className="lg:sticky lg:top-6">
            <div className="bg-white border-2 border-primary/20 rounded-[14px] p-5 shadow-panel">
              <div className="flex items-center gap-2 mb-1">
                <span className="w-8 h-8 rounded-[9px] bg-primary flex items-center justify-center">
                  <Play size={15} className="text-white" />
                </span>
                <h2 className="font-heading text-[17px] font-semibold text-charcoal">Prepare for Interview</h2>
              </div>
              <p className="text-sm text-muted mb-4">
                Practice {company.name}-specific interviews for your selected role.
              </p>

              <div className="space-y-3">
                <div>
                  <label className="text-xs font-medium text-muted mb-1 block">Selected company</label>
                  <div className="px-3 py-2.5 rounded-[8px] bg-surface border border-borderc text-sm text-charcoal">
                    {company.name}
                  </div>
                </div>

                <div>
                  <label htmlFor="prep-role" className="text-xs font-medium text-muted mb-1 block">Job role</label>
                  <select
                    id="prep-role"
                    value={roleId}
                    onChange={(event) => setRoleId(event.target.value)}
                    className="w-full px-3 py-2.5 rounded-[8px] bg-surface border border-borderc text-sm text-charcoal"
                  >
                    {company.roles.map((entry) => (
                      <option key={entry.id} value={entry.id}>
                        {getRole(company, entry.id)?.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <span className="text-xs font-medium text-muted mb-1 block">Interview type</span>
                  <div className="space-y-1.5">
                    {interviewTypes.map((option) => (
                      <label
                        key={option.id}
                        className={`flex items-start gap-2 p-2.5 rounded-[8px] border cursor-pointer transition-colors ${
                          type === option.id ? 'border-primary bg-sage' : 'border-borderc hover:bg-surface'
                        }`}
                      >
                        <input
                          type="radio"
                          name="interview-type"
                          value={option.id}
                          checked={type === option.id}
                          onChange={() => setType(option.id)}
                          className="mt-0.5 accent-[#244B35]"
                        />
                        <span>
                          <span className="block text-sm font-medium text-charcoal">{option.label}</span>
                          <span className="block text-[11px] text-muted">{option.description}</span>
                        </span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label htmlFor="prep-difficulty" className="text-xs font-medium text-muted mb-1 block">Difficulty</label>
                    <select
                      id="prep-difficulty"
                      value={difficulty}
                      onChange={(event) => setDifficulty(event.target.value)}
                      className="w-full px-3 py-2.5 rounded-[8px] bg-surface border border-borderc text-sm text-charcoal"
                    >
                      <option>Beginner</option>
                      <option>Intermediate</option>
                      <option>Advanced</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="prep-count" className="text-xs font-medium text-muted mb-1 block">Questions</label>
                    <select
                      id="prep-count"
                      value={count}
                      onChange={(event) => setCount(Number(event.target.value))}
                      className="w-full px-3 py-2.5 rounded-[8px] bg-surface border border-borderc text-sm text-charcoal"
                    >
                      <option value={5}>5</option>
                      <option value={8}>8</option>
                      <option value={10}>10</option>
                    </select>
                  </div>
                </div>

                {buildInterviewQuestions(company, roleId, type, 1, difficulty).length === 0 && (
                  <p className="text-[12px] text-error">No questions available for this combination yet.</p>
                )}

                <button
                  onClick={startInterview}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-[8px] bg-primary text-white text-sm font-medium hover:bg-secondary transition-colors"
                >
                  <Play size={15} /> Start Interview
                </button>
                <p className="text-[11px] text-muted text-center">
                  Session will be labelled: {company.name} – {role?.title} {interviewTypes.find((item) => item.id === type)?.label}
                </p>
              </div>
            </div>

            <div className="bg-sage rounded-[14px] p-4 mt-4">
              <div className="flex items-center gap-2 mb-1.5">
                <Lightbulb size={15} className="text-primary" />
                <p className="text-sm font-semibold text-charcoal">Preparation tip</p>
              </div>
              <p className="text-[12px] text-muted leading-relaxed">
                Work through the preparation topics above before your mock interview. Review the hiring process so
                you know what each round is assessing.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
