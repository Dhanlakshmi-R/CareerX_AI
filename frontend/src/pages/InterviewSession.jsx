import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Clock,
  CheckCircle2,
  RotateCcw,
  ArrowRight,
  Flag,
  Lightbulb,
  Target,
  ClipboardCheck,
  Award,
} from 'lucide-react';
import CompanyLogo from '../components/company/CompanyLogo';
import DemoBadge from '../components/ui/DemoBadge';
import {
  getCompanyById,
  getRole,
  buildInterviewQuestions,
  saveLastCompany,
} from '../data/companyIntelligence';

const typeLabels = {
  technical: 'Technical',
  hr: 'HR',
  mock: 'Company-Specific Mock',
};

const formatTime = (seconds) => {
  const mins = String(Math.floor(seconds / 60)).padStart(2, '0');
  const secs = String(seconds % 60).padStart(2, '0');
  return `${mins}:${secs}`;
};

export default function InterviewSession() {
  const { companyId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const company = getCompanyById(companyId);
  const roleId = searchParams.get('role') || company?.roles?.[0]?.id;
  const type = searchParams.get('type') || 'technical';
  const difficulty = searchParams.get('difficulty') || 'Intermediate';
  const count = Number(searchParams.get('count') || 5);
  const role = useMemo(() => getRole(company, roleId), [company, roleId]);

  const [questions] = useState(() =>
    company ? buildInterviewQuestions(company, roleId, type, count, difficulty) : []
  );
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState({});
  const [phase, setPhase] = useState('interview');
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (phase !== 'interview') return undefined;
    const timer = setInterval(() => setElapsed((value) => value + 1), 1000);
    return () => clearInterval(timer);
  }, [phase]);

  useEffect(() => {
    if (company) {
      saveLastCompany({ companyId: company.id, name: company.name, roleId, roleTitle: role?.title });
    }
  }, [company, roleId, role]);

  if (!company || !role || questions.length === 0) {
    return (
      <div className="min-h-screen bg-[#F4F6F3] flex items-center justify-center p-6">
        <div className="bg-white border border-borderc rounded-[14px] p-8 text-center max-w-md shadow-card">
          <Target size={28} className="text-muted mx-auto mb-3" />
          <h1 className="font-heading text-[18px] font-semibold text-charcoal mb-2">Interview unavailable</h1>
          <p className="text-sm text-muted mb-5">
            We could not prepare questions for this company and role combination.
          </p>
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

  const question = questions[current];
  const answer = answers[current] || '';
  const typeLabel = typeLabels[type] || 'Interview';
  const answeredCount = Object.values(answers).filter((value) => value.trim()).length;

  const updateAnswer = (value) => {
    setAnswers((prev) => ({ ...prev, [current]: value }));
  };

  const goNext = () => {
    if (current < questions.length - 1) {
      setCurrent((value) => value + 1);
    } else {
      setPhase('result');
    }
  };

  const submitAnswer = () => {
    if (!answer.trim()) return;
    setSubmitted((prev) => ({ ...prev, [current]: true }));
    goNext();
  };

  const finish = () => setPhase('result');

  const retake = () => {
    navigate(0);
  };

  if (phase === 'result') {
    const answered = questions.filter((_, index) => (answers[index] || '').trim()).length;
    const avgLength =
      answered === 0
        ? 0
        : questions.reduce((sum, _, index) => sum + (answers[index] || '').trim().length, 0) / answered;

    const completion = Math.round((answered / questions.length) * 100);
    const depth = Math.min(100, Math.round(avgLength / 3));
    const overall = Math.round(completion * 0.55 + depth * 0.45);
    const scores = [
      { label: 'Technical accuracy', value: Math.min(100, Math.round(overall * 0.95)), hint: 'Sample' },
      { label: 'Relevance of answers', value: Math.min(100, Math.round(overall * 0.9 + 4)), hint: 'Sample' },
      { label: 'Communication clarity', value: Math.min(100, Math.round(overall * 0.85 + 8)), hint: 'Sample' },
      { label: 'Problem-solving ability', value: Math.min(100, Math.round(overall * 0.92 + 2)), hint: 'Sample' },
    ];
    const categories = [...new Set(questions.map((item) => item.category))].slice(0, 4);

    return (
      <div className="min-h-screen bg-[#F4F6F3]">
        <div className="p-4 sm:p-6 lg:p-8 max-w-[1000px] mx-auto space-y-6">
          <Link
            to={`/companies/${company.id}`}
            className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-charcoal"
          >
            <ArrowLeft size={14} /> Back to {company.name}
          </Link>

          <div className="bg-white border border-borderc rounded-[14px] p-5 sm:p-6 shadow-card">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <CompanyLogo company={company} />
                <div>
                  <h1 className="font-heading text-[20px] font-bold text-charcoal">Interview Evaluation</h1>
                  <p className="text-sm text-muted">
                    {company.name} – {role.title} {typeLabel} Interview
                  </p>
                </div>
              </div>
              <DemoBadge>Sample evaluation – not AI generated</DemoBadge>
            </div>
          </div>

          {/* Overall score */}
          <div className="bg-white border border-borderc rounded-[14px] p-5 sm:p-6 shadow-card">
            <div className="flex flex-col sm:flex-row sm:items-center gap-6">
              <div className="flex items-center gap-4">
                <div className="w-20 h-20 rounded-full border-4 border-primary flex items-center justify-center">
                  <span className="font-heading text-[24px] font-bold text-charcoal">{overall}</span>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wide text-muted font-semibold">Overall interview score</p>
                  <p className="text-sm text-muted mt-1">
                    {answered} of {questions.length} questions answered
                  </p>
                  <p className="text-sm text-muted">Time taken: {formatTime(elapsed)}</p>
                </div>
              </div>
              <div className="flex-1 grid sm:grid-cols-2 gap-3">
                {scores.map((score) => (
                  <div key={score.label}>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="text-muted">{score.label}</span>
                      <span className="text-charcoal font-medium">{score.value}%</span>
                    </div>
                    <div className="h-1.5 bg-borderc rounded-full overflow-hidden">
                      <div className="h-full bg-primary rounded-full" style={{ width: `${score.value}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <p className="mt-4 pt-3 border-t border-borderc text-[12px] text-muted">
              Phase 1 placeholder: these values are illustrative sample results based on answer completion and length.
              Real AI answer evaluation will be added in Phase 2.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-5">
            <div className="bg-white border border-borderc rounded-[14px] p-5 shadow-card">
              <h2 className="font-heading text-[16px] font-semibold text-charcoal mb-3 flex items-center gap-2">
                <CheckCircle2 size={16} className="text-success" /> Strengths
              </h2>
              <ul className="space-y-2 text-sm text-muted">
                <li>• You attempted {answered} of {questions.length} questions.</li>
                <li>• Answers covered topics such as {categories.slice(0, 2).join(' and ')}.</li>
                <li>• You maintained a structured approach under time pressure.</li>
              </ul>
            </div>

            <div className="bg-white border border-borderc rounded-[14px] p-5 shadow-card">
              <h2 className="font-heading text-[16px] font-semibold text-charcoal mb-3 flex items-center gap-2">
                <Lightbulb size={16} className="text-warning" /> Areas for improvement
              </h2>
              <ul className="space-y-2 text-sm text-muted">
                <li>• Add concrete examples and measurable outcomes to your answers.</li>
                <li>• Structure behavioural answers using the STAR method.</li>
                <li>• Revise the fundamentals for the topics below before retrying.</li>
              </ul>
            </div>
          </div>

          <div className="bg-white border border-borderc rounded-[14px] p-5 shadow-card">
            <h2 className="font-heading text-[16px] font-semibold text-charcoal mb-3 flex items-center gap-2">
              <ClipboardCheck size={16} className="text-primary" /> Suggested topics to revise
            </h2>
            <div className="flex flex-wrap gap-2">
              {categories.map((category) => (
                <span key={category} className="px-3 py-1.5 rounded-full bg-sage text-primary text-[12px] font-medium">
                  {category}
                </span>
              ))}
            </div>
          </div>

          <div className="bg-white border border-borderc rounded-[14px] p-5 shadow-card">
            <h2 className="font-heading text-[16px] font-semibold text-charcoal mb-3 flex items-center gap-2">
              <Award size={16} className="text-primary" /> Recommended next steps
            </h2>
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={retake}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[8px] bg-primary text-white text-sm font-medium hover:bg-secondary transition-colors"
              >
                <RotateCcw size={14} /> Retake interview
              </button>
              <Link
                to={`/skill-gap?company=${company.id}&role=${role.id}`}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[8px] border border-borderc text-charcoal text-sm font-medium hover:bg-surface transition-colors"
              >
                <Target size={14} /> Review skill gap
              </Link>
              <Link
                to={`/companies/${company.id}`}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[8px] border border-borderc text-charcoal text-sm font-medium hover:bg-surface transition-colors"
              >
                Back to company <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F4F6F3]">
      <div className="p-4 sm:p-6 lg:p-8 max-w-[900px] mx-auto space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <Link
            to={`/companies/${company.id}`}
            className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-charcoal"
          >
            <ArrowLeft size={14} /> Exit to {company.name}
          </Link>
          <div className="flex items-center gap-2 text-sm text-muted">
            <Clock size={14} className="text-primary" /> {formatTime(elapsed)}
            <DemoBadge className="ml-1">Demo session</DemoBadge>
          </div>
        </div>

        <div className="bg-white border border-borderc rounded-[14px] p-5 sm:p-6 shadow-card">
          <div className="flex items-center gap-3 mb-4">
            <CompanyLogo company={company} size="sm" />
            <div>
              <h1 className="font-heading text-[17px] font-semibold text-charcoal">
                {company.name} – {role.title} {typeLabel} Interview
              </h1>
              <p className="text-xs text-muted">
                {difficulty} difficulty · {questions.length} questions
              </p>
            </div>
          </div>

          {/* Progress */}
          <div className="mb-5">
            <div className="flex items-center justify-between text-xs text-muted mb-1.5">
              <span>
                Question {current + 1} of {questions.length}
              </span>
              <span>{answeredCount} answered</span>
            </div>
            <div className="h-2 bg-surface rounded-full overflow-hidden">
              <div
                className="h-full bg-primary rounded-full transition-all"
                style={{ width: `${((current + 1) / questions.length) * 100}%` }}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 mb-4">
            <span className="px-2.5 py-1 rounded-full bg-sage text-primary text-[11px] font-medium">
              {question.category}
            </span>
            <span className="px-2.5 py-1 rounded-full bg-surface border border-borderc text-muted text-[11px]">
              {question.difficulty}
            </span>
            {question.interviewType && (
              <span className="px-2.5 py-1 rounded-full bg-surface border border-borderc text-muted text-[11px]">
                {question.interviewType}
              </span>
            )}
          </div>

          <h2 className="font-heading text-[19px] sm:text-[21px] font-semibold text-charcoal leading-snug mb-4">
            {question.question}
          </h2>

          <label htmlFor="interview-answer" className="text-xs font-medium text-muted mb-1.5 block">
            Your answer
          </label>
          <textarea
            id="interview-answer"
            value={answer}
            onChange={(event) => updateAnswer(event.target.value)}
            rows={8}
            placeholder="Type your answer here. Use structured examples where relevant."
            className="w-full px-3 py-3 rounded-[8px] bg-surface border border-borderc text-sm text-charcoal outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
          />

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mt-4">
            <button
              onClick={finish}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-[8px] border border-borderc text-sm font-medium text-charcoal hover:bg-surface transition-colors"
            >
              <Flag size={14} /> End Interview
            </button>

            <div className="flex flex-col sm:flex-row gap-2">
              <button
                onClick={submitAnswer}
                disabled={!answer.trim()}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-[8px] bg-primary text-white text-sm font-medium hover:bg-secondary transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <CheckCircle2 size={14} /> Submit Answer
              </button>
              <button
                onClick={goNext}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-[8px] border border-borderc text-sm font-medium text-charcoal hover:bg-surface transition-colors"
              >
                {current === questions.length - 1 ? 'Finish' : 'Next Question'} <ArrowRight size={14} />
              </button>
            </div>
          </div>

          {submitted[current] && (
            <p className="mt-3 text-[12px] text-success">Answer recorded for this question.</p>
          )}
        </div>

        <p className="text-[12px] text-muted text-center">
          Demo interview interface. Answers are stored locally for this session only and are not sent to an AI
          service in Phase 1.
        </p>
      </div>
    </div>
  );
}
