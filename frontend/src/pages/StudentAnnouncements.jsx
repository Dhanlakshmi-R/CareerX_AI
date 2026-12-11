import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, CalendarDays, ChevronDown, ChevronUp, Loader2, Megaphone, RefreshCw } from 'lucide-react';
import api from '../services/api';

const CATEGORY_TONE = {
  Placement: 'bg-primary/10 text-primary',
  'Company Update': 'bg-warning/10 text-warning',
  'General Notice': 'bg-surface text-muted',
};

const formatDate = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
};

export default function StudentAnnouncements() {
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [category, setCategory] = useState('All');
  const [expanded, setExpanded] = useState(() => new Set());

  const loadAnnouncements = async () => {
    try {
      setLoading(true);
      setError('');
      const { data } = await api.get('/announcements');
      setAnnouncements(Array.isArray(data.announcements) ? data.announcements : []);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load announcements.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnnouncements();
  }, []);

  const categories = useMemo(() => {
    const present = new Set(announcements.map((entry) => entry.category).filter(Boolean));
    return ['All', ...['Placement', 'Company Update', 'General Notice'].filter((item) => present.has(item))];
  }, [announcements]);

  const visible = useMemo(
    () =>
      category === 'All'
        ? announcements
        : announcements.filter((entry) => entry.category === category),
    [announcements, category]
  );

  const toggleExpanded = (id) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div className="min-h-screen bg-warm">
      <div className="p-4 sm:p-6 lg:p-8 max-w-[1240px] mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-primary text-sm font-medium">
              <Megaphone size={16} />
              Announcements
            </div>
            <h1 className="font-heading text-[24px] sm:text-[26px] font-bold text-charcoal mt-1">
              Latest updates from CareerX
            </h1>
            <p className="text-sm text-muted max-w-2xl mt-1">
              Placement drives, company updates and important notices, newest first.
            </p>
          </div>
          <button
            type="button"
            onClick={loadAnnouncements}
            disabled={loading}
            className="self-start inline-flex items-center gap-1.5 px-4 py-2 rounded-[8px] border border-borderc text-sm font-medium text-charcoal hover:bg-surface transition-colors disabled:opacity-40"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
          </button>
        </div>

        {categories.length > 1 && (
          <div className="flex flex-wrap gap-2">
            {categories.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setCategory(item)}
                className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                  category === item
                    ? 'bg-primary text-white'
                    : 'bg-white border border-borderc text-muted hover:text-charcoal hover:bg-surface'
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-20 text-muted">
            <Loader2 size={22} className="animate-spin" /> Loading announcements…
          </div>
        ) : error ? (
          <div className="bg-white border border-borderc rounded-[14px] p-10 text-center shadow-card">
            <div className="w-12 h-12 rounded-full bg-error/10 flex items-center justify-center mx-auto mb-3">
              <AlertCircle size={20} className="text-error" />
            </div>
            <h2 className="font-heading text-[16px] font-semibold text-charcoal mb-1">
              Could not load announcements
            </h2>
            <p className="text-sm text-muted mb-4">{error}</p>
            <button
              type="button"
              onClick={loadAnnouncements}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[8px] bg-primary text-white text-sm font-medium hover:bg-secondary transition-colors"
            >
              <RefreshCw size={14} /> Try again
            </button>
          </div>
        ) : visible.length === 0 ? (
          <div className="bg-white border border-borderc rounded-[14px] p-10 text-center shadow-card">
            <div className="w-12 h-12 rounded-full bg-sage flex items-center justify-center mx-auto mb-3">
              <Megaphone size={20} className="text-primary" />
            </div>
            <h2 className="font-heading text-[16px] font-semibold text-charcoal mb-1">
              No announcements right now
            </h2>
            <p className="text-sm text-muted">
              {category === 'All'
                ? 'New placement updates and notices will appear here.'
                : `There are no active ${category.toLowerCase()} announcements.`}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {visible.map((announcement) => {
              const isOpen = expanded.has(announcement.id);
              return (
                <article
                  key={announcement.id}
                  className="bg-white border border-borderc rounded-[14px] p-5 shadow-card"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wide ${
                        CATEGORY_TONE[announcement.category] || 'bg-surface text-muted'
                      }`}
                    >
                      {announcement.category}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] text-muted">
                      <CalendarDays size={12} /> {formatDate(announcement.publishAt)}
                    </span>
                  </div>

                  <h2 className="font-heading text-[17px] font-semibold text-charcoal mt-2">
                    {announcement.title}
                  </h2>
                  <p
                    className={`text-sm text-muted mt-1 whitespace-pre-line break-words ${
                      isOpen ? '' : 'line-clamp-2'
                    }`}
                  >
                    {announcement.description}
                  </p>

                  <button
                    type="button"
                    onClick={() => toggleExpanded(announcement.id)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:text-secondary mt-3"
                    aria-expanded={isOpen}
                  >
                    {isOpen ? (
                      <>
                        Show less <ChevronUp size={14} />
                      </>
                    ) : (
                      <>
                        Read full announcement <ChevronDown size={14} />
                      </>
                    )}
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
