export const formatDate = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
};

export const formatShortDate = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
};

export const scoreTone = (score) => {
  if (score === null || score === undefined) return 'text-muted';
  if (score >= 70) return 'text-success';
  if (score >= 45) return 'text-warning';
  return 'text-error';
};

export const scoreBadgeTone = (score) => {
  if (score === null || score === undefined) return 'bg-surface text-muted border-borderc';
  if (score >= 70) return 'bg-[#EAF3ED] text-success border-[#D3E7DA]';
  if (score >= 45) return 'bg-[#FBF3E5] text-warning border-[#EEDFC2]';
  return 'bg-[#FBECEB] text-error border-[#F0D3D1]';
};

export const recommendationTone = (priority) => {
  if (priority === 'high') return { dot: 'bg-error', label: 'High priority', text: 'text-error' };
  if (priority === 'low') return { dot: 'bg-success', label: 'Optional', text: 'text-success' };
  return { dot: 'bg-warning', label: 'Recommended', text: 'text-warning' };
};

export const percentLabel = (value) =>
  typeof value === 'number' && Number.isFinite(value) ? `${value}%` : '—';

export const scoreLabel = (value) =>
  typeof value === 'number' && Number.isFinite(value) ? `${value}/100` : 'Not available';

export const clampPercent = (value) => {
  const number = Number(value);
  if (!Number.isFinite(number)) return 0;
  return Math.max(0, Math.min(100, Math.round(number)));
};

export const MODULE_LINKS = {
  resume: '/resume',
  jobs: '/ats',
  skills: '/skill-gap',
  learning: '/skill-gap',
  interview: '/companies',
  preparation: '/companies',
};
