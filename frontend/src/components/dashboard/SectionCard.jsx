export default function SectionCard({
  title,
  subtitle,
  action,
  children,
  className = '',
  bodyClassName = '',
}) {
  return (
    <section
      className={`bg-white border border-borderc rounded-card shadow-card overflow-hidden ${className}`}
    >
      {(title || action) && (
        <div className="flex items-start justify-between gap-3 px-5 pt-5 pb-3">
          <div className="min-w-0">
            {title ? (
              <h2 className="font-heading text-[16px] font-semibold text-charcoal leading-snug">
                {title}
              </h2>
            ) : null}
            {subtitle ? (
              <p className="text-[12px] text-muted mt-0.5 leading-snug">{subtitle}</p>
            ) : null}
          </div>
          {action ? <div className="flex-shrink-0">{action}</div> : null}
        </div>
      )}
      <div className={`px-5 pb-5 ${title ? '' : 'pt-5'} ${bodyClassName}`}>{children}</div>
    </section>
  );
}
