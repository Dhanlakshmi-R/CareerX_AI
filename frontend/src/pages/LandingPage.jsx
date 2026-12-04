import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import {
  FileText,
  Target,
  Building2,
  BarChart3,
  TrendingUp,
  CheckCircle2,
  ArrowRight,
  Users,
  Play,
  LayoutDashboard,
  Briefcase,
} from 'lucide-react';

const modules = [
  {
    title: 'User Authentication & Profile Management',
    desc: 'Create your student profile, keep your academic details current and maintain a consistent preparation history.',
    icon: Users,
    items: ['Secure sign up and login', 'Student profile', 'Target companies', 'Career interests'],
  },
  {
    title: 'AI Resume Analyzer',
    desc: 'Upload your existing resume and receive a detailed analysis of its quality, ATS compatibility, content structure, detected skills and improvement opportunities.',
    icon: FileText,
    items: ['Resume completeness checks', 'ATS-oriented structure', 'Missing keyword hints', 'Improvement recommendations'],
  },
  {
    title: 'Job Description Matcher',
    desc: 'Compare your resume skills with a specific job description and understand the gaps.',
    icon: Target,
    items: ['Job description analysis', 'Skill matching', 'Missing keyword detection', 'Role compatibility signals'],
  },
  {
    title: 'Skill Gap Analysis',
    desc: 'Compare your current skills with the expectations of a selected company and role.',
    icon: BarChart3,
    items: ['Role-based skill comparison', 'Missing technical skills', 'Recommended topics', 'Preparation focus areas'],
  },
  {
    title: 'Career Dashboard & Progress Tracking',
    desc: 'See your preparation status across resumes, companies and interviews in one place.',
    icon: TrendingUp,
    items: ['Preparation overview', 'Company exploration', 'Interview activity', 'Next-step recommendations'],
  },
];

const journey = [
  'Create your student account.',
  'Upload and analyze your existing resume.',
  'Compare your resume with a specific job description.',
  'Identify your skill gaps and learning priorities.',
  'Explore your target company and understand its expectations.',
  'Practise company-specific interviews and track your progress.',
];

export default function LandingPage() {
  const { user } = useAuth();

  const scrollTo = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const primaryTarget = user ? '/dashboard' : '/signup';
  const companyTarget = user ? '/companies' : '/signup';

  return (
    <div className="bg-warm text-charcoal">
      {/* Hero */}
      <section id="home" className="bg-warm">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20 min-h-[570px] flex items-center">
          <div className="grid lg:grid-cols-2 gap-12 items-center w-full">
            {/* Left */}
            <div>
              <p className="text-xs font-semibold tracking-[0.18em] text-primary mb-5">
                INTEGRATED COMPANY INTELLIGENCE &amp; INTERVIEW PREPARATION
              </p>
              <h1 className="font-heading text-[44px] sm:text-[52px] lg:text-[62px] font-bold text-charcoal leading-[1.05] mb-6">
                Your Career Journey,
                <br />
                Powered by
                <br />
                Intelligence.
              </h1>
              <p className="text-muted text-[17px] leading-relaxed max-w-[540px] mb-8">
                Analyze your resume, discover job opportunities, explore company expectations and prepare for
                company-specific interviews — all in one intelligent career platform.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 mb-8">
                <Link
                  to={primaryTarget}
                  className="inline-flex items-center justify-center px-6 py-3 text-white bg-primary rounded-[9px] font-medium hover:bg-secondary transition-colors"
                >
                  Get Started <ArrowRight size={16} className="ml-2" />
                </Link>
                <button
                  onClick={() => scrollTo('features')}
                  className="inline-flex items-center justify-center px-6 py-3 text-charcoal bg-white border border-borderc rounded-[9px] font-medium hover:bg-surface transition-colors"
                >
                  Explore Features
                </button>
              </div>
              <div className="flex flex-wrap gap-6">
                {['Company-Specific Preparation', 'ATS Resume Analysis', 'Career Readiness'].map((item) => (
                  <div key={item} className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-primary" />
                    <span className="text-sm text-muted font-medium">{item}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Right product preview – selected company workspace */}
            <div className="bg-white border border-borderc rounded-[18px] shadow-panel p-5">
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-borderc">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-[10px] bg-[#2563EB] flex items-center justify-center text-white font-heading font-bold text-[11px]">
                    MS
                  </div>
                  <div>
                    <p className="text-sm font-heading font-semibold text-charcoal">Microsoft</p>
                    <p className="text-[11px] text-muted">Technology · Company Intelligence</p>
                  </div>
                </div>
                <span className="text-[11px] text-muted">Demo preview</span>
              </div>

              <div className="mb-4">
                <p className="text-[11px] uppercase tracking-wide text-muted font-semibold mb-2">Required skills</p>
                <div className="flex flex-wrap gap-1.5">
                  {['DSA', 'Python', 'System Design', 'SQL'].map((skill) => (
                    <span key={skill} className="px-2.5 py-1 rounded-full bg-sage text-primary text-[11px] font-medium">
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mb-4">
                <p className="text-[11px] uppercase tracking-wide text-muted font-semibold mb-2">Interview rounds</p>
                <div className="space-y-1.5">
                  {['Online assessment', 'Technical interviews', 'Behavioural round'].map((round, index) => (
                    <div key={round} className="flex items-center gap-2 bg-surface rounded-[8px] px-3 py-2">
                      <span className="w-5 h-5 rounded-full bg-white text-primary text-[10px] font-semibold flex items-center justify-center">
                        {index + 1}
                      </span>
                      <span className="text-[12px] text-charcoal">{round}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-primary rounded-[10px] p-3.5 flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] text-white/70">Selected role: Software Engineer</p>
                  <p className="text-sm font-semibold text-white">Prepare for Interview</p>
                </div>
                <Link
                  to={companyTarget}
                  className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center text-white flex-shrink-0"
                  aria-label="Explore company preparation"
                >
                  <Play size={14} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Problem section */}
      <section id="problem" className="bg-white py-20">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <h2 className="font-heading text-[36px] sm:text-[42px] font-bold text-charcoal mb-4">
              The challenges we help you overcome.
            </h2>
            <p className="text-muted text-[16px] leading-relaxed">
              Career preparation is often fragmented, generic and disconnected from real hiring requirements.
            </p>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                title: 'ATS Resume Rejection',
                desc: 'Qualified candidates can be filtered out because their resumes lack relevant keywords or compatible formatting.',
                icon: FileText,
              },
              {
                title: 'Company-Specific Blind Spots',
                desc: 'Students prepare with generic questions instead of understanding the patterns and expectations of a target company.',
                icon: Building2,
              },
              {
                title: 'Disconnected Career Tools',
                desc: 'Resume analysis, job matching, company research and interview preparation often live on separate platforms.',
                icon: Target,
              },
            ].map((challenge) => {
              const Icon = challenge.icon;
              return (
                <div key={challenge.title} className="bg-white border border-borderc rounded-[14px] p-6 shadow-card">
                  <div className="w-11 h-11 rounded-[12px] bg-sage flex items-center justify-center mb-4">
                    <Icon size={20} className="text-primary" />
                  </div>
                  <h3 className="font-heading text-[20px] font-semibold text-charcoal mb-2">{challenge.title}</h3>
                  <p className="text-muted text-[15px] leading-relaxed">{challenge.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Features – six modules */}
      <section id="features" className="bg-warm py-20">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <h2 className="font-heading text-[36px] sm:text-[42px] font-bold text-charcoal mb-4">
              Six connected modules. One preparation platform.
            </h2>
            <p className="text-muted text-[16px] leading-relaxed">
              Every module feeds the next — from your resume and target company through to interview practice and
              readiness tracking.
            </p>
          </div>

          {/* Featured integrated module */}
          <div className="bg-white border border-borderc rounded-[18px] p-6 sm:p-8 shadow-card mb-6">
            <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] gap-8 items-center">
              <div>
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-11 h-11 rounded-[11px] bg-primary flex items-center justify-center">
                    <Building2 size={20} className="text-white" />
                  </div>
                  <div>
                    <p className="text-[11px] uppercase tracking-wide text-primary font-semibold">Featured module</p>
                    <h3 className="font-heading text-[22px] font-semibold text-charcoal">
                      Company Intelligence &amp; Interview Preparation
                    </h3>
                  </div>
                </div>
                <p className="text-muted text-[15px] leading-relaxed mb-4">
                  Explore company insights, understand hiring expectations and prepare for technical and HR
                  interviews tailored to your selected company and job role.
                </p>
                <ul className="grid sm:grid-cols-2 gap-2">
                  {[
                    'Company profiles and hiring patterns',
                    'Role-specific technical skills',
                    'Technical and HR question practice',
                    'Company-specific mock interviews',
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2 text-sm text-charcoal">
                      <CheckCircle2 size={15} className="text-success mt-0.5 flex-shrink-0" /> {item}
                    </li>
                  ))}
                </ul>
                <p className="text-[12px] text-muted mt-4">
                  Company intelligence and mock interviews are one connected workflow — not two separate modules.
                </p>
              </div>

              {/* Connection visual */}
              <div className="bg-warm border border-borderc rounded-[14px] p-4">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-8 h-8 rounded-[8px] bg-[#2563EB] flex items-center justify-center text-white text-[10px] font-bold">
                    MS
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-charcoal">Microsoft</p>
                    <p className="text-[11px] text-muted">Software Engineer</p>
                  </div>
                </div>
                <div className="space-y-2">
                  {[
                    { label: 'Company expectations', value: 'DSA · System Design · SQL' },
                    { label: 'Interview rounds', value: 'Assessment → Technical → HR' },
                    { label: 'Practice focus', value: 'Coding + behavioural questions' },
                  ].map((row) => (
                    <div key={row.label} className="bg-white border border-borderc rounded-[8px] px-3 py-2">
                      <p className="text-[10px] uppercase tracking-wide text-muted font-semibold">{row.label}</p>
                      <p className="text-[12px] text-charcoal">{row.value}</p>
                    </div>
                  ))}
                  <div className="flex items-center justify-center gap-1.5 bg-primary text-white rounded-[8px] px-3 py-2 text-[12px] font-medium">
                    <Play size={12} /> Prepare for Interview
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Other five modules */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {modules.map((module) => {
              const Icon = module.icon;
              return (
                <div key={module.title} className="bg-white border border-borderc rounded-[14px] p-5 shadow-card">
                  <div className="w-9 h-9 rounded-[10px] bg-sage flex items-center justify-center mb-3">
                    <Icon size={17} className="text-primary" />
                  </div>
                  <h3 className="font-heading text-[16px] font-semibold text-charcoal mb-2">{module.title}</h3>
                  <p className="text-muted text-[13px] leading-relaxed mb-3">{module.desc}</p>
                  <ul className="space-y-1 text-muted text-[12px]">
                    {module.items.map((item) => (
                      <li key={item}>• {item}</li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="bg-white py-20">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <h2 className="font-heading text-[36px] sm:text-[42px] font-bold text-charcoal mb-4">
              Your path from resume to opportunity.
            </h2>
            <p className="text-muted text-[16px] leading-relaxed">
              A connected journey that keeps your target company and role in context at every step.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {journey.map((step, index) => (
              <div key={step} className="bg-white border border-borderc rounded-[14px] p-5 shadow-card h-full">
                <div className="text-[28px] font-heading font-bold text-primary/30 mb-2">
                  {String(index + 1).padStart(2, '0')}
                </div>
                <p className="text-[14px] text-charcoal font-medium leading-snug">{step}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Company showcase */}
      <section className="bg-sage py-20">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-10 items-center">
            <div>
              <p className="text-xs uppercase tracking-[0.16em] text-primary font-semibold mb-3">
                COMPANY-SPECIFIC, NOT GENERIC
              </p>
              <h2 className="font-heading text-[36px] sm:text-[42px] font-bold text-charcoal mb-4">
                Choose a company. Prepare for that company.
              </h2>
              <p className="text-muted text-[16px] leading-relaxed mb-5">
                When you select Microsoft, Google, Amazon or another target company, CareerX AI changes the
                expectations, skills, interview rounds and practice questions to match that company and role.
              </p>
              <div className="space-y-2">
                {[
                  'Company profile, products and business areas',
                  'Role-specific technical skills and requirements',
                  'Hiring process and reported interview topics',
                  'Technical, HR and company-specific mock interviews',
                ].map((item) => (
                  <div key={item} className="flex items-start gap-2 text-sm text-charcoal">
                    <CheckCircle2 size={16} className="text-success mt-0.5 flex-shrink-0" /> {item}
                  </div>
                ))}
              </div>
              <Link
                to={companyTarget}
                className="inline-flex items-center gap-2 mt-7 px-5 py-2.5 bg-primary text-white rounded-[9px] text-sm font-medium hover:bg-secondary transition-colors"
              >
                Explore companies <ArrowRight size={15} />
              </Link>
            </div>

            <div className="bg-white border border-borderc rounded-[18px] p-5 shadow-panel">
              <div className="flex items-center justify-between pb-3 mb-4 border-b border-borderc">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-[10px] bg-[#2563EB] flex items-center justify-center text-white font-heading font-bold text-[12px]">
                    MS
                  </div>
                  <div>
                    <p className="font-heading text-[15px] font-semibold text-charcoal">Microsoft – Company Intelligence</p>
                    <p className="text-[11px] text-muted">Technology · Sample demo data</p>
                  </div>
                </div>
                <Briefcase size={16} className="text-muted" />
              </div>

              <div className="grid grid-cols-2 gap-3 mb-4">
                <div className="bg-surface rounded-[10px] p-3">
                  <p className="text-[10px] uppercase tracking-wide text-muted font-semibold mb-1">Industry</p>
                  <p className="text-[13px] text-charcoal">Technology</p>
                </div>
                <div className="bg-surface rounded-[10px] p-3">
                  <p className="text-[10px] uppercase tracking-wide text-muted font-semibold mb-1">Role</p>
                  <p className="text-[13px] text-charcoal">Software Engineer</p>
                </div>
              </div>

              <div className="mb-4">
                <p className="text-[10px] uppercase tracking-wide text-muted font-semibold mb-2">Hiring process</p>
                <div className="space-y-1.5">
                  {['Application & screening', 'Online assessment', 'Technical interviews', 'Behavioural round'].map(
                    (step, index) => (
                      <div key={step} className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-sage text-primary text-[10px] font-semibold flex items-center justify-center">
                          {index + 1}
                        </span>
                        <span className="text-[12px] text-charcoal">{step}</span>
                      </div>
                    )
                  )}
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5 mb-4">
                {['DSA', 'OOP', 'DBMS', 'OS', 'Problem Solving'].map((skill) => (
                  <span key={skill} className="px-2 py-1 rounded-full bg-sage text-primary text-[11px] font-medium">
                    {skill}
                  </span>
                ))}
              </div>

              <div className="bg-primary rounded-[10px] px-3.5 py-3 flex items-center justify-between">
                <div>
                  <p className="text-[11px] text-white/70">Microsoft · Software Engineer</p>
                  <p className="text-sm font-semibold text-white">Prepare for Interview</p>
                </div>
                <span className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center text-white">
                  <Play size={14} />
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Integrated platform */}
      <section className="bg-white py-20">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <h2 className="font-heading text-[36px] sm:text-[42px] font-bold text-charcoal mb-4">
              Everything works better when it works together.
            </h2>
            <p className="text-muted text-[16px] leading-relaxed">
              Your resume analysis should not end with a score. CareerX AI connects your resume gaps to company
              requirements and personalized interview preparation.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-sm font-medium text-charcoal mb-8">
            {['Resume Analysis', 'Job Matching', 'Skill Gap Detection', 'Company Intelligence', 'Interview Practice', 'Readiness Tracking'].map(
              (step, index, array) => (
                <span key={step} className="flex items-center gap-3">
                  <span className="px-4 py-2 bg-warm border border-borderc rounded-[10px]">{step}</span>
                  {index < array.length - 1 && <ArrowRight size={16} className="text-muted" />}
                </span>
              )
            )}
          </div>
          <div className="bg-warm border border-borderc rounded-[16px] p-6 shadow-card max-w-xl">
            <div className="flex items-center gap-2 mb-3">
              <LayoutDashboard size={15} className="text-primary" />
              <p className="text-xs text-muted">Your selected company drives the next recommendation</p>
            </div>
            <div className="space-y-2">
              {[
                { skill: 'Microsoft · Software Engineer', topic: 'Practice: LRU cache and OOP design' },
                { skill: 'Missing: System Design', topic: 'Revise: scalable service basics' },
                { skill: 'HR preparation', topic: 'Practice: growth mindset examples' },
              ].map((row) => (
                <div key={row.skill} className="flex items-center justify-between gap-3 bg-white rounded-[10px] px-4 py-2.5">
                  <span className="text-sm font-medium text-charcoal">{row.skill}</span>
                  <span className="text-xs text-muted text-right">{row.topic}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* About */}
      <section id="about" className="bg-warm py-20">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="font-heading text-[36px] sm:text-[42px] font-bold text-charcoal mb-4">
                Helping students prepare for opportunities with confidence.
              </h2>
              <p className="text-muted text-[16px] leading-relaxed mb-4">
                CareerX AI brings resume optimization, company intelligence and interview practice into one connected
                experience.
              </p>
              <p className="text-muted text-[16px] leading-relaxed">
                The platform connects resume intelligence, job description matching, company-specific preparation and
                interview readiness so students can prepare with clarity instead of guesswork.
              </p>
            </div>
            <div className="bg-white border border-borderc rounded-[18px] p-6">
              <div className="flex items-center gap-3 mb-4">
                <CheckCircle2 size={20} className="text-success" />
                <span className="text-sm font-medium text-charcoal">Connected preparation workflow</span>
              </div>
              <div className="space-y-2">
                {[
                  'Resume analysis',
                  'Skill gap detection',
                  'Company intelligence',
                  'Company-specific interview practice',
                  'Readiness tracking',
                ].map((item) => (
                  <div key={item} className="flex items-center gap-2 text-sm text-muted">
                    <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                    {item}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
