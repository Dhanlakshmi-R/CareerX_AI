import { Link } from 'react-router-dom';
import {
  FileText,
  Target,
  Building2,
  Mic,
  TrendingUp,
  ArrowRight,
  Play,
  CheckCircle2,
  ClipboardCheck,
} from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import { useAuth } from '../contexts/AuthContext';
import { useResume } from '../contexts/ResumeContext';
import DemoBadge from '../components/ui/DemoBadge';
import CompanyLogo from '../components/company/CompanyLogo';
import { getLastCompany, getCompanyById, getRole } from '../data/companyIntelligence';

const sampleReadiness = [
  { name: 'Week 1', score: 42 },
  { name: 'Week 2', score: 49 },
  { name: 'Week 3', score: 57 },
  { name: 'Week 4', score: 64 },
];

export default function Dashboard() {
  const { user } = useAuth();
  const { resume } = useResume();
  const name = user?.name || user?.displayName || user?.email?.split('@')[0] || 'Student';

  const lastCompany = getLastCompany();
  const company = lastCompany ? getCompanyById(lastCompany.companyId) : null;
  const role = company && lastCompany?.roleId ? getRole(company, lastCompany.roleId) : null;

  const resumeStarted = Boolean(resume.personal?.name || resume.summary?.trim() || (resume.skills?.length || 0) > 0);

  const summaryCards = [
    {
      label: 'Resume analysis',
      value: resumeStarted ? 'In progress' : 'Not started',
      hint: 'Based on your saved resume',
      icon: FileText,
      color: 'text-primary',
    },
    {
      label: 'Job matches',
      value: '—',
      hint: 'Match a job description to begin',
      icon: Target,
      color: 'text-secondary',
    },
    {
      label: 'Companies explored',
      value: company ? '1' : '0',
      hint: company ? `Last viewed: ${company.name}` : 'Browse company intelligence',
      icon: Building2,
      color: 'text-primary',
    },
    {
      label: 'Interviews completed',
      value: '0',
      hint: 'Session history arrives in Phase 2',
      icon: Mic,
      color: 'text-success',
    },
    {
      label: 'Career readiness',
      value: 'Not scored',
      hint: 'Complete practice to unlock',
      icon: TrendingUp,
      color: 'text-warning',
    },
  ];

  const nextSteps = [
    {
      label: resumeStarted ? 'Review your resume analysis' : 'Complete your resume analysis',
      to: '/resume',
    },
    {
      label: company ? `Continue preparing for ${company.name}` : 'Explore your target company',
      to: company ? `/companies/${company.id}` : '/companies',
    },
    {
      label: 'Prepare for a technical interview',
      to: company ? `/companies/${company.id}/interview?role=${role?.id || company.roles[0]?.id}&type=technical&difficulty=Intermediate&count=5` : '/companies',
    },
    {
      label: 'Improve your missing skills',
      to: '/skill-gap',
    },
  ];

  return (
    <div className="min-h-screen bg-[#F4F6F3]">
      <div className="p-4 sm:p-6 lg:p-8 max-w-[1240px] mx-auto space-y-6">
        {/* Welcome */}
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
          <div>
            <h1 className="font-heading text-[24px] font-bold text-charcoal">Welcome back, {name}</h1>
            <p className="text-sm text-muted">Here is your career preparation overview.</p>
          </div>
          <DemoBadge>Frontend demo metrics</DemoBadge>
        </div>

        {/* Summary cards */}
        <div className="grid sm:grid-cols-2 xl:grid-cols-5 gap-4">
          {summaryCards.map((card) => {
            const Icon = card.icon;
            return (
              <div key={card.label} className="bg-white border border-borderc rounded-[14px] p-4 shadow-card">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-muted font-medium">{card.label}</span>
                  <Icon size={16} className={card.color} />
                </div>
                <div className="font-heading text-[18px] font-bold text-charcoal">{card.value}</div>
                <p className="text-[11px] text-muted mt-1 leading-snug">{card.hint}</p>
              </div>
            );
          })}
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Continue company preparation */}
          <div className="lg:col-span-2 bg-white border border-borderc rounded-[14px] p-5 shadow-card">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-heading text-[16px] font-semibold text-charcoal">Continue company preparation</h2>
              <Link to="/companies" className="text-xs font-medium text-primary hover:underline">
                All companies
              </Link>
            </div>

            {company ? (
              <div>
                <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                  <div className="flex items-center gap-3">
                    <CompanyLogo company={company} />
                    <div>
                      <p className="font-heading text-[17px] font-semibold text-charcoal">{company.name}</p>
                      <p className="text-sm text-muted">{role?.title || 'Select a role'}</p>
                      <p className="text-xs text-muted">{company.industry}</p>
                    </div>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2 sm:ml-auto">
                    <Link
                      to={`/companies/${company.id}`}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-[8px] border border-borderc text-charcoal text-sm font-medium hover:bg-surface transition-colors"
                    >
                      Company workspace
                    </Link>
                    <Link
                      to={`/companies/${company.id}/interview?role=${role?.id || company.roles[0]?.id}&type=mock&difficulty=Intermediate&count=5`}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-[8px] bg-primary text-white text-sm font-medium hover:bg-secondary transition-colors"
                    >
                      <Play size={14} /> Start mock interview
                    </Link>
                  </div>
                </div>
                <div className="grid sm:grid-cols-3 gap-3 mt-4 pt-4 border-t border-borderc">
                  <div>
                    <p className="text-[11px] uppercase tracking-wide text-muted font-semibold">Interview focus</p>
                    <p className="text-sm text-charcoal mt-0.5">Technical + HR</p>
                  </div>
                  <div>
                    <p className="text-[11px] uppercase tracking-wide text-muted font-semibold">Preparation topics</p>
                    <p className="text-sm text-charcoal mt-0.5">{role?.skills?.slice(0, 2).join(', ') || 'Role skills'}</p>
                  </div>
                  <div>
                    <p className="text-[11px] uppercase tracking-wide text-muted font-semibold">Next action</p>
                    <Link
                      to={`/skill-gap?company=${company.id}&role=${role?.id || ''}`}
                      className="text-sm text-primary mt-0.5 inline-flex items-center gap-1 hover:underline"
                    >
                      Review skill gap <ArrowRight size={12} />
                    </Link>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-6">
                <div className="w-11 h-11 rounded-full bg-sage flex items-center justify-center mx-auto mb-3">
                  <Building2 size={18} className="text-primary" />
                </div>
                <p className="text-sm font-medium text-charcoal mb-1">No company selected yet</p>
                <p className="text-sm text-muted mb-4 max-w-md mx-auto">
                  Explore company intelligence and choose a company to prepare for its interview process.
                </p>
                <Link
                  to="/companies"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-[8px] bg-primary text-white text-sm font-medium hover:bg-secondary transition-colors"
                >
                  Explore companies <ArrowRight size={14} />
                </Link>
              </div>
            )}
          </div>

          {/* Recommended next steps */}
          <div className="bg-white border border-borderc rounded-[14px] p-5 shadow-card">
            <h2 className="font-heading text-[16px] font-semibold text-charcoal mb-3">Recommended next steps</h2>
            <ul className="space-y-2.5">
              {nextSteps.map((step, index) => (
                <li key={step.label}>
                  <Link
                    to={step.to}
                    className="flex items-start gap-2.5 text-sm text-muted hover:text-primary transition-colors"
                  >
                    <span className="w-5 h-5 rounded-full bg-sage text-primary text-[11px] font-semibold flex items-center justify-center flex-shrink-0 mt-0.5">
                      {index + 1}
                    </span>
                    {step.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Readiness */}
          <div className="lg:col-span-2 bg-white border border-borderc rounded-[14px] p-5 shadow-card">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-heading text-[16px] font-semibold text-charcoal">Career readiness trend</h2>
              <span className="text-[11px] text-muted">Sample data</span>
            </div>
            <div className="h-[220px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={sampleReadiness}>
                  <CartesianGrid stroke="#E2E7E0" strokeDasharray="3 3" />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#69736A' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#69736A' }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="score" stroke="#244B35" strokeWidth={2} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <p className="text-[12px] text-muted mt-2">
              Illustrative only — your real readiness score will be calculated from completed activity in Phase 2.
            </p>
          </div>

          {/* Resume snapshot */}
          <div className="bg-white border border-borderc rounded-[14px] p-5 shadow-card">
            <h2 className="font-heading text-[16px] font-semibold text-charcoal mb-3">Resume snapshot</h2>
            {resumeStarted ? (
              <div className="space-y-2 text-sm text-muted">
                <p>
                  Name: <span className="text-charcoal">{resume.personal?.name || 'Not set'}</span>
                </p>
                <p>
                  Skills added: <span className="text-charcoal">{resume.skills?.length || 0}</span>
                </p>
                <p className="flex items-center gap-1.5 text-charcoal">
                  <CheckCircle2 size={14} className="text-success" /> Resume saved locally
                </p>
                <Link to="/resume" className="inline-block mt-2 text-primary hover:underline text-sm font-medium">
                  Review resume analysis
                </Link>
              </div>
            ) : (
              <div className="text-sm text-muted">
                <p className="mb-3">Your resume isn't started yet.</p>
                <Link
                  to="/resume"
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary text-white rounded-[8px] text-sm font-medium hover:bg-secondary transition-colors"
                >
                  <ClipboardCheck size={14} /> Start resume analysis
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
