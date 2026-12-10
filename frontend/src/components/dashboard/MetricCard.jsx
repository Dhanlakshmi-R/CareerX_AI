import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';

export default function MetricCard({ label, value, hint, icon: Icon, href, tone = 'text-primary' }) {
  const content = (
    <>
      <div className="flex items-start justify-between gap-2 mb-2">
        <span className="text-xs text-muted font-medium leading-snug">{label}</span>
        {Icon ? (
          <span className="w-8 h-8 rounded-lg bg-sage flex items-center justify-center flex-shrink-0">
            <Icon size={15} className={tone} />
          </span>
        ) : null}
      </div>
      <div className="font-heading text-[22px] leading-none font-bold text-charcoal">{value}</div>
      {hint ? <p className="text-[11.5px] text-muted mt-2 leading-snug">{hint}</p> : null}
      {href ? (
        <span className="mt-2 inline-flex items-center gap-1 text-[11.5px] font-medium text-primary">
          View <ArrowUpRight size={12} />
        </span>
      ) : null}
    </>
  );

  if (href) {
    return (
      <Link
        to={href}
        className="block bg-white border border-borderc rounded-card p-4 shadow-card hover:border-primary/30 hover:shadow-panel transition-all"
      >
        {content}
      </Link>
    );
  }

  return <div className="bg-white border border-borderc rounded-card p-4 shadow-card">{content}</div>;
}
