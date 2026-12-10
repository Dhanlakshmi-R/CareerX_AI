import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock3,
  Flag,
  Lightbulb,
  ListChecks,
  Loader2,
  Mic,
  Target,
} from 'lucide-react';
import CompanyLogo from '../components/company/CompanyLogo';
import InterviewReport from '../components/company/InterviewReport';
import api from '../services/api';
import { interviewTypeLabel } from '../data/interviewPreparation';

const scoreTone = (score) => {
  if (score == null) return 'text-muted';
  if (score >= 70) return 'text-success';
  if (score >= 45) return 'text-warning';
  return 'text-error';
};

function FeedbackList({ title, items, icon: Icon, tone }) {
  if (!items?.length) return null;
  return (
    <div>
      <p className="text-[12px] font-semibold text-charcoal mb-1.5 flex items-center gap-1.5">
        {Icon ? <Icon size={13} className={tone} /> : null}
        {title}
      </p>
      <ul className="space-y-1">
        {items.map((item) => (
          <li key={item} className="text-[12px] text-muted flex items-start gap-1.5">
            <span className={`mt-1.5 w-1 h-1 rounded-full flex-shrink-0 ${tone.replace('text-', 'bg-')}`} />
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function InterviewSession() {
  const { companyId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const interviewId = searchParams.get('interviewId') || '';
  const preparationId = searchParams.get('preparationId') || '';
  const queryCompanyId = searchParams.get('companyId') || '';
  const companyKey = queryCompanyId || companyId;
  const roleId = searchParams.get('roleId') || '';
  const type = searchParams.get('type') || 'technical';
  const difficulty = searchParams.get('difficulty') || 'Intermediate';
  const count = Number(searchParams.get('count') || 5);

  const [interview, setInterview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [answer, setAnswer] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [report, setReport] = useState(null);
  const [completing, setCompleting] = useState(false);

  const createState = useRef({ key: '', promise: null });

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        if (interviewId) {
          const res = await api.get(`/mock-interviews/${interviewId}`);
          if (!active) return;
          setInterview(res.data.interview);
          if (res.data.interview.status === 'completed') {
            setReport(res.data.interview.performanceReport || {});
          }
          return;
        }

        const key = JSON.stringify([preparationId, companyKey, roleId, type, difficulty, count]);
        if (createState.current.key !== key) {
          createState.current = { key, promise: null };
        }
        if (!createState.current.promise) {
          const payload = {
            interviewType: type,
            difficulty,
            questionCount: count,
          };
          if (preparationId) payload.preparationId = preparationId;
          else if (companyKey) {
            payload.companyId = companyKey;
            payload.roleId = roleId;
          } else {
            throw new Error('Choose a preparation workspace or a company before starting a mock interview.');
          }
          createState.current.promise = api
            .post('/mock-interviews', payload)
            .then((res) => res.data.interview);
        }

        const created = await createState.current.promise;
        if (!active) return;
        setInterview(created);
        if (created.status === 'completed') setReport(created.performanceReport || {});
      } catch (requestError) {
        if (active) setError(requestError.message || 'Could not start the mock interview.');
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [interviewId, preparationId, companyKey, roleId, type, difficulty, count]);

  const company = interview?.company || null;
  const targetRole = interview?.targetRole || '';
  const currentQuestion = interview?.currentQuestion || null;
  const total = interview?.progress?.total || interview?.questionCount || 0;
  const answered = interview?.progress?.answered || 0;
  const currentIndex = interview?.progress?.currentIndex ?? 0;
  const isCompleted = interview?.status === 'completed' || Boolean(report);

  const submitAnswer = async () => {
    if (!currentQuestion || !answer.trim()) return;
    setSubmitting(true);
    setError('');
    try {
      const res = await api.post(`/mock-interviews/${interview.id}/answers`, {
        questionId: currentQuestion.id,
        answer: answer.trim(),
      });
      setInterview(res.data.interview);
      setFeedback(res.data.feedback);
      setAnswer('');
      if (res.data.completed) {
        setReport(res.data.report || res.data.interview.performanceReport || {});
      }
    } catch (requestError) {
      setError(requestError.message || 'Could not submit the answer.');
    } finally {
      setSubmitting(false);
    }
  };

  const nextQuestion = () => {
    setFeedback(null);
    setAnswer('');
  };

  const endInterview = async () => {
    if (!interview?.id) return;
    setCompleting(true);
    setError('');
    try {
      const res = await api.post(`/mock-interviews/${interview.id}/complete`);
      setInterview(res.data.interview);
      setReport(res.data.report || res.data.interview.performanceReport || {});
      setFeedback(null);
    } catch (requestError) {
      setError(requestError.message || 'Could not complete the mock interview.');
    } finally {
      setCompleting(false);
    }
  };

  const goToCompany = () => {
    navigate(`/companies/${company?.slug || companyId}`);
  };

  const retake = () => {
    const params = new URLSearchParams();
    if (interview?.preparationId) params.set('preparationId', interview.preparationId);
    else if (company?.id) {
      params.set('companyId', company.id);
      params.set('roleId', interview?.roleId || roleId);
    }
    params.set('type', interview?.interviewType || type);
    params.set('difficulty', interview?.difficulty || difficulty);
    params.set('count', String(interview?.questionCount || count));
    navigate(`/companies/${company?.slug || companyId}/interview?${params.toString()}`);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-warm flex items-center justify-center p-6">
        <div className="bg-white border border-borderc rounded-[14px] p-8 text-center max-w-md shadow-card">
          <Loader2 size={24} className="text-primary animate-spin mx-auto mb-3" />
          <p className="text-sm text-muted">Preparing your mock interview…</p>
        </div>
      </div>
    );
  }

  if (error && !interview) {
    return (
      <div className="min-h-screen bg-warm flex items-center justify-center p-6">
        <div className="bg-white border border-borderc rounded-[14px] p-8 text-center max-w-md shadow-card">
          <AlertCircle size={28} className="text-error mx-auto mb-3" />
          <h1 className="font-heading text-[18px] font-semibold text-charcoal mb-2">Interview unavailable</h1>
          <p className="text-sm text-muted mb-5">{error}</p>
          <Link
            to={`/companies/${companyId}`}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-[8px] bg-primary text-white text-sm font-medium"
          >
            <ArrowLeft size={14} /> Back to company
          </Link>
        </div>
      </div>
    );
  }

  if (!interview) {
    return (
      <div className="min-h-screen bg-warm flex items-center justify-center p-6">
        <div className="bg-white border border-borderc rounded-[14px] p-8 text-center max-w-md shadow-card">
          <Target size={28} className="text-muted mx-auto mb-3" />
          <h1 className="font-heading text-[18px] font-semibold text-charcoal mb-2">No interview selected</h1>
          <p className="text-sm text-muted mb-5">
            Start a mock interview from the company preparation workspace.
          </p>
          <Link
            to={`/companies/${companyId}`}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-[8px] bg-primary text-white text-sm font-medium"
          >
            <ArrowLeft size={14} /> Back to company
          </Link>
        </div>
      </div>
    );
  }

  if (isCompleted && !feedback) {
    return (
      <div className="min-h-screen bg-warm">
        <div className="p-4 sm:p-6 lg:p-8 max-w-[1000px] mx-auto space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <button
              onClick={goToCompany}
              className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-charcoal"
            >
              <ArrowLeft size={14} /> Back to {company?.name || 'company'}
            </button>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-sage text-primary text-[11px] font-semibold self-start">
              Rule-based report · not AI generated
            </span>
          </div>

          <div className="bg-white border border-borderc rounded-[14px] p-5 shadow-card flex items-center gap-3">
            <CompanyLogo company={company} />
            <div>
              <h1 className="font-heading text-[18px] font-semibold text-charcoal">
                {company?.name || 'Company'} mock interview report
              </h1>
              <p className="text-[12.5px] text-muted">
                {targetRole} · {interviewTypeLabel(interview.interviewType)} · {interview.difficulty}
              </p>
            </div>
          </div>

          <InterviewReport
            report={report || interview.performanceReport}
            company={company}
            targetRole={targetRole}
            interviewType={interview.interviewType}
            difficulty={interview.difficulty}
            onRetake={retake}
            onBack={goToCompany}
            onReviewPreparation={() => navigate(`/companies/${company?.slug || companyId}`)}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-warm">
      <div className="p-4 sm:p-6 lg:p-8 max-w-[900px] mx-auto space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <button
            onClick={goToCompany}
            className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-charcoal"
          >
            <ArrowLeft size={14} /> Exit to {company?.name || 'company'}
          </button>
          <div className="flex items-center gap-2 text-[11px] text-muted">
            <Clock3 size={13} className="text-primary" /> Saved automatically
            <span className="px-2 py-0.5 rounded-full bg-sage text-primary font-semibold">Rule-based</span>
          </div>
        </div>

        <div className="bg-white border border-borderc rounded-[14px] p-5 sm:p-6 shadow-card">
          <div className="flex items-center gap-3 mb-4">
            <CompanyLogo company={company} size="sm" />
            <div>
              <h1 className="font-heading text-[17px] font-semibold text-charcoal">
                {company?.name || 'Company'} · {targetRole}
              </h1>
              <p className="text-xs text-muted">
                {interviewTypeLabel(interview.interviewType)} · {interview.difficulty} · {total} questions
              </p>
            </div>
          </div>

          <div className="mb-5">
            <div className="flex items-center justify-between text-xs text-muted mb-1.5">
              <span>
                {feedback ? `Question ${answered} of ${total}` : `Question ${Math.min(currentIndex + 1, total)} of ${total}`}
              </span>
              <span>{answered} answered</span>
            </div>
            <div className="h-2 bg-surface rounded-full overflow-hidden" role="progressbar" aria-valuenow={answered} aria-valuemin={0} aria-valuemax={total} aria-label="Interview questions answered">
              <div
                className="h-full bg-primary rounded-full transition-all"
                style={{ width: `${total ? (answered / total) * 100 : 0}%` }}
              />
            </div>
          </div>

          {error ? (
            <div role="alert" className="bg-error/10 border border-error/20 rounded-[8px] p-3 mb-4 flex items-start gap-2">
              <AlertCircle size={14} className="text-error mt-0.5 flex-shrink-0" />
              <p className="text-[12px] text-charcoal">{error}</p>
            </div>
          ) : null}

          {feedback ? (
            <div className="space-y-4">
              <div className="bg-sage/60 rounded-[10px] p-4">
                <div className="flex items-center justify-between gap-3 mb-2">
                  <div>
                    <p className="text-[11px] uppercase tracking-wide text-muted font-semibold">
                      Answer feedback
                    </p>
                    <p className="text-sm text-charcoal font-medium">
                      Rule-based score: <span className={scoreTone(feedback.qualityScore)}>{feedback.qualityScore}/100</span>
                    </p>
                  </div>
                  <span className="text-[10.5px] text-muted text-right max-w-[180px]">
                    Not semantic AI evaluation
                  </span>
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <FeedbackList title="Did well" items={feedback.didWell} icon={CheckCircle2} tone="text-success" />
                  <FeedbackList title="Issues" items={feedback.issues} icon={Lightbulb} tone="text-warning" />
                </div>
                <div className="mt-3">
                  <FeedbackList
                    title="Suggestions"
                    items={feedback.suggestions}
                    icon={ListChecks}
                    tone="text-primary"
                  />
                </div>
                {feedback.expectedConcepts?.length ? (
                  <div className="mt-3">
                    <p className="text-[12px] font-semibold text-charcoal mb-1.5">Expected concepts</p>
                    <div className="flex flex-wrap gap-1.5">
                      {feedback.expectedConcepts.map((concept) => (
                        <span key={concept} className="px-2 py-0.5 rounded-full bg-white text-primary text-[11px]">
                          {concept}
                        </span>
                      ))}
                    </div>
                  </div>
                ) : null}
                {feedback.betterResponse ? (
                  <div className="mt-3 bg-white rounded-[8px] p-3">
                    <p className="text-[12px] font-semibold text-charcoal mb-1">How to strengthen the answer</p>
                    <p className="text-[12px] text-muted">{feedback.betterResponse}</p>
                  </div>
                ) : null}
              </div>

              {report ? (
                <button
                  onClick={() => setFeedback(null)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-[8px] bg-primary text-white text-sm font-medium hover:bg-secondary"
                >
                  View final report <ArrowRight size={14} />
                </button>
              ) : (
                <button
                  onClick={nextQuestion}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-[8px] bg-primary text-white text-sm font-medium hover:bg-secondary"
                >
                  Next question <ArrowRight size={14} />
                </button>
              )}
            </div>
          ) : currentQuestion ? (
            <div>
              <div className="flex flex-wrap items-center gap-1.5 mb-3">
                <span className="px-2.5 py-1 rounded-full bg-sage text-primary text-[11px] font-medium">
                  {currentQuestion.category}
                </span>
                <span className="px-2.5 py-1 rounded-full bg-surface border border-borderc text-muted text-[11px]">
                  {currentQuestion.difficulty}
                </span>
                <span className="px-2.5 py-1 rounded-full bg-surface border border-borderc text-muted text-[11px]">
                  {interviewTypeLabel(currentQuestion.interviewType)}
                </span>
              </div>

              <h2 className="font-heading text-[19px] sm:text-[21px] font-semibold text-charcoal leading-snug mb-3">
                {currentQuestion.question}
              </h2>
              {currentQuestion.hint ? (
                <p className="text-[12px] text-muted bg-surface rounded-[8px] p-2.5 mb-3">
                  <span className="font-semibold text-charcoal">Hint:</span> {currentQuestion.hint}
                </p>
              ) : null}

              <label htmlFor="mock-answer" className="text-xs font-medium text-muted mb-1.5 block">
                Your answer
              </label>
              <textarea
                id="mock-answer"
                value={answer}
                onChange={(event) => setAnswer(event.target.value)}
                rows={9}
                placeholder="Write your answer. Use a concrete example and explain your reasoning where relevant."
                className="w-full px-3 py-3 rounded-[8px] bg-surface border border-borderc text-sm text-charcoal outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
              />
              <p className="text-[11px] text-muted mt-1">
                {answer.trim() ? `${answer.trim().split(/\s+/).length} words` : 'Expected concepts are hidden until you submit.'}
              </p>

              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mt-4">
                <button
                  onClick={endInterview}
                  disabled={completing || answered === 0}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-[8px] border border-borderc text-sm font-medium text-charcoal hover:bg-surface transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {completing ? <Loader2 size={14} className="animate-spin" /> : <Flag size={14} />}
                  End interview & view report
                </button>
                <button
                  onClick={submitAnswer}
                  disabled={!answer.trim() || submitting}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-[8px] bg-primary text-white text-sm font-medium hover:bg-secondary transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {submitting ? <Loader2 size={14} className="animate-spin" /> : <Mic size={14} />}
                  {submitting ? 'Evaluating…' : 'Submit answer'}
                </button>
              </div>
            </div>
          ) : (
            <div className="text-center py-8">
              <Mic size={22} className="text-muted mx-auto mb-2" />
              <p className="text-sm text-muted">No question is available for this interview.</p>
            </div>
          )}
        </div>

        <p className="text-[11px] text-muted text-center">
          Answers are evaluated with a deterministic rule-based engine using the expected concepts for each practice
          question. This is not a semantic AI assessment, and the questions are not actual company interview questions.
        </p>
      </div>
    </div>
  );
}
