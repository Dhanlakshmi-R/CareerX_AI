import { Award, CheckCircle2, ChevronDown, Lightbulb, ListChecks, Target, TrendingUp } from 'lucide-react';
import { interviewTypeLabel } from '../../data/interviewPreparation';

const scoreTone = (score) => {
  if (score == null) return 'text-muted';
  if (score >= 70) return 'text-success';
  if (score >= 45) return 'text-warning';
  return 'text-error';
};

function DimensionBar({ label, score }) {
  if (score == null) return null;
  return (
    <div>
      <div className="flex items-center justify-between text-xs mb-1">
        <span className="text-muted">{label}</span>
        <span className={`font-semibold ${scoreTone(score)}`}>{score}%</span>
      </div>
      <div className="h-1.5 bg-surface rounded-full overflow-hidden">
        <div className="h-full bg-primary rounded-full" style={{ width: `${Math.max(0, Math.min(100, score))}%` }} />
      </div>
    </div>
  );
}

function FeedbackList({ title, items, tone = 'muted', icon: Icon }) {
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

export default function InterviewReport({
  report,
  company,
  targetRole,
  interviewType,
  difficulty,
  onRetake,
  onBack,
  onReviewPreparation,
}) {
  if (!report) {
    return (
      <div className="bg-white border border-borderc rounded-[14px] p-8 text-center shadow-card">
        <Target size={26} className="text-muted mx-auto mb-3" />
        <h2 className="font-heading text-[16px] font-semibold text-charcoal mb-1">No report available</h2>
        <p className="text-sm text-muted">
          Answer at least one question to generate a rule-based performance report.
        </p>
      </div>
    );
  }

  const overall = report.overallScore;
  const dimensions = (report.dimensions || []).filter((entry) => entry.score != null);

  return (
    <div className="space-y-5">
      <section className="bg-white border border-borderc rounded-[14px] p-5 sm:p-6 shadow-card">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          <div className="flex items-center gap-4">
            <div className="w-20 h-20 rounded-full border-4 border-primary flex items-center justify-center flex-shrink-0">
              <span className="font-heading text-[24px] font-bold text-charcoal">{overall ?? '—'}</span>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wide text-muted font-semibold">Overall rule-based score</p>
              <p className="text-sm text-muted mt-1">
                {report.answeredCount} of {report.totalQuestions} questions answered
              </p>
              <p className="text-sm text-muted">
                {company?.name || 'Company'} · {targetRole || 'Role'} · {interviewTypeLabel(interviewType)}
              </p>
              <p className="text-xs text-muted mt-1">{difficulty} difficulty</p>
            </div>
          </div>
          <div className="flex-1 grid sm:grid-cols-2 gap-3">
            {dimensions.slice(0, 6).map((entry) => (
              <DimensionBar key={entry.key} label={entry.label} score={entry.score} />
            ))}
          </div>
        </div>
        <p className="mt-4 pt-3 border-t border-borderc text-[12px] text-muted">{report.summary}</p>
        <p className="mt-2 text-[11px] text-muted">{report.evaluationNote}</p>
      </section>

      <div className="grid md:grid-cols-2 gap-5">
        <section className="bg-white border border-borderc rounded-[14px] p-5 shadow-card">
          <h2 className="font-heading text-[16px] font-semibold text-charcoal mb-3 flex items-center gap-2">
            <TrendingUp size={16} className="text-success" /> Strong areas
          </h2>
          {report.strongAreas?.length ? (
            <div className="flex flex-wrap gap-1.5">
              {report.strongAreas.map((area) => (
                <span key={area} className="px-2.5 py-1 rounded-full bg-success/10 text-success text-[12px] font-medium">
                  {area}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted">Not enough answered questions to identify a strong area yet.</p>
          )}
          <div className="mt-4">
            <FeedbackList title="What you did well" items={report.questionFeedback?.[0]?.evaluation?.didWell?.slice(0, 2)} icon={CheckCircle2} tone="text-success" />
          </div>
        </section>

        <section className="bg-white border border-borderc rounded-[14px] p-5 shadow-card">
          <h2 className="font-heading text-[16px] font-semibold text-charcoal mb-3 flex items-center gap-2">
            <Target size={16} className="text-warning" /> Focus next on
          </h2>
          {report.weakAreas?.length ? (
            <div className="flex flex-wrap gap-1.5">
              {report.weakAreas.map((area) => (
                <span key={area} className="px-2.5 py-1 rounded-full bg-warning/10 text-warning text-[12px] font-medium">
                  {area}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted">No weak category was detected from the submitted answers.</p>
          )}
          {report.missingConcepts?.length ? (
            <div className="mt-4">
              <p className="text-[12px] font-semibold text-charcoal mb-1.5">Concepts to revise</p>
              <div className="flex flex-wrap gap-1.5">
                {report.missingConcepts.map((concept) => (
                  <span key={concept} className="px-2 py-1 rounded-[6px] bg-surface border border-borderc text-[11px] text-muted">
                    {concept}
                  </span>
                ))}
              </div>
            </div>
          ) : null}
        </section>
      </div>

      <section className="bg-white border border-borderc rounded-[14px] p-5 shadow-card">
        <h2 className="font-heading text-[16px] font-semibold text-charcoal mb-3 flex items-center gap-2">
          <Award size={16} className="text-primary" /> Recommended next steps
        </h2>
        <ul className="space-y-2">
          {(report.recommendedNextSteps || []).map((step) => (
            <li key={step} className="text-sm text-muted flex items-start gap-2">
              <ListChecks size={14} className="text-primary mt-0.5 flex-shrink-0" /> {step}
            </li>
          ))}
        </ul>
      </section>

      <section className="bg-white border border-borderc rounded-[14px] p-5 shadow-card">
        <h2 className="font-heading text-[16px] font-semibold text-charcoal mb-1">Question-by-question feedback</h2>
        <p className="text-[12px] text-muted mb-3">
          Expected concepts are shown only after submission. Use them to review, not to memorise a single answer.
        </p>
        <div className="space-y-2">
          {(report.questionFeedback || []).map((entry, index) => (
            <details key={entry.questionId} className="group border border-borderc rounded-[10px] overflow-hidden">
              <summary className="flex items-center justify-between gap-3 p-3 cursor-pointer bg-surface hover:bg-sage/60 transition-colors">
                <span className="text-sm font-medium text-charcoal">
                  {index + 1}. {entry.question}
                </span>
                <span className="flex items-center gap-2 flex-shrink-0">
                  <span className={`text-xs font-semibold ${scoreTone(entry.evaluation?.qualityScore)}`}>
                    {entry.evaluation?.qualityScore ?? '—'}
                  </span>
                  <ChevronDown size={14} className="text-muted group-open:rotate-180 transition-transform" />
                </span>
              </summary>
              <div className="p-4 space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  <span className="px-2 py-0.5 rounded-full bg-sage text-primary text-[11px] font-medium">
                    {entry.category}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-surface border border-borderc text-muted text-[11px]">
                    {entry.difficulty}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                      entry.answered ? 'bg-success/10 text-success' : 'bg-warning/10 text-warning'
                    }`}
                  >
                    {entry.answered ? 'Answered' : 'Not answered'}
                  </span>
                </div>
                {entry.answer ? (
                  <div>
                    <p className="text-[12px] font-semibold text-charcoal mb-1">Your answer</p>
                    <p className="text-[12.5px] text-muted whitespace-pre-wrap bg-surface rounded-[8px] p-3">
                      {entry.answer}
                    </p>
                  </div>
                ) : null}
                {entry.evaluation ? (
                  <>
                    <div className="grid sm:grid-cols-2 gap-3">
                      <FeedbackList title="Did well" items={entry.evaluation.didWell} icon={CheckCircle2} tone="text-success" />
                      <FeedbackList title="Issues" items={entry.evaluation.issues} icon={Lightbulb} tone="text-warning" />
                    </div>
                    <FeedbackList title="Suggestions" items={entry.evaluation.suggestions} icon={ListChecks} tone="text-primary" />
                    {entry.evaluation.expectedConcepts?.length ? (
                      <div>
                        <p className="text-[12px] font-semibold text-charcoal mb-1">Expected concepts</p>
                        <div className="flex flex-wrap gap-1.5">
                          {entry.evaluation.expectedConcepts.map((concept) => (
                            <span key={concept} className="px-2 py-0.5 rounded-full bg-sage text-primary text-[11px]">
                              {concept}
                            </span>
                          ))}
                        </div>
                      </div>
                    ) : null}
                    {entry.evaluation.betterResponse ? (
                      <div className="bg-sage/60 rounded-[8px] p-3">
                        <p className="text-[12px] font-semibold text-charcoal mb-1">How to strengthen the answer</p>
                        <p className="text-[12px] text-muted">{entry.evaluation.betterResponse}</p>
                      </div>
                    ) : null}
                  </>
                ) : null}
              </div>
            </details>
          ))}
        </div>
      </section>

      <div className="bg-white border border-borderc rounded-[14px] p-5 shadow-card">
        <div className="flex flex-col sm:flex-row gap-3">
          {onRetake ? (
            <button
              onClick={onRetake}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[8px] bg-primary text-white text-sm font-medium hover:bg-secondary transition-colors"
            >
              Start another mock interview
            </button>
          ) : null}
          {onReviewPreparation ? (
            <button
              onClick={onReviewPreparation}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[8px] border border-borderc text-charcoal text-sm font-medium hover:bg-surface transition-colors"
            >
              Review preparation topics
            </button>
          ) : null}
          {onBack ? (
            <button
              onClick={onBack}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[8px] border border-borderc text-charcoal text-sm font-medium hover:bg-surface transition-colors"
            >
              Back to company
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
