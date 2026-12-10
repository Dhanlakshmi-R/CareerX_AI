import { clampPercent } from '../../utils/dashboard';

export default function ProgressRing({
  value,
  size = 148,
  stroke = 12,
  label = 'Overall',
  sublabel = '',
}) {
  const available = typeof value === 'number' && Number.isFinite(value);
  const percent = available ? clampPercent(value) : 0;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (percent / 100) * circumference;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" role="img" aria-label={`${label}: ${available ? `${percent}%` : 'not available'}`}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#EDF1EB"
          strokeWidth={stroke}
        />
        {available ? (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#244B35"
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-[stroke-dashoffset] duration-700"
          />
        ) : null}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4">
        <span className="font-heading text-[26px] font-bold leading-none text-charcoal">
          {available ? `${percent}%` : '—'}
        </span>
        <span className="text-[10px] uppercase tracking-wide text-muted font-semibold mt-1.5">
          {label}
        </span>
        {sublabel ? <span className="text-[10.5px] text-muted mt-1 leading-tight">{sublabel}</span> : null}
      </div>
    </div>
  );
}
