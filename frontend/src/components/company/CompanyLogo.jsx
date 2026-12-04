const sizeClasses = {
  sm: 'w-9 h-9 rounded-[9px] text-[11px]',
  md: 'w-12 h-12 rounded-[12px] text-sm',
  lg: 'w-16 h-16 rounded-[14px] text-lg',
};

export default function CompanyLogo({ company, size = 'md', className = '' }) {
  if (!company) return null;
  return (
    <div
      className={`${sizeClasses[size]} flex items-center justify-center font-heading font-bold text-white flex-shrink-0 ${className}`}
      style={{ backgroundColor: company.logo?.color || '#244B35' }}
      aria-hidden="true"
    >
      {company.logo?.initials || company.name?.slice(0, 2).toUpperCase()}
    </div>
  );
}
