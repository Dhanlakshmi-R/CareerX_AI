import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import { TrendingUp, ClipboardCheck, Building2, FileText, Target, ArrowRight, BarChart3 } from 'lucide-react';
import DemoBadge from '../components/ui/DemoBadge';
import { useResume } from '../contexts/ResumeContext';
import { getLastCompany, getCompanyById } from '../data/companyIntelligence';

const sampleReadiness = [
  { name: 'Week 1', score: 42 },
  { name: 'Week 2', score: 49 },
  { name: 'Week 3', score: 57 },
  { name: 'Week 4', score: 64 },
];

export default function MyProgress() {
  const { resume } = useResume();
  const lastCompany = getLastCompany();
  const company = lastCompany ? getCompanyById(lastCompany.companyId) : null;

  const resumeStatus = useMemo(() => {
    const hasPersonal = Boolean(resume.personal?.name);
    const hasSummary = Boolean(resume.summary?.trim());
    const skillCount = resume.skills?.length || 0;
    if (!hasPersonal && !hasSummary && skillCount === 0) return { label: 'Not started', tone: 'muted' };
    if (hasPersonal && hasSummary && skillCount >= 3) return { label: 'Ready for analysis', tone: 'success' };
    return { label: 'In progress', tone: 'warning' };
  }, [resume]);

  const stats = [
    {
      label: 'Resume analysis',
      value: resumeStatus.label,
      icon: FileText,
      helper: 'Based on your local resume data',
    },
    {
      label: 'Interview sessions',
      value: '0 recorded',
      icon: ClipboardCheck,
      helper: 'Real history arrives in Phase 2',
    },
    {
      label: 'Companies explored',
      value: company ? company.name : '0 companies',
      icon: Building2,
      helper: company ? 'Most recently viewed' : 'Browse companies to start',
    },
    {
      label: 'Career readiness',
      value: 'Not scored yet',
      icon: TrendingUp,
      helper: 'Requires completed assessments',
    },
  ];

  return (
    <div className="min-h-screen bg-[#F4F6F3]">
      <div className="p-4 sm:p-6 lg:p-8 max-w-[1240px] mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
          <div>
            <h1 className="font-heading text-[24px] font-bold text-charcoal mb-1">My Progress</h1>
            <p className="text-sm text-muted">
              Track your preparation across resumes, company research and interview practice.
            </p>
          </div>
          <DemoBadge>Sample trends · live scoring in Phase 2</DemoBadge>
        </div>

        <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <div key={stat.label} className="bg-white border border-borderc rounded-[14px] p-4 shadow-card">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-muted font-medium">{stat.label}</span>
                  <Icon size={16} className="text-primary" />
                </div>
                <div className="font-heading text-[17px] font-bold text-charcoal">{stat.value}</div>
                <p className="text-[11px] text-muted mt-1">{stat.helper}</p>
              </div>
            );
          })}
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white border border-borderc rounded-[14px] p-5 shadow-card">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-heading text-[16px] font-semibold text-charcoal">Readiness trend</h2>
              <span className="text-[11px] text-muted">Sample data</span>
            </div>
            <div className="h-[260px]">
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
              This chart is illustrative. Your real readiness trend will be generated from completed activity in
              Phase 2.
            </p>
          </div>

          <div className="bg-white border border-borderc rounded-[14px] p-5 shadow-card">
            <h2 className="font-heading text-[16px] font-semibold text-charcoal mb-3">Next steps</h2>
            <ul className="space-y-3 text-sm">
              <li className="flex items-start gap-2">
                <span className="w-5 h-5 rounded-full bg-sage text-primary text-[11px] font-semibold flex items-center justify-center flex-shrink-0">
                  1
                </span>
                <Link to="/resume" className="text-muted hover:text-primary">
                  {resumeStatus.label === 'Not started' ? 'Build your resume to unlock analysis' : 'Review your resume analysis'}
                </Link>
              </li>
              <li className="flex items-start gap-2">
                <span className="w-5 h-5 rounded-full bg-sage text-primary text-[11px] font-semibold flex items-center justify-center flex-shrink-0">
                  2
                </span>
                <Link to="/companies" className="text-muted hover:text-primary">
                  {company ? `Continue preparing for ${company.name}` : 'Explore your target company'}
                </Link>
              </li>
              <li className="flex items-start gap-2">
                <span className="w-5 h-5 rounded-full bg-sage text-primary text-[11px] font-semibold flex items-center justify-center flex-shrink-0">
                  3
                </span>
                <Link to="/skill-gap" className="text-muted hover:text-primary">
                  Review missing skills for your target role
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="bg-white border border-borderc rounded-[14px] p-6 shadow-card text-center">
          <BarChart3 size={26} className="text-muted mx-auto mb-3" />
          <h2 className="font-heading text-[16px] font-semibold text-charcoal mb-1">No interview history yet</h2>
          <p className="text-sm text-muted mb-4 max-w-lg mx-auto">
            Your completed company interviews, scores and weak topics will appear here once session history is stored.
            For now you can practise a company-specific interview.
          </p>
          <Link
            to="/companies"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-[8px] bg-primary text-white text-sm font-medium hover:bg-secondary transition-colors"
          >
            Practise an interview <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    </div>
  );
}
