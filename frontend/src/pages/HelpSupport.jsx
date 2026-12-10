import { useState, useMemo, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  X,
  ChevronDown,
  ChevronUp,
  User,
  FileText,
  Target,
  BarChart3,
  Briefcase,
  LayoutDashboard,
  CheckCircle2,
  Lightbulb,
  ThumbsUp,
  ThumbsDown,
  ArrowRight,
  HelpCircle,
  Sparkles,
  BookOpen,
  Clock,
  Star,
} from 'lucide-react';

const CATEGORIES = [
  {
    id: 'account',
    label: 'Account & Profile',
    icon: User,
    description: 'Sign-up, login, profile, and session management.',
  },
  {
    id: 'resume',
    label: 'Resume Analyzer',
    icon: FileText,
    description: 'Upload, analyze, and reanalyze your resume.',
  },
  {
    id: 'job',
    label: 'Job Description Matcher',
    icon: Target,
    description: 'Match your resume against job descriptions.',
  },
  {
    id: 'skill',
    label: 'Skill Gap Analysis',
    icon: BarChart3,
    description: 'Identify gaps and build a learning roadmap.',
  },
  {
    id: 'company',
    label: 'Company Preparation',
    icon: Briefcase,
    description: 'Company-specific prep, rounds, and mock interviews.',
  },
  {
    id: 'dashboard',
    label: 'Dashboard & Progress',
    icon: LayoutDashboard,
    description: 'Statistics, activity, and progress tracking.',
  },
];

const FAQS = [
  // Account & Profile
  {
    id: 'a1',
    category: 'account',
    q: 'How do I sign up for an account?',
    a: 'Click "Get Started" in the top navigation, then complete the signup form with your name, email, and password. Optional fields include college, degree, department, graduation year, phone, CGPA, and location. After registering, you are signed in automatically and can start on the dashboard.',
    popular: true,
  },
  {
    id: 'a2',
    category: 'account',
    q: 'How do I update my profile details?',
    a: 'Open the Profile page from the sidebar. You can edit your full name, phone, college, degree, department, graduation year, CGPA, location, profile image URL, and free-form lists for skills, target companies, and interests. Click Save; the changes persist on your account.',
  },
  {
    id: 'a3',
    category: 'account',
    q: 'Why does my session end after I log out?',
    a: 'Logout clears the HTTP-only authentication cookie and increments your account token version, so any previously issued session tokens stop working even if they were copied. To continue, log back in with your email and password.',
  },
  {
    id: 'a4',
    category: 'account',
    q: 'What should I do if I cannot log in?',
    a: 'Verify your email address and password are correct. If you registered on another browser or device, sign in with the credentials from that account. If your account has been suspended or deactivated, contact support.',
  },

  // Resume Analyzer
  {
    id: 'r1',
    category: 'resume',
    q: 'Which resume formats are supported?',
    a: 'The resume analyzer accepts PDF and DOCX files up to 5 MB each. Files with other extensions or incorrect MIME types are rejected. Uploaded files are stored securely and the extracted text is used for the analysis.',
    popular: true,
  },
  {
    id: 'r2',
    category: 'resume',
    q: 'How is my resume score calculated?',
    a: 'Scoring is a deterministic, rule-based pipeline (no LLM randomness). It evaluates section presence and quality, detected skills against a curated taxonomy, action verb usage, numbers and results, content length, and the overall structure. The same resume content with the same algorithm version always produces the same score.',
    popular: true,
  },
  {
    id: 'r3',
    category: 'resume',
    q: 'How do I re-analyze a resume I already uploaded?',
    a: 'On the resume detail view, click "Reanalyze." The pipeline rebuilds the analysis from the stored extracted text using the current algorithm version. Tick-marked checklist items that still exist are preserved so your progress is not lost.',
  },
  {
    id: 'r4',
    category: 'resume',
    q: 'What happens if my PDF has no extractable text?',
    a: 'If a resume is a scanned image without a text layer, the extraction step will fail and the record will remain in the "uploaded" state without an analysis. Re-upload a text-based PDF or a DOCX file to run the analyzer.',
  },

  // Job Matcher
  {
    id: 'j1',
    category: 'job',
    q: 'How does job description matching work?',
    a: 'You select one of your saved resumes, paste the job description, and the system extracts required and preferred skills from the description, compares them against the skills detected in your resume, and produces a match score along with lists of matched and missing skills.',
  },
  {
    id: 'j2',
    category: 'job',
    q: 'Why does my match score change between runs?',
    a: 'The score is deterministic for identical inputs, but changes when the job description text differs, when you pick a different resume, or when the skill-matching algorithm version is updated. Use the same job description and the same resume to reproduce a specific score.',
    popular: true,
  },
  {
    id: 'j3',
    category: 'job',
    q: 'Can I review my previous match results?',
    a: 'Yes. Each match is saved to your account. From the dashboard and the match list, you can open past runs and see the resume used, the job description, the score, and the matched/missing skills.',
  },
  {
    id: 'j4',
    category: 'job',
    q: 'What happens if the job description is empty?',
    a: 'The backend rejects an empty job description with a validation error. Paste the full text of the role, including required and preferred skill sections, to get a meaningful match score.',
  },

  // Skill Gap Analysis
  {
    id: 's1',
    category: 'skill',
    q: 'How are missing skills identified?',
    a: 'The skill gap analysis compares the skills detected in your selected resume against the requirements of your chosen target role or a specific job match. Skills in the requirements but absent (or weakly evidenced) in your resume are listed as gaps with a priority and a suggested development step.',
  },
  {
    id: 's2',
    category: 'skill',
    q: 'How does the learning roadmap work?',
    a: 'Each identified gap gets a roadmap task with a stage, title, and skill focus. You can mark tasks Not Started, In Progress, or Completed. Progress is saved per task and persists on your account; the same analysis can be referenced later without redoing the work.',
    popular: true,
  },
  {
    id: 's3',
    category: 'skill',
    q: 'Can I analyze the same role with different resumes?',
    a: 'Yes. Each skill gap record is tied to a specific resume and role combination. Switching resumes creates a separate analysis so you can track progress for each resume independently.',
  },

  // Company Preparation
  {
    id: 'c1',
    category: 'company',
    q: 'How do I start a mock interview?',
    a: 'Open the Companies section, choose a company, then a role and target focus. From the company profile, open the Mock Interview tab and click "Start" to enter a guided interview session. Your answers are stored to your account and can be reviewed later in the performance history.',
    popular: true,
  },
  {
    id: 'c2',
    category: 'company',
    q: 'Where can I view my interview performance?',
    a: 'On any company profile, switch to the "Performance History" tab. It lists your past mock interviews for that company with status and timestamps, so you can see how you are improving over time.',
  },
  {
    id: 'c3',
    category: 'company',
    q: 'What is included in company preparation?',
    a: 'Each company preparation workspace includes topic groups with example questions, an interview round breakdown with evaluation skills and tips, a bank of technical and HR-style questions you can practice against, and progress tracking for each item.',
  },
  {
    id: 'c4',
    category: 'company',
    q: 'Can I mix in a saved job match or skill gap into a company profile?',
    a: 'Yes. When opening a company preparation, you can attach a saved job match, a saved skill gap, or both. The workspace merges them into a "mixed" requirements source so the topics and questions align with your specific target role.',
  },

  // Dashboard & Progress
  {
    id: 'd1',
    category: 'dashboard',
    q: 'What does the dashboard show?',
    a: 'The dashboard aggregates your real records: resume count and latest score, job match count, skill gap analyses, preparation workspaces, mock interview results, and recent activity. Nothing on the dashboard is sample or fake data — every tile reflects your own account records.',
    popular: true,
  },
  {
    id: 'd2',
    category: 'dashboard',
    q: 'Why is my dashboard mostly empty after signing up?',
    a: 'The dashboard only shows data you have actually generated. New accounts show empty states until you upload and analyze a resume, run a job match, create a skill gap, or complete a mock interview. After your first action, the corresponding section fills in.',
  },
  {
    id: 'd3',
    category: 'dashboard',
    q: 'Does the dashboard update automatically?',
    a: 'Yes. The numbers are read from your backend records on each load, so after you complete a new action in any module the dashboard reflects the change on your next visit or refresh.',
  },
];

const POPULAR_IDS = FAQS.filter((f) => f.popular).map((f) => f.id).slice(0, 5);

const GETTING_STARTED = [
  {
    title: 'Create an account and complete your profile.',
    description: 'Add your education, skills, and location so analyses are personalised.',
    to: '/profile',
    label: 'Your profile',
  },
  {
    title: 'Upload and analyze your resume.',
    description: 'The analyzer scores sections, skills, and structure.',
    to: '/resume',
    label: 'Resume Analyzer',
  },
  {
    title: 'Compare your resume with a job description.',
    description: 'Get a match score and a list of missing skills.',
    to: '/ats',
    label: 'Job Matcher',
  },
  {
    title: 'Review your skill gaps and learning roadmap.',
    description: 'See prioritized next steps with progress tracking.',
    to: '/skill-gap',
    label: 'Skill Gap',
  },
  {
    title: 'Explore company preparation and mock interviews.',
    description: 'Practice with company-specific topics and rounds.',
    to: '/companies',
    label: 'Companies',
  },
  {
    title: 'Track your progress on the dashboard.',
    description: 'All of your statistics in one place.',
    to: '/dashboard',
    label: 'Dashboard',
  },
];

const QUICK_TIPS = [
  {
    icon: Star,
    title: 'Use PDF or DOCX for best parsing',
    body: 'Text-based PDFs and Word documents extract the cleanest signals. Avoid scanned images without an OCR pass.',
  },
  {
    icon: Lightbulb,
    title: 'Keep resumes concise and specific',
    body: 'Prefer quantified outcomes ("reduced load time by 40%") over generic duty lists.',
  },
  {
    icon: Target,
    title: 'Match keywords exactly',
    body: 'If a job requires "React," make sure "React" appears in your skills or experience section.',
  },
  {
    icon: Clock,
    title: 'Practice mock interviews regularly',
    body: 'Short, repeated sessions build familiarity with company-specific rounds.',
  },
];

const WHATS_NEW = [
  {
    title: 'Resume reanalysis preserves your progress',
    body: 'When you re-run the analyzer, ticked checklist items that still exist stay ticked.',
  },
  {
    title: 'Company preparation supports mixed sources',
    body: 'Attach a saved job match and a saved skill gap to a company profile at the same time.',
  },
  {
    title: 'Profile supports structured education fields',
    body: 'College, degree, department, graduation year, and CGPA are all saved and surfaced in analytics.',
  },
];

const supportEmail = import.meta.env.VITE_CONTACT_EMAIL || 'dhanlaxmi291@gmail.com';

export default function HelpSupport() {
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState(null);
  const [openIds, setOpenIds] = useState(() => new Set());
  const [feedback, setFeedback] = useState({});
  const searchInputRef = useRef(null);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === '/' && document.activeElement?.tagName !== 'INPUT') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const filteredFaqs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FAQS.filter((f) => {
      const inCat = !activeCategory || f.category === activeCategory;
      if (!inCat) return false;
      if (!q) return true;
      return f.q.toLowerCase().includes(q) || f.a.toLowerCase().includes(q);
    });
  }, [query, activeCategory]);

  const countsPerCategory = useMemo(() => {
    const out = {};
    for (const f of FAQS) out[f.category] = (out[f.category] || 0) + 1;
    return out;
  }, []);

  const toggle = (id) => {
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const openAll = () => {
    setOpenIds(new Set(filteredFaqs.map((f) => f.id)));
  };

  const collapseAll = () => {
    setOpenIds(new Set());
  };

  const openOne = (id) => {
    setOpenIds(new Set([id]));
    const target = document.getElementById(`faq-${id}`);
    target?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const markFeedback = (id, val) => {
    setFeedback((prev) => ({ ...prev, [id]: val }));
  };

  const grouped = useMemo(() => {
    const map = new Map();
    for (const c of CATEGORIES) map.set(c.id, []);
    for (const f of filteredFaqs) map.get(f.category)?.push(f);
    return map;
  }, [filteredFaqs]);

  const activeCat = CATEGORIES.find((c) => c.id === activeCategory) || null;

  return (
    <div className="min-h-screen bg-warm">
      <div className="p-4 sm:p-6 lg:p-8 max-w-[920px] mx-auto">
        {/* Header */}
        <header className="mb-8">
          <div className="flex items-center gap-3 mb-1">
            <div className="w-10 h-10 rounded-[10px] bg-sage flex items-center justify-center">
              <HelpCircle size={20} className="text-primary" />
            </div>
            <div>
              <h1 className="font-heading text-[24px] font-bold text-charcoal leading-tight">Help &amp; Support</h1>
              <p className="text-[13px] text-muted">Find answers, explore helpful guides, and get the most out of CareerX AI.</p>
            </div>
          </div>

          {/* Search bar */}
          <div className="mt-5 relative">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-muted pointer-events-none"
            />
            <input
              ref={searchInputRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search FAQs — press / to focus"
              className="w-full h-11 pl-9 pr-16 rounded-[9px] bg-white border border-borderc text-sm text-charcoal placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
            />
            {query && (
              <button
                onClick={() => {
                  setQuery('');
                  searchInputRef.current?.focus();
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-charcoal transition-colors"
                aria-label="Clear search"
              >
                <X size={16} />
              </button>
            )}
          </div>
        </header>

        {/* Categories */}
        <section className="mb-8">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-heading text-[15px] font-semibold text-charcoal">Explore help categories</h2>
            {(activeCategory || query) && (
              <button
                onClick={() => {
                  setActiveCategory(null);
                  setQuery('');
                }}
                className="text-[12px] font-medium text-primary hover:underline"
              >
                Reset filters
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {CATEGORIES.map((c) => {
              const Icon = c.icon;
              const count = countsPerCategory[c.id] || 0;
              const isActive = activeCategory === c.id;
              return (
                <button
                  key={c.id}
                  onClick={() => setActiveCategory(isActive ? null : c.id)}
                  className={`text-left p-4 rounded-[12px] border transition-all ${
                    isActive
                      ? 'border-primary bg-sage shadow-card'
                      : 'bg-white border-borderc hover:border-primary/40 hover:shadow-card'
                  }`}
                  aria-pressed={isActive}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`w-9 h-9 rounded-[9px] flex items-center justify-center flex-shrink-0 ${
                        isActive ? 'bg-primary text-white' : 'bg-sage text-primary'
                      }`}
                    >
                      <Icon size={17} />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[13px] font-semibold text-charcoal">{c.label}</div>
                      <div className="text-[11.5px] text-muted mt-0.5 leading-snug">{c.description}</div>
                      <div className="text-[11px] text-muted mt-2">
                        {count} FAQs
                        {isActive && <span className="ml-1 text-primary font-medium">· active</span>}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Popular Questions */}
        {POPULAR_IDS.length > 0 && !activeCategory && !query && (
          <section className="mb-8">
            <h2 className="font-heading text-[15px] font-semibold text-charcoal mb-3">Popular questions</h2>
            <div className="bg-white border border-borderc rounded-[14px] p-4 shadow-card space-y-1">
              {POPULAR_IDS.map((id) => {
                const faq = FAQS.find((f) => f.id === id);
                if (!faq) return null;
                const cat = CATEGORIES.find((c) => c.id === faq.category);
                return (
                  <button
                    key={id}
                    onClick={() => openOne(id)}
                    className="w-full text-left px-3 py-2 rounded-[8px] hover:bg-surface transition-colors"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="text-[13px] font-medium text-charcoal">{faq.q}</div>
                      <span className="text-[10.5px] font-medium text-muted px-1.5 py-0.5 bg-surface rounded-full flex-shrink-0">
                        {cat?.label}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* FAQ Section */}
        <section className="mb-8">
          <div className="flex items-center justify-between mb-3 gap-3 flex-wrap">
            <h2 className="font-heading text-[15px] font-semibold text-charcoal">
              Frequently asked questions
              {activeCat && (
                <span className="ml-2 text-[12px] font-medium text-muted">
                  · {activeCat.label}
                </span>
              )}
            </h2>
            <div className="flex items-center gap-2">
              <button
                onClick={openAll}
                className="text-[11.5px] font-medium text-primary hover:underline px-2 py-1"
              >
                Expand all
              </button>
              <button
                onClick={collapseAll}
                className="text-[11.5px] font-medium text-primary hover:underline px-2 py-1"
              >
                Collapse all
              </button>
            </div>
          </div>

          {filteredFaqs.length === 0 ? (
            <div className="bg-white border border-borderc rounded-[14px] p-10 text-center shadow-card">
              <div className="w-12 h-12 mx-auto rounded-full bg-sage flex items-center justify-center mb-3">
                <Search size={20} className="text-primary" />
              </div>
              <div className="font-heading text-[14px] font-semibold text-charcoal">No results found</div>
              <p className="text-[12.5px] text-muted mt-1 max-w-sm mx-auto">
                Try a different search term, or clear the active category filter.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {CATEGORIES.map((cat) => {
                const items = grouped.get(cat.id) || [];
                if (items.length === 0) return null;
                const Icon = cat.icon;
                return (
                  <div key={cat.id}>
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-6 h-6 rounded-[7px] bg-sage text-primary flex items-center justify-center">
                        <Icon size={13} />
                      </div>
                      <span className="text-[12px] font-semibold text-muted uppercase tracking-wide">
                        {cat.label}
                      </span>
                      <span className="text-[11px] text-muted">({items.length})</span>
                    </div>
                    <div className="space-y-2">
                      {items.map((f) => {
                        const open = openIds.has(f.id);
                        const fb = feedback[f.id];
                        return (
                          <div
                            key={f.id}
                            id={`faq-${f.id}`}
                            className={`bg-white border rounded-[12px] overflow-hidden transition-all ${
                              open ? 'border-primary/40 shadow-card' : 'border-borderc'
                            }`}
                          >
                            <button
                              onClick={() => toggle(f.id)}
                              className="w-full text-left px-4 py-3 flex items-center justify-between gap-3 hover:bg-surface/50 transition-colors"
                              aria-expanded={open}
                            >
                              <span className="text-[13.5px] font-medium text-charcoal">{f.q}</span>
                              {open ? (
                                <ChevronUp size={16} className="text-muted flex-shrink-0" />
                              ) : (
                                <ChevronDown size={16} className="text-muted flex-shrink-0" />
                              )}
                            </button>
                            {open && (
                              <div className="px-4 pb-4">
                                <p className="text-[13px] text-muted leading-relaxed">{f.a}</p>
                                <div className="flex items-center gap-2 mt-3 pt-3 border-t border-borderc/60">
                                  <span className="text-[11px] text-muted">Was this helpful?</span>
                                  <button
                                    onClick={() => markFeedback(f.id, 'yes')}
                                    className={`inline-flex items-center gap-1 text-[11px] font-medium px-2 py-1 rounded-full transition-all ${
                                      fb === 'yes'
                                        ? 'bg-success text-white'
                                        : 'bg-surface text-muted hover:text-charcoal'
                                    }`}
                                  >
                                    <ThumbsUp size={12} /> Yes
                                  </button>
                                  <button
                                    onClick={() => markFeedback(f.id, 'no')}
                                    className={`inline-flex items-center gap-1 text-[11px] font-medium px-2 py-1 rounded-full transition-all ${
                                      fb === 'no'
                                        ? 'bg-warning text-white'
                                        : 'bg-surface text-muted hover:text-charcoal'
                                    }`}
                                  >
                                    <ThumbsDown size={12} /> Not really
                                  </button>
                                  {fb && (
                                    <span className="text-[11px] text-muted ml-1">
                                      Thanks for the feedback.
                                    </span>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Getting Started */}
        <section className="mb-8">
          <div className="flex items-center gap-2 mb-3">
            <BookOpen size={16} className="text-primary" />
            <h2 className="font-heading text-[15px] font-semibold text-charcoal">Getting started guide</h2>
          </div>
          <div className="bg-white border border-borderc rounded-[14px] p-4 sm:p-5 shadow-card">
            <ol className="space-y-3">
              {GETTING_STARTED.map((step, i) => (
                <li key={i} className="flex items-start gap-3">
                  <span className="w-7 h-7 rounded-full bg-primary text-white font-heading text-[12px] font-bold flex items-center justify-center flex-shrink-0">
                    {i + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="text-[13px] font-medium text-charcoal">{step.title}</div>
                    <div className="text-[12px] text-muted">{step.description}</div>
                    <Link
                      to={step.to}
                      className="inline-flex items-center gap-1 text-[12px] font-medium text-primary hover:underline mt-1"
                    >
                      {step.label}
                      <ArrowRight size={12} />
                    </Link>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Quick tips */}
        <section className="mb-8">
          <div className="flex items-center gap-2 mb-3">
            <Lightbulb size={16} className="text-primary" />
            <h2 className="font-heading text-[15px] font-semibold text-charcoal">Quick tips</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {QUICK_TIPS.map((t, i) => {
              const Icon = t.icon;
              return (
                <div
                  key={i}
                  className="bg-white border border-borderc rounded-[12px] p-4 shadow-card flex items-start gap-3"
                >
                  <div className="w-8 h-8 rounded-[8px] bg-sage text-primary flex items-center justify-center flex-shrink-0">
                    <Icon size={15} />
                  </div>
                  <div>
                    <div className="text-[12.5px] font-semibold text-charcoal">{t.title}</div>
                    <div className="text-[12px] text-muted mt-0.5 leading-relaxed">{t.body}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* What's New */}
        <section className="mb-8">
          <div className="flex items-center gap-2 mb-3">
            <Sparkles size={16} className="text-primary" />
            <h2 className="font-heading text-[15px] font-semibold text-charcoal">What&apos;s new</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {WHATS_NEW.map((w, i) => (
              <div key={i} className="bg-sage/60 border border-sage rounded-[12px] p-4">
                <div className="text-[12.5px] font-semibold text-charcoal">{w.title}</div>
                <div className="text-[12px] text-muted mt-1 leading-relaxed">{w.body}</div>
              </div>
            ))}
          </div>
        </section>

        {/* Still need help */}
        <section>
          <div className="bg-white border border-borderc rounded-[14px] p-5 shadow-card flex flex-col sm:flex-row items-start sm:items-center gap-4 justify-between">
            <div>
              <div className="font-heading text-[14px] font-semibold text-charcoal">Still need help?</div>
              <div className="text-[12.5px] text-muted">
                Email us at{' '}
                <a
                  href={`mailto:${supportEmail}`}
                  className="font-medium text-primary hover:underline"
                >
                  {supportEmail}
                </a>{' '}
                and include the page you are on and what you expected to happen.
              </div>
            </div>
            <div className="flex items-center gap-1 text-[11px] text-muted sm:flex-shrink-0">
              <CheckCircle2 size={13} className="text-success" />
              Support responses are handled manually.
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
