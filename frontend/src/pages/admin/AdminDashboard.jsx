import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Building2,
  MessageSquare,
  Star,
  ArrowRight,
  RefreshCw,
  AlertCircle,
  Inbox,
  UserPlus,
  Clock3,
  Megaphone,
} from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';

const formatDate = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

const initials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || 'S';

function RatingStars({ rating = 0 }) {
  const filled = Math.round(Number(rating) || 0);
  return (
    <div
      className="flex items-center justify-end gap-0.5"
      role="img"
      aria-label={`${rating} out of 5 rating`}
    >
      {[1, 2, 3, 4, 5].map((value) => (
        <Star
          key={value}
          size={13}
          aria-hidden="true"
          className={value <= filled ? 'text-warning fill-warning' : 'text-borderc'}
        />
      ))}
    </div>
  );
}

function EmptyState({ icon: Icon, title, description }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-10 px-4">
      <div className="w-11 h-11 rounded-full bg-surface flex items-center justify-center mb-3">
        <Icon size={20} className="text-muted" aria-hidden="true" />
      </div>
      <p className="text-sm font-semibold text-charcoal">{title}</p>
      <p className="text-xs text-muted mt-1 max-w-xs">{description}</p>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-live="polite">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <div className="h-3 w-28 bg-surface rounded animate-pulse" />
          <div className="h-8 w-64 max-w-full bg-surface rounded animate-pulse" />
          <div className="h-4 w-80 max-w-full bg-surface rounded animate-pulse" />
        </div>
        <div className="h-10 w-28 bg-surface rounded-[8px] animate-pulse" />
      </div>

      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[0, 1, 2, 3].map((item) => (
          <div
            key={item}
            className="bg-white border border-borderc rounded-[14px] p-5 shadow-card"
          >
            <div className="flex items-start justify-between mb-4">
              <div className="h-3 w-24 bg-surface rounded animate-pulse" />
              <div className="w-10 h-10 rounded-[10px] bg-surface animate-pulse" />
            </div>
            <div className="h-8 w-20 bg-surface rounded animate-pulse" />
            <div className="h-3 w-32 bg-surface rounded animate-pulse mt-3" />
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {[0, 1].map((item) => (
          <div
            key={item}
            className="bg-white border border-borderc rounded-[14px] p-5 shadow-card"
          >
            <div className="h-5 w-40 bg-surface rounded animate-pulse mb-5" />
            <div className="space-y-4">
              {[0, 1, 2, 3].map((row) => (
                <div key={row} className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-surface animate-pulse" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3 w-1/2 bg-surface rounded animate-pulse" />
                    <div className="h-3 w-2/3 bg-surface rounded animate-pulse" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      <span className="sr-only">Loading dashboard</span>
    </div>
  );
}

export default function AdminDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [lastUpdated, setLastUpdated] = useState(null);

  const fetchStats = async ({ silent = false } = {}) => {
    if (silent) setRefreshing(true);
    else setLoading(true);
    setError('');
    try {
      const { data: payload } = await api.get('/admin/stats');
      setData(payload);
      setLastUpdated(new Date());
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load dashboard statistics.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  if (loading) return <DashboardSkeleton />;

  if (error) {
    return (
      <div className="bg-white border border-borderc rounded-[14px] p-10 text-center shadow-card">
        <div className="w-12 h-12 rounded-full bg-error/10 flex items-center justify-center mx-auto mb-3">
          <AlertCircle size={20} className="text-error" aria-hidden="true" />
        </div>
        <h2 className="font-heading text-[18px] font-semibold text-charcoal mb-1">
          Could not load the dashboard
        </h2>
        <p className="text-sm text-muted mb-5">{error}</p>
        <button
          type="button"
          onClick={() => fetchStats()}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[8px] bg-primary text-white text-sm font-medium hover:bg-secondary transition-colors"
        >
          <RefreshCw size={14} aria-hidden="true" /> Try again
        </button>
      </div>
    );
  }

  const stats = data?.stats || {};
  const recentStudents = data?.recentStudents || [];
  const recentFeedback = data?.recentFeedback || [];
  const totalFeedback = stats?.feedback?.total || 0;
  const averageRating = stats?.feedback?.averageRating;
  const hasRating = typeof averageRating === 'number';

  const statCards = [
    {
      label: 'Total registered students',
      value: (stats?.students?.total ?? 0).toLocaleString(),
      hint: `${(stats?.students?.active ?? 0).toLocaleString()} active accounts`,
      icon: Users,
    },
    {
      label: 'Active companies',
      value: (stats?.companies?.active ?? 0).toLocaleString(),
      hint: `${(stats?.companies?.total ?? 0).toLocaleString()} in the directory`,
      icon: Building2,
    },
    {
      label: 'Feedback submissions',
      value: totalFeedback.toLocaleString(),
      hint: totalFeedback ? 'Student feedback received' : 'No feedback received yet',
      icon: MessageSquare,
    },
    {
      label: 'Average feedback rating',
      value: hasRating ? averageRating.toFixed(1) : '—',
      hint: hasRating
        ? `Out of 5 · ${totalFeedback} submission${totalFeedback === 1 ? '' : 's'}`
        : 'No ratings yet',
      icon: Star,
    },
    {
      label: 'Published announcements',
      value: (stats?.announcements?.published ?? 0).toLocaleString(),
      hint: `${(stats?.announcements?.total ?? 0).toLocaleString()} total announcements`,
      icon: Megaphone,
    },
  ];

  const quickLinks = [
    {
      to: '/admin/companies',
      label: 'Company Management',
      description: 'Review the company directory',
      icon: Building2,
    },
    {
      to: '/admin/students',
      label: 'Student Management',
      description: 'Monitor student accounts',
      icon: Users,
    },
    {
      to: '/admin/feedback',
      label: 'Student Feedback',
      description: 'See what students are saying',
      icon: MessageSquare,
    },
    {
      to: '/admin/announcements',
      label: 'Announcements',
      description: 'Placement updates and notices',
      icon: Megaphone,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-sm font-medium text-primary">Admin overview</p>
          <h1 className="font-heading text-[26px] sm:text-[28px] font-bold text-charcoal mt-1">
            Welcome back, CareerX Administrator
          </h1>
          <p className="text-sm text-muted mt-1 max-w-2xl">
            {user?.name ? `Signed in as ${user.name}. ` : ''}
            A live view of student activity, company readiness and feedback across CareerX.
          </p>
        </div>
        <div className="flex items-center gap-3 self-start">
          {lastUpdated && (
            <span className="hidden sm:flex items-center gap-1.5 text-xs text-muted">
              <Clock3 size={13} aria-hidden="true" />
              Updated{' '}
              {lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
          )}
          <button
            type="button"
            onClick={() => fetchStats({ silent: true })}
            disabled={refreshing}
            className="flex items-center gap-1.5 px-4 py-2 rounded-[8px] border border-borderc text-sm font-medium text-charcoal hover:bg-surface transition-colors disabled:opacity-50"
          >
            <RefreshCw
              size={14}
              className={refreshing ? 'animate-spin' : ''}
              aria-hidden="true"
            />
            Refresh
          </button>
        </div>
      </div>

      <section aria-label="Key metrics" className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="bg-white border border-borderc rounded-[14px] p-5 shadow-card hover:shadow-panel transition-shadow"
            >
              <div className="flex items-start justify-between gap-3 mb-4">
                <p className="text-sm text-muted">{card.label}</p>
                <div className="w-10 h-10 rounded-[10px] bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <Icon size={20} className="text-primary" aria-hidden="true" />
                </div>
              </div>
              <p className="font-heading text-[30px] leading-none font-bold text-charcoal">
                {card.value}
                {card.label === 'Average feedback rating' && hasRating && (
                  <span className="text-base font-semibold text-muted"> / 5</span>
                )}
              </p>
              <p className="text-xs text-muted mt-2">{card.hint}</p>
            </div>
          );
        })}
      </section>

      <div className="grid lg:grid-cols-2 gap-6">
        <section className="bg-white border border-borderc rounded-[14px] p-5 shadow-card">
          <div className="flex items-center justify-between gap-3 mb-1">
            <div className="flex items-center gap-2">
              <UserPlus size={17} className="text-primary" aria-hidden="true" />
              <h2 className="font-heading text-[17px] font-semibold text-charcoal">
                Recent student registrations
              </h2>
            </div>
            <Link
              to="/admin/students"
              className="text-xs font-medium text-primary hover:text-secondary inline-flex items-center gap-1"
            >
              View all <ArrowRight size={13} aria-hidden="true" />
            </Link>
          </div>

          {recentStudents.length === 0 ? (
            <EmptyState
              icon={Inbox}
              title="No student registrations yet"
              description="New student accounts will appear here as they sign up."
            />
          ) : (
            <ul className="divide-y divide-borderc mt-2">
              {recentStudents.map((student) => (
                <li key={student.id} className="flex items-center gap-3 py-3 first:pt-1 last:pb-0">
                  <div className="w-9 h-9 rounded-full bg-sage text-primary flex items-center justify-center font-heading font-semibold text-sm flex-shrink-0">
                    {initials(student.name)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-charcoal truncate">{student.name}</p>
                    <p className="text-xs text-muted truncate">{student.email}</p>
                  </div>
                  <span className="text-[11px] text-muted whitespace-nowrap">
                    {formatDate(student.createdAt)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="bg-white border border-borderc rounded-[14px] p-5 shadow-card">
          <div className="flex items-center justify-between gap-3 mb-1">
            <div className="flex items-center gap-2">
              <MessageSquare size={17} className="text-primary" aria-hidden="true" />
              <h2 className="font-heading text-[17px] font-semibold text-charcoal">
                Recent feedback activity
              </h2>
            </div>
            <Link
              to="/admin/feedback"
              className="text-xs font-medium text-primary hover:text-secondary inline-flex items-center gap-1"
            >
              View all <ArrowRight size={13} aria-hidden="true" />
            </Link>
          </div>

          {recentFeedback.length === 0 ? (
            <EmptyState
              icon={Inbox}
              title="No feedback submissions yet"
              description="Student feedback and ratings will appear here once submissions open."
            />
          ) : (
            <ul className="divide-y divide-borderc mt-2">
              {recentFeedback.map((entry) => (
                <li key={entry.id} className="py-3 first:pt-1 last:pb-0">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-charcoal truncate">
                        {entry.student?.name || 'Former student'}
                      </p>
                      <p className="text-xs text-muted truncate">
                        {entry.student?.email || 'Account removed'}
                      </p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <RatingStars rating={entry.rating} />
                      <p className="text-[11px] text-muted mt-1">
                        {formatDate(entry.createdAt)}
                      </p>
                    </div>
                  </div>
                  {entry.message && (
                    <p className="text-sm text-muted mt-2 line-clamp-2">{entry.message}</p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="bg-white border border-borderc rounded-[14px] p-5 shadow-card">
        <div className="flex items-center justify-between gap-3 mb-4">
          <h2 className="font-heading text-[17px] font-semibold text-charcoal">
            Quick navigation
          </h2>
          <span className="text-xs text-muted">Manage the portal from one place</span>
        </div>
        <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-3">
          {quickLinks.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className="group flex items-center gap-3 p-4 bg-surface border border-borderc rounded-[10px] hover:bg-white hover:border-primary/30 transition-all"
              >
                <div className="w-10 h-10 rounded-[10px] bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <Icon size={19} className="text-primary" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-charcoal text-sm truncate">{item.label}</p>
                  <p className="text-xs text-muted truncate">{item.description}</p>
                </div>
                <ArrowRight
                  size={15}
                  className="text-muted group-hover:text-primary transition-colors flex-shrink-0"
                  aria-hidden="true"
                />
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
