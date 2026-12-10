export const INTERVIEW_TYPES = [
  {
    id: 'technical',
    label: 'Technical',
    description: 'Role fundamentals, concepts and applied knowledge.',
  },
  {
    id: 'coding',
    label: 'Coding Concepts',
    description: 'Problem solving, data structures and spoken coding reasoning.',
  },
  {
    id: 'project',
    label: 'Project Discussion',
    description: 'Questions about the projects and experience on your resume.',
  },
  {
    id: 'hr',
    label: 'HR',
    description: 'Motivation, company fit, career goals and professional scenarios.',
  },
  {
    id: 'behavioral',
    label: 'Behavioural',
    description: 'STAR-style examples about teamwork, conflict, deadlines and learning.',
  },
  {
    id: 'mixed',
    label: 'Mixed Interview',
    description: 'A blend of technical, project, company and behavioural questions.',
  },
];

export const DIFFICULTIES = ['Beginner', 'Intermediate', 'Advanced'];

export const ROLE_OPTIONS = [
  { id: 'software-engineer', title: 'Software Engineer' },
  { id: 'frontend-developer', title: 'Frontend Developer' },
  { id: 'backend-developer', title: 'Backend Developer' },
  { id: 'full-stack-developer', title: 'Full Stack Developer' },
  { id: 'data-analyst', title: 'Data Analyst' },
  { id: 'data-scientist', title: 'Data Scientist' },
  { id: 'ai-ml-engineer', title: 'AI/ML Engineer' },
  { id: 'java-developer', title: 'Java Developer' },
  { id: 'cloud-engineer', title: 'Cloud Engineer' },
  { id: 'cybersecurity-analyst', title: 'Cybersecurity Analyst' },
];

export const STATUS_STYLES = {
  'Not Started': 'bg-surface text-muted border-borderc',
  'In Progress': 'bg-warning/10 text-warning border-warning/20',
  Completed: 'bg-success/10 text-success border-success/20',
};

export const IMPORTANCE_STYLES = {
  High: 'bg-error/10 text-error',
  Medium: 'bg-warning/10 text-warning',
  Low: 'bg-sage text-primary',
};

export const interviewTypeLabel = (id) =>
  INTERVIEW_TYPES.find((entry) => entry.id === id)?.label || id || 'Interview';

export const formatDate = (value) => {
  if (!value) return '';
  try {
    return new Date(value).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return '';
  }
};
