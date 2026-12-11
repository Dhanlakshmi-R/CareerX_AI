import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  MessageSquare,
  Send,
  Star,
} from 'lucide-react';
import api from '../services/api';

const CATEGORIES = [
  { value: 'general', label: 'General' },
  { value: 'resume', label: 'Resume Analyzer' },
  { value: 'interview', label: 'Interview Preparation' },
  { value: 'companies', label: 'Companies & Placement' },
  { value: 'support', label: 'Help & Support' },
];

const RATING_LABELS = {
  1: 'Poor',
  2: 'Fair',
  3: 'Good',
  4: 'Very good',
  5: 'Excellent',
};

const formatDate = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
};

function Stars({ rating, size = 16 }) {
  return (
    <div className="flex items-center gap-0.5" role="img" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          size={size}
          className={star <= rating ? 'text-warning fill-warning' : 'text-borderc'}
          aria-hidden="true"
        />
      ))}
    </div>
  );
}

export default function StudentFeedback() {
  const [rating, setRating] = useState(0);
  const [hovered, setHovered] = useState(0);
  const [message, setMessage] = useState('');
  const [category, setCategory] = useState('general');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [success, setSuccess] = useState('');
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [historyError, setHistoryError] = useState('');

  const loadHistory = useCallback(async () => {
    try {
      setLoading(true);
      setHistoryError('');
      const { data } = await api.get('/feedback/mine');
      setHistory(Array.isArray(data.feedback) ? data.feedback : []);
    } catch (err) {
      setHistoryError(err.response?.data?.message || 'Could not load your feedback.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  useEffect(() => {
    if (!success) return undefined;
    const timer = setTimeout(() => setSuccess(''), 5000);
    return () => clearTimeout(timer);
  }, [success]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');
    setSuccess('');

    if (rating < 1 || rating > 5) {
      setFormError('Please choose a rating from 1 to 5 stars.');
      return;
    }
    if (message.trim().length < 5) {
      setFormError('Please write at least a few words about your experience.');
      return;
    }

    try {
      setSubmitting(true);
      const { data } = await api.post('/feedback', {
        rating,
        message: message.trim(),
        category,
      });
      setHistory((prev) => [data.feedback, ...prev]);
      setRating(0);
      setMessage('');
      setCategory('general');
      setSuccess('Thanks for sharing your feedback. The CareerX team will review it.');
    } catch (err) {
      setFormError(err.response?.data?.message || 'Could not submit your feedback. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const activeRating = hovered || rating;

  return (
    <div className="min-h-screen bg-warm">
      <div className="p-4 sm:p-6 lg:p-8 max-w-[1240px] mx-auto space-y-6">
        <div>
          <div className="flex items-center gap-2 text-primary text-sm font-medium">
            <MessageSquare size={16} />
            Share your feedback
          </div>
          <h1 className="font-heading text-[24px] sm:text-[26px] font-bold text-charcoal mt-1">
            Help us make CareerX better
          </h1>
          <p className="text-sm text-muted max-w-2xl mt-1">
            Tell us what is working well and what we can improve. Your feedback is linked to your
            account so the admin team can follow up on common themes.
          </p>
        </div>

        <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] gap-6 items-start">
          <section className="bg-white border border-borderc rounded-[14px] p-5 sm:p-6 shadow-card">
            <h2 className="font-heading text-[17px] font-semibold text-charcoal">
              Rate your experience
            </h2>
            <p className="text-sm text-muted mt-1">Pick a star rating and add your suggestions.</p>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <div
                  className="flex items-center gap-1.5"
                  role="radiogroup"
                  aria-label="Your rating from 1 to 5 stars"
                >
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      role="radio"
                      aria-checked={rating === star}
                      aria-label={`${star} star${star === 1 ? '' : 's'} - ${RATING_LABELS[star]}`}
                      onMouseEnter={() => setHovered(star)}
                      onMouseLeave={() => setHovered(0)}
                      onFocus={() => setHovered(star)}
                      onBlur={() => setHovered(0)}
                      onClick={() => {
                        setRating(star);
                        setFormError('');
                      }}
                      className="p-1 rounded-md hover:bg-warning/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 transition-colors"
                    >
                      <Star
                        size={30}
                        className={
                          star <= activeRating
                            ? 'text-warning fill-warning'
                            : 'text-borderc'
                        }
                      />
                    </button>
                  ))}
                  <span className="ml-2 text-sm font-medium text-charcoal">
                    {activeRating ? RATING_LABELS[activeRating] : 'Select a rating'}
                  </span>
                </div>
              </div>

              <div>
                <label htmlFor="feedback-category" className="block text-sm font-medium text-charcoal mb-1.5">
                  What is this about?
                </label>
                <select
                  id="feedback-category"
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                  className="w-full rounded-[8px] border border-borderc bg-surface px-3 py-2.5 text-sm text-charcoal outline-none focus:border-primary"
                >
                  {CATEGORIES.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="feedback-message" className="block text-sm font-medium text-charcoal mb-1.5">
                  Your feedback
                </label>
                <textarea
                  id="feedback-message"
                  value={message}
                  onChange={(event) => {
                    setMessage(event.target.value);
                    if (formError) setFormError('');
                  }}
                  rows={5}
                  maxLength={1000}
                  placeholder="Share what you liked, what confused you, or what you would like to see next."
                  className="w-full rounded-[8px] border border-borderc bg-surface px-3 py-2.5 text-sm text-charcoal outline-none focus:border-primary resize-y"
                />
                <div className="flex items-center justify-between mt-1">
                  <span className="text-[11px] text-muted">At least 5 characters.</span>
                  <span className="text-[11px] text-muted">{message.length}/1000</span>
                </div>
              </div>

              {formError && (
                <div className="flex items-start gap-2 rounded-[10px] border border-error/20 bg-error/5 px-3 py-2.5 text-sm text-error">
                  <AlertCircle size={16} className="mt-0.5 flex-shrink-0" /> {formError}
                </div>
              )}

              {success && (
                <div className="flex items-start gap-2 rounded-[10px] border border-borderc bg-sage px-3 py-2.5 text-sm text-primary">
                  <CheckCircle2 size={16} className="mt-0.5 flex-shrink-0" /> {success}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center justify-center gap-1.5 w-full sm:w-auto px-5 py-2.5 rounded-[9px] bg-primary text-white text-sm font-medium hover:bg-secondary transition-colors disabled:opacity-50"
              >
                {submitting ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
                Submit feedback
              </button>
            </form>
          </section>

          <section className="bg-white border border-borderc rounded-[14px] p-5 sm:p-6 shadow-card">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-heading text-[17px] font-semibold text-charcoal">
                Your feedback
              </h2>
              {!loading && history.length > 0 && (
                <span className="text-xs text-muted">{history.length} submitted</span>
              )}
            </div>

            {loading ? (
              <div className="flex items-center justify-center gap-2 text-muted py-12">
                <Loader2 size={18} className="animate-spin" /> Loading your feedback…
              </div>
            ) : historyError ? (
              <div className="text-center py-10">
                <AlertCircle size={20} className="text-error mx-auto mb-2" />
                <p className="text-sm text-muted">{historyError}</p>
              </div>
            ) : history.length === 0 ? (
              <div className="text-center py-10">
                <div className="w-12 h-12 rounded-full bg-sage flex items-center justify-center mx-auto mb-3">
                  <MessageSquare size={20} className="text-primary" />
                </div>
                <p className="text-sm text-muted">
                  You have not shared feedback yet. Your submissions will appear here.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-borderc mt-2">
                {history.map((entry) => (
                  <li key={entry.id} className="py-4 first:pt-2 last:pb-0">
                    <div className="flex items-start justify-between gap-3">
                      <Stars rating={entry.rating} />
                      <span className="text-[11px] text-muted whitespace-nowrap">
                        {formatDate(entry.createdAt)}
                      </span>
                    </div>
                    <p className="text-sm text-charcoal mt-2 whitespace-pre-line break-words">
                      {entry.message}
                    </p>
                    <div className="flex items-center gap-2 mt-2">
                      <span className="text-[10px] uppercase tracking-wide font-semibold text-muted">
                        {CATEGORIES.find((item) => item.value === entry.category)?.label ||
                          'General'}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold capitalize ${
                          entry.status === 'new'
                            ? 'bg-warning/10 text-warning'
                            : 'bg-success/10 text-success'
                        }`}
                      >
                        {entry.status}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
