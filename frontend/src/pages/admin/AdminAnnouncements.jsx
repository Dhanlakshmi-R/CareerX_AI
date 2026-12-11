import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Archive,
  CalendarDays,
  CheckCircle2,
  Edit,
  Eye,
  Filter,
  Loader2,
  Megaphone,
  Plus,
  Power,
  RefreshCw,
  Search,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import api from '../../services/api';

const PAGE_SIZE = 20;
const CATEGORIES = ['Placement', 'Company Update', 'General Notice'];

const formatDateTime = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const toLocalInput = (value) => {
  const date = value ? new Date(value) : new Date();
  if (Number.isNaN(date.getTime())) return '';
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60 * 1000).toISOString().slice(0, 16);
};

const emptyForm = () => ({
  title: '',
  description: '',
  category: 'General Notice',
  publishAt: toLocalInput(),
  expiresAt: '',
  status: 'draft',
  isActive: true,
});

const categoryTone = {
  Placement: 'bg-primary/10 text-primary',
  'Company Update': 'bg-warning/10 text-warning',
  'General Notice': 'bg-surface text-muted',
};

function isExpired(announcement) {
  return Boolean(announcement.expiresAt) && new Date(announcement.expiresAt) <= new Date();
}

function AnnouncementForm({ initial, onCancel, onSaved }) {
  const [form, setForm] = useState(initial);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');
  const editing = Boolean(initial.id);

  const setField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }));
  };

  const validate = () => {
    const next = {};
    if (form.title.trim().length < 3) next.title = 'Title must be at least 3 characters.';
    if (form.description.trim().length < 10) {
      next.description = 'Description must be at least 10 characters.';
    }
    if (!CATEGORIES.includes(form.category)) next.category = 'Choose a valid category.';
    if (!form.publishAt) next.publishAt = 'Choose a publication date.';
    if (form.expiresAt && form.publishAt && new Date(form.expiresAt) <= new Date(form.publishAt)) {
      next.expiresAt = 'Expiry must be after the publication date.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!validate()) return;
    try {
      setSubmitting(true);
      setServerError('');
      const body = {
        title: form.title.trim(),
        description: form.description.trim(),
        category: form.category,
        publishAt: form.publishAt ? new Date(form.publishAt).toISOString() : new Date().toISOString(),
        expiresAt: form.expiresAt ? new Date(form.expiresAt).toISOString() : null,
        status: form.status,
        isActive: form.isActive,
      };
      const { data } = editing
        ? await api.put(`/admin/announcements/${initial.id}`, body)
        : await api.post('/admin/announcements', body);
      onSaved(data.announcement, editing ? 'Announcement updated.' : 'Announcement created.');
    } catch (err) {
      setServerError(err.response?.data?.message || 'Could not save the announcement.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-charcoal/45 p-0 sm:p-6">
      <form
        onSubmit={handleSubmit}
        className="bg-white w-full sm:max-w-2xl rounded-t-[18px] sm:rounded-[16px] shadow-panel max-h-[92vh] overflow-y-auto"
        role="dialog"
        aria-modal="true"
        aria-label={editing ? 'Edit announcement' : 'Create announcement'}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-borderc sticky top-0 bg-white z-10">
          <h2 className="font-heading text-[17px] font-semibold text-charcoal">
            {editing ? 'Edit announcement' : 'New announcement'}
          </h2>
          <button
            type="button"
            onClick={onCancel}
            className="p-2 rounded-lg text-muted hover:text-charcoal hover:bg-surface transition-colors"
            aria-label="Close announcement form"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {serverError && (
            <div className="flex items-start gap-2 rounded-[10px] border border-error/20 bg-error/5 px-3 py-2.5 text-sm text-error">
              <AlertCircle size={16} className="mt-0.5 flex-shrink-0" /> {serverError}
            </div>
          )}

          <div>
            <label htmlFor="announcement-title" className="block text-sm font-medium text-charcoal mb-1.5">
              Title
            </label>
            <input
              id="announcement-title"
              type="text"
              value={form.title}
              onChange={(event) => setField('title', event.target.value)}
              maxLength={140}
              placeholder="e.g. TCS placement drive on 24 June"
              className={`w-full rounded-[8px] border bg-surface px-3 py-2.5 text-sm text-charcoal outline-none focus:border-primary ${
                errors.title ? 'border-error' : 'border-borderc'
              }`}
            />
            {errors.title && <p className="text-xs text-error mt-1">{errors.title}</p>}
          </div>

          <div>
            <label htmlFor="announcement-description" className="block text-sm font-medium text-charcoal mb-1.5">
              Description
            </label>
            <textarea
              id="announcement-description"
              value={form.description}
              onChange={(event) => setField('description', event.target.value)}
              rows={5}
              maxLength={5000}
              placeholder="Share the complete details students need to know."
              className={`w-full rounded-[8px] border bg-surface px-3 py-2.5 text-sm text-charcoal outline-none focus:border-primary resize-y ${
                errors.description ? 'border-error' : 'border-borderc'
              }`}
            />
            <div className="flex items-center justify-between mt-1">
              {errors.description ? (
                <p className="text-xs text-error">{errors.description}</p>
              ) : (
                <span />
              )}
              <span className="text-[11px] text-muted">{form.description.length}/5000</span>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="announcement-category" className="block text-sm font-medium text-charcoal mb-1.5">
                Category
              </label>
              <select
                id="announcement-category"
                value={form.category}
                onChange={(event) => setField('category', event.target.value)}
                className="w-full rounded-[8px] border border-borderc bg-surface px-3 py-2.5 text-sm text-charcoal outline-none focus:border-primary"
              >
                {CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="announcement-status" className="block text-sm font-medium text-charcoal mb-1.5">
                Publication status
              </label>
              <select
                id="announcement-status"
                value={form.status}
                onChange={(event) => setField('status', event.target.value)}
                className="w-full rounded-[8px] border border-borderc bg-surface px-3 py-2.5 text-sm text-charcoal outline-none focus:border-primary"
              >
                <option value="draft">Save as draft</option>
                <option value="published">Publish</option>
              </select>
            </div>

            <div>
              <label htmlFor="announcement-publish" className="block text-sm font-medium text-charcoal mb-1.5">
                Publication date
              </label>
              <input
                id="announcement-publish"
                type="datetime-local"
                value={form.publishAt}
                onChange={(event) => setField('publishAt', event.target.value)}
                className={`w-full rounded-[8px] border bg-surface px-3 py-2.5 text-sm text-charcoal outline-none focus:border-primary ${
                  errors.publishAt ? 'border-error' : 'border-borderc'
                }`}
              />
              {errors.publishAt && <p className="text-xs text-error mt-1">{errors.publishAt}</p>}
            </div>

            <div>
              <label htmlFor="announcement-expiry" className="block text-sm font-medium text-charcoal mb-1.5">
                Expiry date <span className="text-muted font-normal">(optional)</span>
              </label>
              <input
                id="announcement-expiry"
                type="datetime-local"
                value={form.expiresAt}
                onChange={(event) => setField('expiresAt', event.target.value)}
                className={`w-full rounded-[8px] border bg-surface px-3 py-2.5 text-sm text-charcoal outline-none focus:border-primary ${
                  errors.expiresAt ? 'border-error' : 'border-borderc'
                }`}
              />
              {errors.expiresAt && <p className="text-xs text-error mt-1">{errors.expiresAt}</p>}
            </div>
          </div>

          <label className="flex items-start gap-2.5 rounded-[10px] border border-borderc bg-surface/60 px-3 py-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(event) => setField('isActive', event.target.checked)}
              className="mt-0.5 accent-primary"
            />
            <span>
              <span className="block text-sm font-medium text-charcoal">Active announcement</span>
              <span className="block text-xs text-muted">
                Inactive announcements stay saved but are hidden from students.
              </span>
            </span>
          </label>
        </div>

        <div className="px-5 py-4 border-t border-borderc flex items-center justify-end gap-2 sticky bottom-0 bg-white">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-[8px] border border-borderc text-sm font-medium text-charcoal hover:bg-surface transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[8px] bg-primary text-white text-sm font-medium hover:bg-secondary transition-colors disabled:opacity-50"
          >
            {submitting && <Loader2 size={14} className="animate-spin" />}
            {editing ? 'Save changes' : form.status === 'published' ? 'Publish announcement' : 'Save draft'}
          </button>
        </div>
      </form>
    </div>
  );
}

function AnnouncementView({ announcement, onClose }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-charcoal/45 p-0 sm:p-6">
      <div
        className="bg-white w-full sm:max-w-xl rounded-t-[18px] sm:rounded-[16px] shadow-panel max-h-[92vh] overflow-y-auto"
        role="dialog"
        aria-modal="true"
        aria-label="Announcement preview"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-borderc">
          <div className="flex items-center gap-2">
            <Eye size={17} className="text-primary" />
            <h2 className="font-heading text-[16px] font-semibold text-charcoal">Preview</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-muted hover:text-charcoal hover:bg-surface transition-colors"
            aria-label="Close preview"
          >
            <X size={18} />
          </button>
        </div>
        <div className="p-5">
          <span
            className={`inline-block px-2.5 py-1 rounded-full text-[11px] font-semibold ${
              categoryTone[announcement.category] || 'bg-surface text-muted'
            }`}
          >
            {announcement.category}
          </span>
          <h3 className="font-heading text-[20px] font-bold text-charcoal mt-3">{announcement.title}</h3>
          <p className="text-xs text-muted mt-1">
            Published {formatDateTime(announcement.publishAt)}
            {announcement.expiresAt ? ` · Expires ${formatDateTime(announcement.expiresAt)}` : ''}
          </p>
          <p className="text-sm text-charcoal mt-4 whitespace-pre-line break-words">
            {announcement.description}
          </p>
        </div>
      </div>
    </div>
  );
}

export default function AdminAnnouncements() {
  const [announcements, setAnnouncements] = useState([]);
  const [counts, setCounts] = useState({ total: 0, published: 0, draft: 0, active: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [formState, setFormState] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [busyId, setBusyId] = useState('');

  const fetchAnnouncements = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const params = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) });
      if (search.trim()) params.append('search', search.trim());
      if (statusFilter !== 'all') params.append('status', statusFilter);
      if (categoryFilter !== 'all') params.append('category', categoryFilter);

      const { data } = await api.get(`/admin/announcements?${params.toString()}`);
      setAnnouncements(Array.isArray(data.announcements) ? data.announcements : []);
      setCounts(data.counts || { total: 0, published: 0, draft: 0, active: 0 });
      setTotal(data.total || 0);
      setTotalPages(data.totalPages || 1);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load announcements.');
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter, categoryFilter]);

  useEffect(() => {
    fetchAnnouncements();
  }, [fetchAnnouncements]);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(''), 4500);
    return () => clearTimeout(timer);
  }, [notice]);

  const updateStatus = async (announcement, updates) => {
    try {
      setBusyId(announcement.id);
      await api.patch(`/admin/announcements/${announcement.id}/status`, updates);
      await fetchAnnouncements();
      setNotice('Announcement updated.');
    } catch (err) {
      setNotice(err.response?.data?.message || 'Could not update the announcement.');
    } finally {
      setBusyId('');
    }
  };

  const handleDelete = async (announcement) => {
    if (!window.confirm(`Delete "${announcement.title}"? This cannot be undone.`)) return;
    try {
      setBusyId(announcement.id);
      await api.delete(`/admin/announcements/${announcement.id}`);
      setNotice('Announcement deleted.');
      await fetchAnnouncements();
    } catch (err) {
      setNotice(err.response?.data?.message || 'Could not delete the announcement.');
    } finally {
      setBusyId('');
    }
  };

  const resetFilters = () => {
    setSearch('');
    setStatusFilter('all');
    setCategoryFilter('all');
    setPage(1);
  };

  const hasFilters = search || statusFilter !== 'all' || categoryFilter !== 'all';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div>
          <h1 className="font-heading text-[24px] font-bold text-charcoal mb-1">Announcements</h1>
          <p className="text-sm text-muted max-w-2xl">
            Share placement drives, company updates and general notices with students.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setFormState({ initial: emptyForm() })}
          className="self-start inline-flex items-center gap-1.5 px-4 py-2 rounded-[8px] bg-primary text-white text-sm font-medium hover:bg-secondary transition-colors"
        >
          <Plus size={15} /> New announcement
        </button>
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-[10px] border border-borderc bg-sage px-4 py-3 text-sm text-primary">
          <CheckCircle2 size={16} /> {notice}
        </div>
      )}

      <section className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4" aria-label="Announcement totals">
        {[
          { label: 'Total announcements', value: counts.total, icon: Megaphone },
          { label: 'Published', value: counts.published, icon: Send },
          { label: 'Drafts', value: counts.draft, icon: Archive },
          { label: 'Active', value: counts.active, icon: Power },
        ].map(({ label, value, icon: Icon }) => (
          <div key={label} className="bg-white border border-borderc rounded-[14px] p-5 shadow-card">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm text-muted">{label}</p>
                <p className="font-heading text-[28px] leading-none font-bold text-charcoal mt-2">
                  {(value || 0).toLocaleString()}
                </p>
              </div>
              <div className="w-10 h-10 rounded-[10px] bg-primary/10 flex items-center justify-center flex-shrink-0">
                <Icon size={19} className="text-primary" />
              </div>
            </div>
          </div>
        ))}
      </section>

      <div className="bg-white border border-borderc rounded-[14px] p-4 shadow-card">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_150px_180px_auto]">
          <div className="flex items-center gap-2 bg-surface border border-borderc rounded-[8px] px-3 py-2.5">
            <Search size={16} className="text-muted flex-shrink-0" />
            <input
              type="text"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search title or description"
              className="bg-transparent outline-none text-sm text-charcoal placeholder-muted w-full"
              aria-label="Search announcements"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(event) => {
              setStatusFilter(event.target.value);
              setPage(1);
            }}
            className="bg-surface border border-borderc rounded-[8px] px-3 py-2.5 text-sm text-charcoal outline-none"
            aria-label="Filter by publication status"
          >
            <option value="all">All statuses</option>
            <option value="published">Published</option>
            <option value="draft">Drafts</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>

          <select
            value={categoryFilter}
            onChange={(event) => {
              setCategoryFilter(event.target.value);
              setPage(1);
            }}
            className="bg-surface border border-borderc rounded-[8px] px-3 py-2.5 text-sm text-charcoal outline-none"
            aria-label="Filter by category"
          >
            <option value="all">All categories</option>
            {CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>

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
              onClick={fetchAnnouncements}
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
          <Loader2 size={20} className="animate-spin" /> Loading announcements…
        </div>
      ) : error ? (
        <div className="bg-white border border-borderc rounded-[14px] p-10 text-center shadow-card">
          <AlertCircle size={22} className="text-error mx-auto mb-2" />
          <h3 className="font-heading text-[16px] font-semibold text-charcoal mb-1">
            Could not load announcements
          </h3>
          <p className="text-sm text-muted mb-4">{error}</p>
          <button
            type="button"
            onClick={fetchAnnouncements}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[8px] bg-primary text-white text-sm font-medium hover:bg-secondary transition-colors"
          >
            <RefreshCw size={14} /> Try again
          </button>
        </div>
      ) : announcements.length === 0 ? (
        <div className="bg-white border border-borderc rounded-[14px] p-10 text-center shadow-card">
          <div className="w-12 h-12 rounded-full bg-sage flex items-center justify-center mx-auto mb-3">
            <Megaphone size={20} className="text-primary" />
          </div>
          <h3 className="font-heading text-[16px] font-semibold text-charcoal mb-1">
            No announcements found
          </h3>
          <p className="text-sm text-muted mb-4">
            {hasFilters
              ? 'Try a different search term or clear the filters.'
              : 'Create your first announcement for students.'}
          </p>
          {hasFilters ? (
            <button
              type="button"
              onClick={resetFilters}
              className="px-4 py-2 rounded-[8px] bg-primary text-white text-sm font-medium hover:bg-secondary transition-colors"
            >
              Clear filters
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setFormState({ initial: emptyForm() })}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[8px] bg-primary text-white text-sm font-medium hover:bg-secondary transition-colors"
            >
              <Plus size={15} /> New announcement
            </button>
          )}
        </div>
      ) : (
        <div className="bg-white border border-borderc rounded-[14px] overflow-hidden shadow-card">
          <ul className="divide-y divide-borderc">
            {announcements.map((announcement) => {
              const expired = isExpired(announcement);
              const studentVisible =
                announcement.status === 'published' &&
                announcement.isActive &&
                !expired &&
                new Date(announcement.publishAt) <= new Date();

              return (
                <li key={announcement.id} className="p-4 sm:p-5 hover:bg-surface/40 transition-colors">
                  <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wide ${
                            announcement.status === 'published'
                              ? 'bg-success/10 text-success'
                              : 'bg-surface text-muted'
                          }`}
                        >
                          {announcement.status}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${
                            categoryTone[announcement.category] || 'bg-surface text-muted'
                          }`}
                        >
                          {announcement.category}
                        </span>
                        {!announcement.isActive && (
                          <span className="px-2.5 py-0.5 rounded-full bg-error/10 text-error text-[10px] font-semibold">
                            Inactive
                          </span>
                        )}
                        {expired && (
                          <span className="px-2.5 py-0.5 rounded-full bg-warning/10 text-warning text-[10px] font-semibold">
                            Expired
                          </span>
                        )}
                        {studentVisible && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-medium text-success">
                            <Eye size={11} /> Visible to students
                          </span>
                        )}
                      </div>

                      <h3 className="font-heading text-[16px] font-semibold text-charcoal mt-2">
                        {announcement.title}
                      </h3>
                      <p className="text-sm text-muted mt-1 line-clamp-2 whitespace-pre-line">
                        {announcement.description}
                      </p>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted mt-2">
                        <span className="inline-flex items-center gap-1">
                          <CalendarDays size={12} /> Publish {formatDateTime(announcement.publishAt)}
                        </span>
                        {announcement.expiresAt && (
                          <span className="inline-flex items-center gap-1">
                            <Filter size={12} /> Expires {formatDateTime(announcement.expiresAt)}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 lg:justify-end flex-shrink-0">
                      <button
                        type="button"
                        onClick={() => setViewing(announcement)}
                        className="p-2 rounded-lg text-muted hover:text-primary hover:bg-primary/10 transition-colors"
                        title="Preview"
                        aria-label={`Preview ${announcement.title}`}
                      >
                        <Eye size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setFormState({ initial: { ...announcement, publishAt: toLocalInput(announcement.publishAt), expiresAt: announcement.expiresAt ? toLocalInput(announcement.expiresAt) : '' } })}
                        className="p-2 rounded-lg text-muted hover:text-primary hover:bg-primary/10 transition-colors"
                        title="Edit"
                        aria-label={`Edit ${announcement.title}`}
                      >
                        <Edit size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateStatus(announcement, {
                            status: announcement.status === 'published' ? 'draft' : 'published',
                          })
                        }
                        disabled={busyId === announcement.id}
                        className="p-2 rounded-lg text-muted hover:text-primary hover:bg-primary/10 transition-colors disabled:opacity-40"
                        title={announcement.status === 'published' ? 'Move to draft' : 'Publish'}
                        aria-label={
                          announcement.status === 'published'
                            ? `Unpublish ${announcement.title}`
                            : `Publish ${announcement.title}`
                        }
                      >
                        {announcement.status === 'published' ? <Archive size={16} /> : <Send size={16} />}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateStatus(announcement, { isActive: !announcement.isActive })
                        }
                        disabled={busyId === announcement.id}
                        className={`p-2 rounded-lg transition-colors disabled:opacity-40 ${
                          announcement.isActive
                            ? 'text-success hover:bg-success/10'
                            : 'text-muted hover:text-primary hover:bg-primary/10'
                        }`}
                        title={announcement.isActive ? 'Deactivate' : 'Activate'}
                        aria-label={
                          announcement.isActive
                            ? `Deactivate ${announcement.title}`
                            : `Activate ${announcement.title}`
                        }
                      >
                        <Power size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(announcement)}
                        disabled={busyId === announcement.id}
                        className="p-2 rounded-lg text-muted hover:text-error hover:bg-error/10 transition-colors disabled:opacity-40"
                        title="Delete"
                        aria-label={`Delete ${announcement.title}`}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>

          {totalPages > 1 && (
            <div className="px-4 py-3 border-t border-borderc flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <p className="text-sm text-muted">
                Showing {(page - 1) * PAGE_SIZE + 1} to {Math.min(page * PAGE_SIZE, total)} of {total}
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

      {formState && (
        <AnnouncementForm
          initial={formState.initial}
          onCancel={() => setFormState(null)}
          onSaved={(announcement, message) => {
            setFormState(null);
            setNotice(message);
            fetchAnnouncements();
          }}
        />
      )}

      {viewing && <AnnouncementView announcement={viewing} onClose={() => setViewing(null)} />}
    </div>
  );
}
