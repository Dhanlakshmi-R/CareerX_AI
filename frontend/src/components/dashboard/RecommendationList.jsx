import { Link } from 'react-router-dom';
import { ArrowRight, Lightbulb } from 'lucide-react';
import { recommendationTone } from '../../utils/dashboard';

const moduleLabels = {
  resume: 'Resume Analyzer',
  jobs: 'Job Matcher',
  skills: 'Skill Gap Analysis',
  learning: 'Learning roadmap',
  interview: 'Interview practice',
  preparation: 'Company preparation',
};

export default function RecommendationList({ recommendations = [], limit = 6 }) {
  const items = recommendations.slice(0, limit);

  if (!items.length) {
    return (
      <div className="flex items-start gap-3 rounded-input bg-sage/60 border border-borderc p-4">
        <Lightbulb size={18} className="text-primary flex-shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-medium text-charcoal">No urgent next step found</p>
          <p className="text-[12.5px] text-muted mt-0.5">
            Your saved modules do not currently produce a specific recommendation. Add a new resume
            analysis, job match or mock interview to refresh this list.
          </p>
        </div>
      </div>
    );
  }

  return (
    <ul className="space-y-2.5">
      {items.map((item) => {
        const tone = recommendationTone(item.priority);
        return (
          <li
            key={item.id}
            className="rounded-input border border-borderc bg-white p-3.5 hover:border-primary/25 transition-colors"
          >
            <div className="flex items-start gap-3">
              <span className={`mt-1.5 w-2 h-2 rounded-full flex-shrink-0 ${tone.dot}`} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mb-1">
                  <span className="text-[10px] uppercase tracking-wide font-semibold text-muted">
                    {moduleLabels[item.module] || item.module}
                  </span>
                  <span className={`text-[10px] font-medium ${tone.text}`}>{tone.label}</span>
                </div>
                <p className="text-[13.5px] font-semibold text-charcoal leading-snug">{item.title}</p>
                <p className="text-[12px] text-muted mt-1 leading-relaxed">{item.description}</p>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2">
                  {item.evidence ? (
                    <span className="text-[11px] text-muted">{item.evidence}</span>
                  ) : null}
                  <Link
                    to={item.href}
                    className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-primary hover:underline"
                  >
                    {item.action} <ArrowRight size={12} />
                  </Link>
                </div>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
