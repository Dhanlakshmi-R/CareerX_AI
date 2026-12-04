import { Info } from 'lucide-react';

export default function DemoBadge({ children = 'Demo data', className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-warning/10 text-warning text-[11px] font-medium ${className}`}
    >
      <Info size={11} /> {children}
    </span>
  );
}
