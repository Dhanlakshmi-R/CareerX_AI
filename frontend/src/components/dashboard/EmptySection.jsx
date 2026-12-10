import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

export default function EmptySection({
  icon: Icon,
  title,
  description,
  actionLabel,
  actionHref,
  compact = false,
}) {
  return (
    <div className={`text-center ${compact ? 'py-3' : 'py-6'}`}>
      {Icon ? (
        <div className="w-10 h-10 rounded-full bg-sage flex items-center justify-center mx-auto mb-2.5">
          <Icon size={17} className="text-primary" />
        </div>
      ) : null}
      <p className="text-sm font-medium text-charcoal mb-1">{title}</p>
      <p className="text-[12.5px] text-muted max-w-sm mx-auto leading-relaxed">{description}</p>
      {actionLabel && actionHref ? (
        <Link
          to={actionHref}
          className="inline-flex items-center gap-1.5 mt-3 px-3.5 py-2 rounded-input border border-borderc text-primary text-[12.5px] font-medium hover:bg-sage transition-colors"
        >
          {actionLabel} <ArrowRight size={13} />
        </Link>
      ) : null}
    </div>
  );
}
