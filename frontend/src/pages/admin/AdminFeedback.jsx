import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BarChart3,
  CalendarDays,
  CheckCircle2,
  Filter,
  Inbox,
  Loader2,
  MessageSquare,
  RefreshCw,
  Search,
  Star,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import api from '../../services/api';

const PAGE_SIZE = 20;
const CHART_COLORS = ['#C65C55', '#C28A36', '#8C9A88', '#5E8C70', '#244B35'];

const CATEGORY_LABELS = {
  general: 'General',
  resume: 'Resume',
  interview: 'Interview',
  companies: 'Companies',
  support: 'Support',
};

const formatDate = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
};

function Stars({ rating }) {
  return (
    <div className="flex items-center gap-0.5" role="img" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          size={14}
          className={star <= rating ? 'text-warning fill-warning' : 'text-borderc'}
          aria-hidden="true"
        />
      ))}
    </div>
  );
}

function StatCard({ label, value, hint, icon: Icon }) {
  return (
    <div className="bg-white border border-borderc rounded-[14px] p-5 shadow-card">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-muted">{label}</p>
          <p className="font-heading text-[28px] leading-none font-bold text-charcoal mt-2">
            {value}
          </p>
          {hint && <p className="text-xs text-muted mt-2">{hint}</p>}
        </div>
        <div className="w-10 h-10 rounded-[10px] bg-primary/10 flex items-center justify-center flex-shrink-0">
          <Icon size={19} className="text-primary" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}

export default function AdminFeedback() {
  const [feedback, setFeedback] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [search, setSearch] = useState('');
  const [ratingFilter, setRatingFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [busyId, setBusyId] = useState('');

  const fetchStats = useCallback(async () => {
    try {
      setStatsLoading(true);
      const { data } = await api.get('/admin/feedback/stats');
      setStats(data);
    } catch (err) {
      setNotice(err.response?.data?.message || 'Could not load feedback analytics.');
    } finally {
      setStatsLoading(false);
    }
  }, []);

  const fetchFeedback = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const params = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) });
      if (search.trim()) params.append('search', search.trim());
      if (ratingFilter !== 'all') params.append('rating', ratingFilter);
      if (statusFilter !== 'all') params.append('status', statusFilter);
      if (from) params.append('from', from);
      if (to) params.append('to', to);

      const { data } = await api.get(`/admin/feedback?${params.toString()}`);
      setFeedback(Array.isArray(data.feedback) ? data.feedback : []);
      setTotal(data.total || 0);
      setTotalPages(data.totalPages || 1);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load student feedback.');
    } finally {
      setLoading(false);
    }
  }, [page, search, ratingFilter, statusFilter, from, to]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  useEffect(() => {
    fetchFeedback();
  }, [fetchFeedback]);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(''), 5000);
    return () => clearTimeout(timer);
  }, [notice]);

  const chartData = useMemo(
    () =>
      (stats?.distribution || []).map((entry) => ({
        label: `${entry.rating}★`,
        rating: entry.rating,
        count: entry.count,
      })),
    [stats]
  );

  const resetFilters = () => {
    setSearch('');
    setRatingFilter('all');
    setStatusFilter('all');
    setFrom('');
    setTo('');
    setPage(1);
  };

  const markReviewed = async (entry) => {
    try {
      setBusyId(entry.id);
      await api.patch(`/admin/feedback/${entry.id}/review`, { status: 'reviewed' });
      setNotice('Feedback marked as reviewed.');
      await Promise.all([fetchFeedback(), fetchStats()]);
    } catch (err) {
      setNotice(err.response?.data?.message || 'Could not update feedback.');
    } finally {
      setBusyId('');
    }
  };

  const hasFilters = search || ratingFilter !== 'all' || statusFilter !== 'all' || from || to;
  const average = stats?.averageRating;
  const reviewed = stats?.statusCounts?.reviewed || 0;
  const resolved = stats?.statusCounts?.resolved || 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div>
          <h1 className="font-heading text-[24px] font-bold text-charcoal mb-1">Student Feedback</h1>
          <p className="text-sm text-muted max-w-2xl">
            Read what students say about CareerX, review ratings and spot the most common
            improvement areas.
          </p>
        </div>
        <button
          type="button"
          onClick={() => Promise.all([fetchFeedback(), fetchStats()])}
          disabled={loading}
          className="self-start flex items-center gap-1.5 px-4 py-2 rounded-[8px] border border-borderc text-sm font-medium text-charcoal hover:bg-surface transition-colors disabled:opacity-40"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
        </button>
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-[10px] border border-borderc bg-sage px-4 py-3 text-sm text-primary">
          <CheckCircle2 size={16} /> {notice}
        </div>
      )}

      <section className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4" aria-label="Feedback totals">
        <StatCard
          label="Total submissions"
          value={(stats?.total || 0).toLocaleString()}
          hint="All feedback received"
          icon={MessageSquare}
        />
        <StatCard
          label="Average rating"
          value={typeof average === 'number' ? average.toFixed(1) : '—'}
          hint={typeof average === 'number' ? 'Out of 5 stars' : 'No ratings yet'}
          icon={Star}
        />
        <StatCard
          label="Reviewed"
          value={(reviewed + resolved).toLocaleString()}
          hint={`${stats?.statusCounts?.new || 0} awaiting review`}
          icon={CheckCircle2}
        />
        <StatCard
          label="Needs attention"
          value={(stats?.statusCounts?.new || 0).toLocaleString()}
          hint="New submissions to review"
          icon={Inbox}
        />
      </section>

      <div className="grid lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] gap-6">
        <section className="bg-white border border-borderc rounded-[14px] p-5 shadow-card">
          <div className="flex items-center gap-2 mb-4">
            <BarChart3 size={17} className="text-primary" aria-hidden="true" />
            <h2 className="font-heading text-[16px] font-semibold text-charcoal">
              Rating distribution
            </h2>
          </div>
          {statsLoading ? (
            <div className="h-[220px] flex items-center justify-center text-muted gap-2">
              <Loader2 size={18} className="animate-spin" /> Loading chart…
            </div>
          ) : (stats?.total || 0) === 0 ? (
            <div className="h-[220px] flex flex-col items-center justify-center text-center">
              <BarChart3 size={24} className="text-muted mb-2" />
              <p className="text-sm text-muted">No ratings to chart yet.</p>
            </div>
          ) : (
            <div className="h-[220px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 5, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E7E0" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#69736A' }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#69736A' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    cursor={{ fill: '#F0F2EF' }}
                    contentStyle={{
                      borderRadius: 10,
                      border: '1px solid #E2E7E0',
                      fontSize: 12,
                    }}
                    formatter={(value, name, props) => [
                      `${value} submission${value === 1 ? '' : 's'}`,
                      `${props.payload.rating} star`,
                    ]}
                  />
                  <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={46}>
                    {chartData.map((entry) => (
                      <Cell key={entry.rating} fill={CHART_COLORS[entry.rating - 1]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="bg-white border border-borderc rounded-[14px] p-5 shadow-card">
          <div className="flex items-center gap-2 mb-3">
            <TrendingUp size={17} className="text-primary" aria-hidden="true" />
            <h2 className="font-heading text-[16px] font-semibold text-charcoal">
              Common themes
            </h2>
          </div>
          {(stats?.topKeywords || []).length === 0 ? (
            <p className="text-sm text-muted py-8 text-center">
              Themes appear once students start writing feedback.
            </p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {stats.topKeywords.map((entry) => (
                <span
                  key={entry.keyword}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-sage text-primary text-[12px] font-medium"
                  title={`${entry.count} mention${entry.count === 1 ? '' : 's'}`}
                >
                  {entry.keyword}
                  <span className="text-[10px] text-muted">{entry.count}</span>
                </span>
              ))}
            </div>
          )}

          <div className="mt-5 pt-4 border-t border-borderc">
            <h3 className="text-[12px] font-semibold uppercase tracking-wide text-muted mb-2">
              Feedback by area
            </h3>
            {Object.keys(stats?.categories || {}).length === 0 ? (
              <p className="text-sm text-muted">No category data yet.</p>
            ) : (
              <ul className="space-y-2">
                {Object.entries(stats.categories)
                  .sort((a, b) => b[1] - a[1])
                  .map(([category, count]) => (
                    <li key={category} className="flex items-center justify-between text-sm">
                      <span className="text-charcoal">{CATEGORY_LABELS[category] || category}</span>
                      <span className="text-muted">{count}</span>
                    </li>
                  ))}
              </ul>
            )}
          </div>
        </section>
      </div>

      <div className="bg-white border border-borderc rounded-[14px] p-4 shadow-card">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_140px_150px_150px_150px_auto]">
          <div className="flex items-center gap-2 bg-surface border border-borderc rounded-[8px] px-3 py-2.5">
            <Search size={16} className="text-muted flex-shrink-0" />
            <input
              type="text"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search feedback, student name or email"
              className="bg-transparent outline-none text-sm text-charcoal placeholder-muted w-full"
              aria-label="Search feedback"
            />
          </div>

          <select
            value={ratingFilter}
            onChange={(event) => {
              setRatingFilter(event.target.value);
              setPage(1);
            }}
            className="bg-surface border border-borderc rounded-[8px] px-3 py-2.5 text-sm text-charcoal outline-none"
            aria-label="Filter by rating"
          >
            <option value="all">All ratings</option>
            {[5, 4, 3, 2, 1].map((rating) => (
              <option key={rating} value={rating}>
                {rating} star{rating === 1 ? '' : 's'}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(event) => {
              setStatusFilter(event.target.value);
              setPage(1);
            }}
            className="bg-surface border border-borderc rounded-[8px] px-3 py-2.5 text-sm text-charcoal outline-none"
            aria-label="Filter by review status"
          >
            <option value="all">All statuses</option>
            <option value="new">New</option>
            <option value="reviewed">Reviewed</option>
            <option value="resolved">Resolved</option>
          </select>

          <label className="flex items-center gap-2 bg-surface border border-borderc rounded-[8px] px-3 py-2.5 text-sm text-muted">
            <CalendarDays size={14} className="flex-shrink-0" />
            <input
              type="date"
              value={from}
              onChange={(event) => {
                setFrom(event.target.value);
                setPage(1);
              }}
              className="bg-transparent outline-none text-charcoal w-full"
              aria-label="Feedback from date"
            />
          </label>

          <label className="flex items-center gap-2 bg-surface border border-borderc rounded-[8px] px-3 py-2.5 text-sm text-muted">
            <Filter size={14} className="flex-shrink-0" />
            <input
              type="date"
              value={to}
              onChange={(event) => {
                setTo(event.target.value);
                setPage(1);
              }}
              className="bg-transparent outline-none text-charcoal w-full"
              aria-label="Feedback to date"
            />
          </label>

          <div className="flex items-center gap-2">
            {hasFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="flex-1 md:flex-none px-3 py-2.5 rounded-[8px] border border-borderc text-sm font-medium text-muted hover:text-charcoal hover:bg-surface transition-colors"
              >
                Clear
              </button>
            )}
            <button
              type="button"
              onClick={() => Promise.all([fetchFeedback(), fetchStats()])}
              disabled={loading}
              className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-[8px] border border-borderc text-sm font-medium text-charcoal hover:bg-surface transition-colors disabled:opacity-40"
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="bg-white border border-borderc rounded-[14px] p-10 shadow-card flex items-center justify-center gap-2 text-muted">
          <Loader2 size={20} className="animate-spin" /> Loading feedback…
        </div>
      ) : error ? (
        <div className="bg-white border border-borderc rounded-[14px] p-10 text-center shadow-card">
          <AlertCircle size={22} className="text-error mx-auto mb-2" />
          <h3 className="font-heading text-[16px] font-semibold text-charcoal mb-1">
            Could not load feedback
          </h3>
          <p className="text-sm text-muted mb-4">{error}</p>
          <button
            type="button"
            onClick={fetchFeedback}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[8px] bg-primary text-white text-sm font-medium hover:bg-secondary transition-colors"
          >
            <RefreshCw size={14} /> Try again
          </button>
        </div>
      ) : feedback.length === 0 ? (
        <div className="bg-white border border-borderc rounded-[14px] p-10 text-center shadow-card">
          <div className="w-12 h-12 rounded-full bg-sage flex items-center justify-center mx-auto mb-3">
            <MessageSquare size={20} className="text-primary" />
          </div>
          <h3 className="font-heading text-[16px] font-semibold text-charcoal mb-1">
            No feedback found
          </h3>
          <p className="text-sm text-muted mb-4">
            {hasFilters
              ? 'Try a different search term or clear the filters.'
              : 'Student feedback will appear here once it is submitted.'}
          </p>
          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="px-4 py-2 rounded-[8px] bg-primary text-white text-sm font-medium hover:bg-secondary transition-colors"
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {feedback.map((entry) => (
            <article
              key={entry.id}
              className="bg-white border border-borderc rounded-[14px] p-4 sm:p-5 shadow-card"
            >
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-medium text-charcoal">
                      {entry.student?.name || 'Former student'}
                    </p>
                    <Stars rating={entry.rating} />
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wide ${
                        entry.status === 'new'
                          ? 'bg-warning/10 text-warning'
                          : 'bg-success/10 text-success'
                      }`}
                    >
                      {entry.status}
                    </span>
                  </div>
                  <p className="text-xs text-muted mt-0.5 truncate">
                    {entry.student?.email || 'Account removed'} ·{' '}
                    {CATEGORY_LABELS[entry.category] || entry.category} · {formatDate(entry.createdAt)}
                  </p>
                </div>

                {entry.status === 'new' ? (
                  <button
                    type="button"
                    onClick={() => markReviewed(entry)}
                    disabled={busyId === entry.id}
                    className="self-start inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] bg-primary text-white text-xs font-medium hover:bg-secondary transition-colors disabled:opacity-50"
                  >
                    {busyId === entry.id ? (
                      <Loader2 size={13} className="animate-spin" />
                    ) : (
                      <CheckCircle2 size={13} />
                    )}
                    Mark reviewed
                  </button>
                ) : (
                  <span className="self-start inline-flex items-center gap-1.5 text-xs font-medium text-success">
                    <CheckCircle2 size={13} /> {entry.status === 'resolved' ? 'Resolved' : 'Reviewed'}
                  </span>
                )}
              </div>

              <p className="text-sm text-charcoal mt-3 whitespace-pre-line break-words">
                {entry.message || 'No written comment was provided.'}
              </p>
            </article>
          ))}

          {totalPages > 1 && (
            <div className="bg-white border border-borderc rounded-[14px] px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 shadow-card">
              <p className="text-sm text-muted">
                Showing {(page - 1) * PAGE_SIZE + 1} to {Math.min(page * PAGE_SIZE, total)} of {total}{' '}
                submissions
              </p>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setPage((value) => Math.max(1, value - 1))}
                  disabled={page === 1}
                  className="px-3 py-1.5 rounded-lg border border-borderc text-sm text-charcoal hover:bg-surface disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Previous
                </button>
                <span className="px-3 text-sm text-charcoal">
                  Page {page} of {totalPages}
                </span>
                <button
                  type="button"
                  onClick={() => setPage((value) => Math.min(totalPages, value + 1))}
                  disabled={page === totalPages}
                  className="px-3 py-1.5 rounded-lg border border-borderc text-sm text-charcoal hover:bg-surface disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
