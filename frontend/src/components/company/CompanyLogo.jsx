const sizeClasses = {
  sm: 'w-9 h-9 rounded-[9px] text-[11px]',
  md: 'w-12 h-12 rounded-[12px] text-sm',
  lg: 'w-16 h-16 rounded-[14px] text-lg',
};

const COLORS = ['#244B35', '#35664A', '#3E6B54', '#2E5A43', '#4A7560', '#1F4230'];

const colorFor = (name = '') => {
  const total = [...String(name)].reduce((sum, character) => sum + character.charCodeAt(0), 0);
  return COLORS[total % COLORS.length];
};

export default function CompanyLogo({ company, size = 'md', className = '' }) {
  if (!company) return null;
  const initials =
    company.logo?.initials ||
    String(company.name || '')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((word) => word[0])
      .join('')
      .toUpperCase() ||
    'CO';
  return (
    <div
      className={`${sizeClasses[size]} flex items-center justify-center font-heading font-bold text-white flex-shrink-0 ${className}`}
      style={{ backgroundColor: company.logo?.color || colorFor(company.name) }}
      aria-hidden="true"
    >
      {initials}
    </div>
  );
}
