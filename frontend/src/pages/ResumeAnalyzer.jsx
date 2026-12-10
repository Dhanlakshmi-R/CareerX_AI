import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  FileText,
  FileUp,
  GitCompare,
  History,
  Lightbulb,
  ListChecks,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Target,
  Trash2,
  Upload,
  XCircle,
} from 'lucide-react';
import api from '../services/api';

const MAX_FILE_BYTES = 5 * 1024 * 1024;

const SKILL_GROUPS = [
  { key: 'programming', label: 'Programming Languages' },
  { key: 'frameworks', label: 'Frameworks and Libraries' },
  { key: 'databases', label: 'Databases' },
  { key: 'tools', label: 'Tools and Technologies' },
  { key: 'soft', label: 'Soft Skills' },
];

const DEMONSTRATED_SECTIONS = new Set(['projects', 'experience', 'internships']);

const STATUS_META = {
  present: { label: 'Detected', className: 'text-success bg-success/10 border-success/20' },
  partial: { label: 'Needs detail', className: 'text-warning bg-warning/10 border-warning/20' },
  incomplete: { label: 'Incomplete', className: 'text-warning bg-warning/10 border-warning/20' },
  uncertain: { label: 'Check manually', className: 'text-primary bg-sage border-primary/10' },
  missing: { label: 'Not detected', className: 'text-muted bg-surface border-borderc' },
};

const PRIORITY_META = {
  high: { label: 'High', className: 'text-error bg-error/10 border-error/20' },
  medium: { label: 'Medium', className: 'text-warning bg-warning/10 border-warning/20' },
  low: { label: 'Low', className: 'text-primary bg-sage border-primary/10' },
};

const formatDate = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString();
};

const fileSizeLabel = (bytes) => {
  if (!bytes) return '—';
  return bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.round(bytes / 1024)} KB`;
};

const resumeTitle = (resume) =>
  resume?.source === 'builder' || resume?.originalFileName === 'Resume Builder version'
    ? 'Previous resume analysis'
    : resume?.originalFileName || 'Resume';

const scoreColor = (score) => {
  if (score >= 65) return 'border-primary text-charcoal';
  if (score >= 50) return 'border-warning text-charcoal';
  return 'border-error text-charcoal';
};

const resumeIdOf = (resume) => resume?._id || resume?.id || '';

const asArray = (value) => (Array.isArray(value) ? value : []);

function ScoreRing({ score }) {
  return (
    <div className={`w-24 h-24 rounded-full border-[6px] flex flex-col items-center justify-center flex-shrink-0 ${scoreColor(score)}`}>
      <span className="font-heading text-[26px] font-bold leading-none">{score}</span>
      <span className="text-[10px] uppercase tracking-wide text-muted mt-1">/ 100</span>
    </div>
  );
}

function ScoreBar({ item }) {
  return (
    <div className="rounded-[10px] border border-borderc bg-surface/50 p-3">
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <p className="text-[12px] font-semibold text-charcoal">{item.label}</p>
        <span className="text-[11px] text-muted font-medium">
          {item.score}/{item.max}
        </span>
      </div>
      <div className="h-2 bg-white rounded-full overflow-hidden border border-borderc">
        <div
          className={`h-full rounded-full ${item.percentage >= 65 ? 'bg-primary' : item.percentage >= 40 ? 'bg-warning' : 'bg-error'}`}
          style={{ width: `${Math.max(item.percentage, 2)}%` }}
        />
      </div>
    </div>
  );
}

function PriorityBadge({ priority }) {
  const meta = PRIORITY_META[priority] || PRIORITY_META.medium;
  return (
    <span className={`text-[10px] px-2 py-0.5 rounded-full border font-medium ${meta.className}`}>
      {meta.label} priority
    </span>
  );
}

function SectionCard({ section }) {
  const [open, setOpen] = useState(false);
  const meta = STATUS_META[section.status] || STATUS_META.missing;
  return (
    <div className="rounded-[10px] border border-borderc bg-white">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="w-full flex items-center justify-between gap-2 p-3 text-left"
      >
        <span className="text-[13px] font-medium text-charcoal">{section.label}</span>
        <span className="flex items-center gap-2 flex-shrink-0">
          <span className={`text-[10px] px-2 py-0.5 rounded-full border font-medium ${meta.className}`}>
            {meta.label}
          </span>
          {open ? <ChevronUp size={14} className="text-muted" /> : <ChevronDown size={14} className="text-muted" />}
        </span>
      </button>
      {open && (
        <div className="px-3 pb-3 space-y-2 border-t border-borderc/70 pt-2.5">
          {section.evidence ? (
            <div>
              <p className="text-[10px] uppercase tracking-wide text-muted font-semibold mb-1">Extracted evidence</p>
              <p className="text-[12px] text-muted bg-surface/60 rounded-[8px] p-2 leading-relaxed whitespace-pre-line">
                {section.evidence}
              </p>
            </div>
          ) : (
            <p className="text-[12px] text-muted">
              No content was extracted for this section. This does not necessarily mean the section is absent in your
              original file.
            </p>
          )}
          {asArray(section.observations).length > 0 && (
            <ul className="space-y-1">
              {section.observations.map((item) => (
                <li key={item} className="flex items-start gap-1.5 text-[12px] text-muted">
                  <Circle size={6} className="text-primary mt-1.5 flex-shrink-0" /> {item}
                </li>
              ))}
            </ul>
          )}
          {section.suggestion && (
            <p className="text-[12px] text-muted">
              <span className="font-medium text-charcoal">Suggestion: </span>
              {section.suggestion}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

function FindingCard({ finding }) {
  return (
    <div className="rounded-[10px] border border-borderc bg-surface/30 p-3.5">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[13px] font-semibold text-charcoal">{finding.title}</p>
        <PriorityBadge priority={finding.priority} />
      </div>
      {finding.explanation && <p className="text-[12px] text-muted mt-1.5">{finding.explanation}</p>}
      {finding.evidence && (
        <div className="mt-2 rounded-[8px] bg-white border border-borderc p-2">
          <p className="text-[10px] uppercase tracking-wide text-muted font-semibold mb-0.5">From your resume</p>
          <p className="text-[12px] text-charcoal/80 leading-relaxed line-clamp-4">{finding.evidence}</p>
        </div>
      )}
      {finding.whyItMatters && (
        <p className="text-[12px] text-muted mt-2">
          <span className="font-medium text-charcoal">Why it matters: </span>
          {finding.whyItMatters}
        </p>
      )}
      {finding.suggestion && (
        <p className="text-[12px] text-muted mt-1.5">
          <span className="font-medium text-charcoal">Suggested improvement: </span>
          {finding.suggestion}
        </p>
      )}
    </div>
  );
}

function ElementRow({ element }) {
  const meta = STATUS_META[element.status] || STATUS_META.missing;
  return (
    <div className="rounded-[10px] border border-borderc p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[13px] font-medium text-charcoal">{element.element}</p>
        <span className={`text-[10px] px-2 py-0.5 rounded-full border font-medium ${meta.className}`}>
          {meta.label}
        </span>
      </div>
      {element.detected && (
        <p className="text-[11px] text-muted mt-1.5">
          <span className="font-medium text-charcoal">Detected: </span>
          {element.detected}
        </p>
      )}
      {element.missing && (
        <p className="text-[11px] text-muted mt-1">
          <span className="font-medium text-charcoal">Missing: </span>
          {element.missing}
        </p>
      )}
      {element.suggestion && <p className="text-[11px] text-muted mt-1">{element.suggestion}</p>}
    </div>
  );
}

function ComparisonCard({ comparison }) {
  return (
    <div className="bg-white border border-borderc rounded-[14px] p-5 shadow-card">
      <div className="flex items-center justify-between gap-2 mb-3">
        <h2 className="font-heading text-[16px] font-semibold text-charcoal flex items-center gap-2">
          <GitCompare size={16} className="text-primary" /> Version comparison
        </h2>
        <span className="text-[11px] text-muted">
          {comparison.base.fileName || 'Previous'} → {comparison.target.fileName || 'Current'}
        </span>
      </div>

      <div className="grid sm:grid-cols-3 gap-2.5">
        <div className="rounded-[10px] border border-borderc bg-surface/50 p-3">
          <p className="text-[10px] uppercase tracking-wide text-muted font-semibold">Previous score</p>
          <p className="font-heading text-[20px] font-semibold text-charcoal">{comparison.base.score}</p>
        </div>
        <div className="rounded-[10px] border border-borderc bg-surface/50 p-3">
          <p className="text-[10px] uppercase tracking-wide text-muted font-semibold">Latest score</p>
          <p className="font-heading text-[20px] font-semibold text-charcoal">{comparison.target.score}</p>
        </div>
        <div className="rounded-[10px] border border-borderc bg-surface/50 p-3">
          <p className="text-[10px] uppercase tracking-wide text-muted font-semibold">Change</p>
          <p className="font-heading text-[20px] font-semibold text-charcoal">
            {comparison.scoreChange > 0 ? '+' : ''}
            {comparison.scoreChange}
          </p>
        </div>
      </div>

      {comparison.sameContent && (
        <p className="text-[12px] text-muted mt-3">
          No content changes were detected between these two uploads. The same normalized text produces the same score.
        </p>
      )}
      {!comparison.algorithmComparable && (
        <p className="text-[12px] text-warning mt-3">
          These reports were generated by different scoring versions, so the scores are not directly comparable.
          Reanalyze the older resume to compare them under the current rules.
        </p>
      )}

      {comparison.categoryChanges.length > 0 && (
        <div className="mt-3">
          <p className="text-[11px] uppercase tracking-wide text-muted font-semibold mb-1.5">Category changes</p>
          <div className="grid sm:grid-cols-2 gap-2">
            {comparison.categoryChanges.map((item) => (
              <div key={item.key} className="flex items-center justify-between gap-2 text-[12px] text-muted rounded-[8px] border border-borderc p-2">
                <span>{item.label}</span>
                <span className="font-medium text-charcoal">
                  {item.before ?? '—'} → {item.after}
                  {item.change !== null && item.change !== 0 ? ` (${item.change > 0 ? '+' : ''}${item.change})` : ''}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {comparison.newSkills.length > 0 && (
        <p className="text-[12px] text-muted mt-3">
          <span className="font-medium text-charcoal">Newly detected skills: </span>
          {comparison.newSkills.join(', ')}
        </p>
      )}
      {comparison.resolvedFindings.length > 0 && (
        <p className="text-[12px] text-muted mt-1.5">
          <span className="font-medium text-charcoal">Improvements: </span>
          {comparison.resolvedFindings.join('; ')}
        </p>
      )}
      {comparison.remainingWeaknesses.length > 0 && (
        <p className="text-[12px] text-muted mt-1.5">
          <span className="font-medium text-charcoal">Still to improve: </span>
          {comparison.remainingWeaknesses.slice(0, 4).join('; ')}
        </p>
      )}
    </div>
  );
}

export default function ResumeAnalyzer() {
  const location = useLocation();
  const inputRef = useRef(null);
  const requestSeq = useRef(0);
  const startRequest = () => {
    requestSeq.current += 1;
    return requestSeq.current;
  };
  const isLatest = (token) => token === requestSeq.current;

  const [current, setCurrent] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(location.state?.notice || '');
  const [dragActive, setDragActive] = useState(false);
  const [showScoreDetails, setShowScoreDetails] = useState(false);
  const [comparison, setComparison] = useState(null);
  const [comparisonError, setComparisonError] = useState('');

  const loadHistory = useCallback(async () => {
    const response = await api.get('/resume/history');
    setHistory(response.data.resumes || []);
  }, []);

  const refresh = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const [meResponse, historyResponse] = await Promise.all([
        api.get('/resume/me'),
        api.get('/resume/history'),
      ]);
      setCurrent(meResponse.data.resume || null);
      setHistory(historyResponse.data.resumes || []);
      setError('');
    } catch (err) {
      setError(err.message || 'Unable to load resume data.');
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const currentId = resumeIdOf(current);
  const analysis = current?.analysis || null;

  useEffect(() => {
    setShowScoreDetails(false);
  }, [currentId]);

  const groupedSkills = useMemo(() => {
    const skills = asArray(current?.detectedSkills);
    return SKILL_GROUPS.map((group) => ({
      ...group,
      skills: skills.filter((skill) => skill.group === group.key),
    })).filter((group) => group.skills.length > 0);
  }, [current]);

  const sectionDetails = useMemo(() => {
    if (asArray(analysis?.sectionDetails).length) return analysis.sectionDetails;
    return asArray(current?.detectedSections).map((section) => ({
      key: section.key,
      label: section.label,
      detected: section.detected,
      status: section.detected ? (section.quality === 'weak' ? 'partial' : 'present') : 'missing',
      evidence: section.evidence || '',
      observations: [],
      suggestion: '',
    }));
  }, [analysis, current]);

  const findings = asArray(analysis?.findings);
  const missingDetails = asArray(analysis?.missingElementDetails);
  const recommendationDetails = asArray(analysis?.recommendationDetails);
  const checklist = asArray(analysis?.checklist);

  const handleFile = async (file) => {
    setError('');
    setNotice('');
    setComparison(null);
    setComparisonError('');
    if (!file) return;

    const extension = file.name.split('.').pop()?.toLowerCase();
    if (!['pdf', 'docx'].includes(extension)) {
      setError('Only PDF and DOCX resumes are supported.');
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setError('Resume file must be 5 MB or smaller.');
      return;
    }

    const token = startRequest();
    setBusy('upload');
    setProgress(0);
    // Hide the previous report immediately so it can never be mistaken for the new one.
    setCurrent(null);

    try {
      const formData = new FormData();
      formData.append('resume', file);

      const uploadResponse = await api.post('/resume/upload', formData, {
        onUploadProgress: (event) => {
          if (event.total && isLatest(token)) setProgress(Math.round((event.loaded / event.total) * 100));
        },
      });
      if (!isLatest(token)) return;

      const resumeId = uploadResponse.data.resume?.id;
      if (!resumeId) throw new Error('The uploaded resume did not return an identifier.');

      setBusy('analyze');
      await api.post(`/resume/analyze/${resumeId}`);
      if (!isLatest(token)) return;

      // Fetch the exact resume that was just uploaded instead of trusting a
      // global "latest" query or any cached report.
      const detail = await api.get(`/resume/${resumeId}`);
      if (!isLatest(token)) return;

      setCurrent(detail.data.resume);
      await loadHistory();
      if (!isLatest(token)) return;
      setNotice('Resume uploaded, analyzed and saved to your account.');
    } catch (err) {
      if (isLatest(token)) setError(err.message || 'The resume could not be processed.');
    } finally {
      if (isLatest(token)) {
        setBusy('');
        setProgress(0);
      }
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setDragActive(false);
    handleFile(event.dataTransfer.files?.[0]);
  };

  const handleReanalyze = async () => {
    if (!currentId) return;
    const token = startRequest();
    setBusy('reanalyze');
    setError('');
    setNotice('');
    try {
      await api.put(`/resume/${currentId}/reanalyze`);
      if (!isLatest(token)) return;
      const detail = await api.get(`/resume/${currentId}`);
      if (!isLatest(token)) return;
      setCurrent(detail.data.resume);
      await loadHistory();
      if (!isLatest(token)) return;
      setNotice('Reanalysis complete. The same content produced the same report and score.');
    } catch (err) {
      if (isLatest(token)) setError(err.message || 'Unable to reanalyze this resume.');
    } finally {
      if (isLatest(token)) setBusy('');
    }
  };

  const handleView = async (id) => {
    if (!id || id === currentId) return;
    const token = startRequest();
    setBusy('view');
    setError('');
    setComparison(null);
    setComparisonError('');
    try {
      const { data } = await api.get(`/resume/${id}`);
      if (!isLatest(token)) return;
      let resume = data.resume;
      if (!resume.analysis) {
        await api.post(`/resume/analyze/${id}`);
        if (!isLatest(token)) return;
        const refreshed = await api.get(`/resume/${id}`);
        if (!isLatest(token)) return;
        resume = refreshed.data.resume;
      }
      setCurrent(resume);
    } catch (err) {
      if (isLatest(token)) setError(err.message || 'Unable to open this analysis.');
    } finally {
      if (isLatest(token)) setBusy('');
    }
  };

  const handleDelete = async (id) => {
    if (!id) return;
    if (!window.confirm('Delete this resume? Its analysis, saved job matches and skill gap reports created from it will also be removed. This cannot be undone.')) return;
    const token = startRequest();
    setBusy('delete');
    setError('');
    setNotice('');
    try {
      await api.delete(`/resume/${id}`);
      if (!isLatest(token)) return;
      if (id === currentId) {
        setCurrent(null);
        setComparison(null);
      }
      await refresh({ silent: true });
      if (!isLatest(token)) return;
      setNotice('Resume and its related reports were deleted.');
    } catch (err) {
      if (isLatest(token)) setError(err.message || 'Unable to delete this resume.');
    } finally {
      if (isLatest(token)) setBusy('');
    }
  };

  const handleChecklistToggle = async (task) => {
    if (!currentId) return;
    const nextDone = !task.done;
    // Optimistic update keeps the checkbox responsive; the server response replaces it.
    setCurrent((value) => ({
      ...value,
      analysis: {
        ...value.analysis,
        checklist: asArray(value.analysis?.checklist).map((item) =>
          item.id === task.id ? { ...item, done: nextDone } : item
        ),
      },
    }));
    try {
      const { data } = await api.patch(`/resume/${currentId}/checklist/${task.id}`, { done: nextDone });
      setCurrent((value) => ({
        ...value,
        analysis: { ...value.analysis, checklist: data.checklist },
      }));
    } catch (err) {
      setError(err.message || 'Unable to save checklist progress.');
      const detail = await api.get(`/resume/${currentId}`).catch(() => null);
      if (detail?.data?.resume) setCurrent(detail.data.resume);
    }
  };

  const handleCompare = async (baseId) => {
    if (!currentId || !baseId || baseId === currentId) return;
    setBusy('compare');
    setComparisonError('');
    try {
      const { data } = await api.get(`/resume/compare/${baseId}/${currentId}`);
      setComparison(data.comparison);
    } catch (err) {
      setComparisonError(err.message || 'Unable to compare these versions.');
    } finally {
      setBusy('');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-warm flex items-center justify-center">
        <Loader2 size={30} className="animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-warm">
      <div className="p-4 sm:p-6 lg:p-8 max-w-[1240px] mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
          <div>
            <h1 className="font-heading text-[24px] font-bold text-charcoal mb-1">AI Resume Analyzer</h1>
            <p className="text-sm text-muted max-w-2xl">
              Upload a PDF or DOCX resume to extract its content, detect skills and receive an explainable
              quality report saved to your account.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-sage text-primary text-[11px] font-medium">
              Rule-based engine
            </span>
            {currentId && (
              <button
                type="button"
                onClick={() => handleDelete(currentId)}
                disabled={Boolean(busy)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[8px] border border-borderc bg-white text-xs font-medium text-muted hover:text-error hover:border-error/40 transition-colors disabled:opacity-60"
              >
                <Trash2 size={13} /> Delete
              </button>
            )}
          </div>
        </div>

        {error && (
          <div role="alert" className="flex items-start gap-2 bg-error/10 border border-error/30 rounded-[10px] p-3 text-error text-sm">
            <AlertCircle size={16} className="mt-0.5 flex-shrink-0" /> {error}
          </div>
        )}

        {notice && (
          <div role="status" className="flex items-start gap-2 bg-success/10 border border-success/30 rounded-[10px] p-3 text-success text-sm">
            <CheckCircle2 size={16} className="mt-0.5 flex-shrink-0" /> {notice}
          </div>
        )}

        <div className="bg-white border border-borderc rounded-[14px] p-5 shadow-card">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
            <div>
              <h2 className="font-heading text-[16px] font-semibold text-charcoal flex items-center gap-2">
                <FileUp size={16} className="text-primary" /> Resume file
              </h2>
              <p className="text-[12px] text-muted mt-0.5">PDF or DOCX · maximum 5 MB · stored privately for your account.</p>
            </div>
            {current && (
              <span className="inline-flex items-center gap-1.5 text-[11px] text-success bg-success/10 border border-success/20 rounded-full px-2.5 py-1">
                <ShieldCheck size={12} /> {current.analysisStatus === 'analyzed' ? 'Analysis saved' : 'Uploaded'}
              </span>
            )}
          </div>

          <div
            onDragOver={(event) => {
              event.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={handleDrop}
            className={`rounded-[12px] border-2 border-dashed p-6 text-center transition-colors ${
              dragActive ? 'border-primary bg-sage/50' : 'border-borderc bg-surface/40'
            }`}
          >
            <input
              ref={inputRef}
              type="file"
              accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              className="hidden"
              onChange={(event) => handleFile(event.target.files?.[0])}
            />
            {busy === 'upload' || busy === 'analyze' ? (
              <div className="space-y-2">
                <Loader2 size={24} className="animate-spin text-primary mx-auto" />
                <p className="text-sm font-medium text-charcoal">
                  {busy === 'upload' ? `Uploading${progress ? ` ${progress}%` : '…'}` : 'Extracting text and analyzing…'}
                </p>
                {busy === 'upload' && (
                  <div className="h-2 max-w-xs mx-auto bg-white border border-borderc rounded-full overflow-hidden">
                    <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${progress}%` }} />
                  </div>
                )}
              </div>
            ) : (
              <>
                <Upload size={24} className="text-muted mx-auto mb-2" />
                <p className="text-sm text-charcoal font-medium">
                  {current ? 'Drop a new version to analyze it separately' : 'Drag and drop your resume here'}
                </p>
                <p className="text-[11px] text-muted mt-1">or choose a file from your computer</p>
                <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => inputRef.current?.click()}
                    disabled={Boolean(busy)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[8px] bg-primary text-white text-sm font-medium hover:bg-secondary transition-colors disabled:opacity-60"
                  >
                    <Upload size={14} /> {current ? 'Upload new version' : 'Choose resume'}
                  </button>
                  {current && (
                    <button
                      type="button"
                      onClick={handleReanalyze}
                      disabled={Boolean(busy)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[8px] bg-white border border-borderc text-charcoal text-sm font-medium hover:bg-surface transition-colors disabled:opacity-60"
                    >
                      <RefreshCw size={14} className={busy === 'reanalyze' ? 'animate-spin' : ''} /> Reanalyze
                    </button>
                  )}
                </div>
              </>
            )}
          </div>

          {current && (
            <div className="mt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 rounded-[10px] border border-borderc bg-surface/50 p-3">
              <div className="flex items-center gap-2 min-w-0">
                <FileText size={16} className="text-primary flex-shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-charcoal truncate">{resumeTitle(current)}</p>
                  <p className="text-[11px] text-muted">
                    {current.fileType
                      ? `${String(current.fileType).includes('pdf') ? 'PDF' : 'DOCX'} · ${fileSizeLabel(current.fileSize)}`
                      : 'Resume file'}
                    {' · '}
                    Uploaded {formatDate(current.createdAt)}
                  </p>
                </div>
              </div>
              {analysis && (
                <p className="text-[12px] text-muted flex-shrink-0">
                  Score <span className="font-semibold text-charcoal">{analysis.overallScore}</span>/100
                  {analysis.version ? ` · engine v${analysis.version}` : ''}
                </p>
              )}
            </div>
          )}
        </div>

        {!current ? (
          <div className="bg-white border border-borderc rounded-[14px] p-8 shadow-card text-center">
            <FileText size={28} className="text-muted mx-auto mb-3" />
            <h2 className="font-heading text-[18px] font-semibold text-charcoal">No resume analyzed yet</h2>
            <p className="text-sm text-muted max-w-md mx-auto mt-1.5">
              Upload a text-based PDF or DOCX. You will get a score breakdown, detected skills, section checks and
              practical improvements.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[8px] bg-primary text-white text-sm font-medium hover:bg-secondary transition-colors"
              >
                <Upload size={14} /> Upload resume
              </button>
            </div>
            <p className="text-[12px] text-muted max-w-md mx-auto mt-4">
              Update your resume using your preferred external resume editor, then upload the updated PDF or DOCX file
              here for a fresh analysis.
            </p>
          </div>
        ) : (
          <div className="grid lg:grid-cols-[minmax(0,1fr)_320px] gap-6 items-start">
            <div className="space-y-6">
              {comparison && <ComparisonCard comparison={comparison} />}
              {comparisonError && (
                <div className="flex items-start gap-2 bg-error/10 border border-error/30 rounded-[10px] p-3 text-error text-sm">
                  <AlertCircle size={16} className="mt-0.5 flex-shrink-0" /> {comparisonError}
                </div>
              )}

              {analysis ? (
                <>
                  <div className="bg-white border border-borderc rounded-[14px] p-5 sm:p-6 shadow-card">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-5">
                      <ScoreRing score={analysis.overallScore} />
                      <div className="min-w-0">
                        <p className="text-xs uppercase tracking-wide text-muted font-semibold">Overall resume score</p>
                        <h2 className="font-heading text-[20px] font-semibold text-charcoal">{analysis.assessment}</h2>
                        <p className="text-sm text-muted mt-1">{analysis.summary}</p>
                        <p className="text-[11px] text-muted mt-2">
                          Engine: rule-based v{analysis.version || '—'}
                          {analysis.configVersion ? ` · config v${analysis.configVersion}` : ''} ·{' '}
                          {formatDate(analysis.analyzedAt)}
                        </p>
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-3 mt-5">
                      {asArray(analysis.scoreBreakdown).map((item) => (
                        <ScoreBar key={item.key} item={item} />
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowScoreDetails((value) => !value)}
                      className="inline-flex items-center gap-1.5 mt-4 text-[12px] font-medium text-primary hover:underline"
                    >
                      {showScoreDetails ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                      How is your score calculated?
                    </button>

                    {showScoreDetails && (
                      <div className="mt-3 space-y-3 border-t border-borderc pt-3">
                        {asArray(analysis.scoreBreakdown).map((item) => (
                          <div key={item.key}>
                            <p className="text-[12px] font-semibold text-charcoal">
                              {item.label} — {item.score}/{item.max}
                            </p>
                            <ul className="mt-1 space-y-1">
                              {asArray(item.details).map((detail) => (
                                <li key={detail} className="flex items-start gap-1.5 text-[12px] text-muted">
                                  <Circle size={6} className="text-primary mt-1.5 flex-shrink-0" /> {detail}
                                </li>
                              ))}
                            </ul>
                          </div>
                        ))}
                        <p className="text-[11px] text-muted leading-relaxed">{analysis.limitationNote}</p>
                      </div>
                    )}

                    {!showScoreDetails && (
                      <p className="text-[11px] text-muted mt-3 leading-relaxed">{analysis.limitationNote}</p>
                    )}
                  </div>

                  <div className="bg-white border border-borderc rounded-[14px] p-5 shadow-card">
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <h2 className="font-heading text-[16px] font-semibold text-charcoal flex items-center gap-2">
                        <ListChecks size={16} className="text-primary" /> Section analysis
                      </h2>
                      <span className="text-[11px] text-muted">
                        {sectionDetails.filter((section) => section.detected).length} of {sectionDetails.length} detected
                      </span>
                    </div>
                    <div className="grid sm:grid-cols-2 gap-2.5">
                      {sectionDetails.map((section) => (
                        <SectionCard key={`${currentId}-${section.key}`} section={section} />
                      ))}
                    </div>
                  </div>

                  <div className="bg-white border border-borderc rounded-[14px] p-5 shadow-card">
                    <h2 className="font-heading text-[16px] font-semibold text-charcoal flex items-center gap-2 mb-3">
                      <Target size={16} className="text-primary" /> Detected skills
                    </h2>
                    {groupedSkills.length ? (
                      <div className="space-y-3">
                        {groupedSkills.map((group) => (
                          <div key={group.key}>
                            <p className="text-[11px] uppercase tracking-wide text-muted font-semibold mb-1.5">
                              {group.label}
                            </p>
                            <div className="flex flex-wrap gap-2">
                              {group.skills.map((skill) => {
                                const demonstrated = DEMONSTRATED_SECTIONS.has(skill.sectionKey);
                                return (
                                  <span
                                    key={skill.canonical}
                                    title={skill.evidence}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-sage text-primary text-[12px] font-medium"
                                  >
                                    {skill.canonical}
                                    <span
                                      className={`text-[9px] uppercase tracking-wide px-1.5 py-0.5 rounded-full ${
                                        demonstrated ? 'bg-primary text-white' : 'bg-white text-muted'
                                      }`}
                                    >
                                      {demonstrated ? 'demonstrated' : 'mentioned'}
                                    </span>
                                  </span>
                                );
                              })}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-muted">No configured skills were detected in the readable text.</p>
                    )}
                  </div>

                  <div className="bg-white border border-borderc rounded-[14px] p-5 shadow-card">
                    <h2 className="font-heading text-[15px] font-semibold text-charcoal flex items-center gap-2 mb-2">
                      <CheckCircle2 size={15} className="text-success" /> Resume strengths
                    </h2>
                    <ul className="space-y-1.5">
                      {asArray(analysis.strengths).map((item) => (
                        <li key={item} className="flex items-start gap-2 text-[13px] text-muted">
                          <CheckCircle2 size={13} className="text-success mt-1 flex-shrink-0" /> {item}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="bg-white border border-borderc rounded-[14px] p-5 shadow-card">
                    <h2 className="font-heading text-[15px] font-semibold text-charcoal flex items-center gap-2 mb-2">
                      <AlertTriangle size={15} className="text-warning" /> Areas for improvement
                    </h2>
                    {findings.length ? (
                      <div className="space-y-2.5">
                        {findings.map((finding) => (
                          <FindingCard key={finding.id} finding={finding} />
                        ))}
                      </div>
                    ) : asArray(analysis.weaknesses).length ? (
                      <ul className="space-y-1.5">
                        {analysis.weaknesses.map((item) => (
                          <li key={item} className="flex items-start gap-2 text-[13px] text-muted">
                            <XCircle size={13} className="text-warning mt-1 flex-shrink-0" /> {item}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <div className="rounded-[10px] border border-success/20 bg-success/5 p-3">
                        <p className="text-[13px] text-muted">
                          No major content-level weaknesses were detected. Here are optional ways to make your resume
                          more informative.
                        </p>
                        {asArray(analysis.optionalElements).length > 0 && (
                          <ul className="space-y-1 mt-2">
                            {analysis.optionalElements.slice(0, 4).map((item) => (
                              <li key={item} className="flex items-start gap-1.5 text-[12px] text-muted">
                                <Target size={12} className="text-primary mt-0.5 flex-shrink-0" />
                                {item.replace(/^Optional:\s*/i, '')}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="bg-white border border-borderc rounded-[14px] p-5 shadow-card">
                    <h2 className="font-heading text-[15px] font-semibold text-charcoal flex items-center gap-2 mb-2">
                      <AlertCircle size={15} className="text-error" /> Missing elements
                    </h2>
                    {missingDetails.length ? (
                      <div className="grid sm:grid-cols-2 gap-2.5">
                        {missingDetails.map((element) => (
                          <ElementRow key={element.key} element={element} />
                        ))}
                      </div>
                    ) : asArray(analysis.missingElements).length ? (
                      <ul className="space-y-1.5">
                        {analysis.missingElements.map((item) => (
                          <li key={item} className="flex items-start gap-2 text-[13px] text-muted">
                            <XCircle size={13} className="text-error mt-1 flex-shrink-0" /> {item}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-[13px] text-muted">
                        All essential resume sections were detected. Optional enhancements are listed separately.
                      </p>
                    )}
                    {asArray(analysis.optionalElements).length > 0 && (
                      <div className="mt-3 pt-3 border-t border-borderc/70">
                        <p className="text-[11px] uppercase tracking-wide text-muted font-semibold mb-1.5">
                          Optional additions
                        </p>
                        <ul className="space-y-1.5">
                          {analysis.optionalElements.map((item) => (
                            <li key={item} className="flex items-start gap-2 text-[13px] text-muted">
                              <Target size={13} className="text-primary mt-1 flex-shrink-0" />
                              {item.replace(/^Optional:\s*/i, '')}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>

                  <div className="bg-white border border-borderc rounded-[14px] p-5 shadow-card">
                    <h2 className="font-heading text-[15px] font-semibold text-charcoal flex items-center gap-2 mb-2">
                      <Lightbulb size={15} className="text-warning" /> Actionable recommendations
                    </h2>
                    {recommendationDetails.length ? (
                      <div className="space-y-2.5">
                        {recommendationDetails.map((item) => (
                          <div key={item.id} className="rounded-[10px] border border-borderc bg-surface/30 p-3.5">
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-[13px] font-semibold text-charcoal">{item.title}</p>
                              <PriorityBadge priority={item.priority} />
                            </div>
                            {item.issue && <p className="text-[12px] text-muted mt-1">{item.issue}</p>}
                            {item.action && (
                              <p className="text-[12px] text-charcoal/80 mt-1.5">
                                <span className="font-medium">Action: </span>
                                {item.action}
                              </p>
                            )}
                            {item.section && (
                              <p className="text-[11px] text-muted mt-1">Related section: {item.section}</p>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <ul className="space-y-1.5 list-disc pl-4">
                        {asArray(analysis.recommendations).map((item) => (
                          <li key={item} className="text-[13px] text-muted">
                            {item}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="bg-white border border-borderc rounded-[14px] p-5 shadow-card">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <h2 className="font-heading text-[15px] font-semibold text-charcoal flex items-center gap-2">
                        <ListChecks size={15} className="text-primary" /> Resume improvement checklist
                      </h2>
                      <span className="text-[11px] text-muted">
                        {checklist.filter((item) => item.done).length}/{checklist.length} done
                      </span>
                    </div>
                    {checklist.length ? (
                      <ul className="space-y-1.5">
                        {checklist.map((task) => (
                          <li key={task.id} className="flex items-start gap-2 rounded-[8px] border border-borderc p-2.5">
                            <input
                              type="checkbox"
                              checked={Boolean(task.done)}
                              onChange={() => handleChecklistToggle(task)}
                              className="mt-0.5 h-4 w-4 accent-primary"
                              aria-label={task.title}
                            />
                            <div className="min-w-0">
                              <p className={`text-[13px] ${task.done ? 'text-muted line-through' : 'text-charcoal'}`}>
                                {task.title}
                              </p>
                              <p className="text-[11px] text-muted">
                                {task.relatedSection || 'Resume content'} · {task.priority || 'medium'} priority
                              </p>
                            </div>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-[13px] text-muted">
                        No checklist tasks are needed for this resume under the current rules.
                      </p>
                    )}
                  </div>
                </>
              ) : (
                <div className="bg-white border border-borderc rounded-[14px] p-6 shadow-card text-center">
                  <p className="text-sm text-muted">This resume was uploaded but not analyzed yet.</p>
                  <button
                    type="button"
                    onClick={handleReanalyze}
                    disabled={Boolean(busy)}
                    className="inline-flex items-center gap-1.5 mt-3 px-4 py-2 rounded-[8px] bg-primary text-white text-sm font-medium hover:bg-secondary transition-colors disabled:opacity-60"
                  >
                    <RefreshCw size={14} /> Analyze now
                  </button>
                </div>
              )}
            </div>

            <aside className="space-y-4">
              <div className="bg-white border border-borderc rounded-[14px] p-4 shadow-card">
                <h2 className="font-heading text-[15px] font-semibold text-charcoal flex items-center gap-2 mb-3">
                  <History size={15} className="text-primary" /> Analysis history
                </h2>
                {history.length ? (
                  <ul className="space-y-2">
                    {history.map((item, index) => {
                      const id = item.id || resumeIdOf(item);
                      const active = id === currentId;
                      const version = history.length - index;
                      return (
                        <li
                          key={id}
                          className={`rounded-[10px] border p-2.5 ${active ? 'border-primary/40 bg-sage/40' : 'border-borderc bg-surface/40'}`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-[12px] font-medium text-charcoal truncate">
                                {resumeTitle(item)}
                              </p>
                              <p className="text-[10px] text-muted mt-0.5">
                                Version {version} · Uploaded {formatDate(item.createdAt)}
                              </p>
                              <p className="text-[10px] text-muted">
                                {item.score !== null && item.score !== undefined
                                  ? `Analyzed ${formatDate(item.updatedAt)}`
                                  : 'Not analyzed yet'}
                                {item.analysisVersion ? ` · Engine v${item.analysisVersion}` : ''}
                              </p>
                            </div>
                            <span className="text-[11px] font-semibold text-charcoal flex-shrink-0">
                              {item.score ?? '—'}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-2 mt-2">
                            <button
                              type="button"
                              onClick={() => handleView(id)}
                              disabled={Boolean(busy)}
                              className="text-[11px] font-medium text-primary hover:underline disabled:opacity-50"
                            >
                              View report
                            </button>
                            {!active && currentId && item.score !== null && (
                              <button
                                type="button"
                                onClick={() => handleCompare(id)}
                                disabled={Boolean(busy)}
                                className="text-[11px] font-medium text-muted hover:text-primary disabled:opacity-50"
                              >
                                Compare
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleDelete(id)}
                              disabled={Boolean(busy)}
                              className="text-[11px] font-medium text-muted hover:text-error disabled:opacity-50"
                            >
                              Delete
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className="text-[12px] text-muted">No saved analyses yet.</p>
                )}
              </div>

              <div className="bg-white border border-borderc rounded-[14px] p-4 shadow-card">
                <h2 className="font-heading text-[15px] font-semibold text-charcoal mb-1.5">Improve this resume</h2>
                <p className="text-[12px] text-muted leading-relaxed">
                  Update your resume using your preferred external resume editor, then upload the updated PDF or DOCX
                  file here for a fresh analysis.
                </p>
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 mt-3 text-sm font-medium text-primary hover:underline"
                >
                  <Upload size={14} /> Upload updated resume
                </button>
              </div>

              <div className="bg-sage rounded-[14px] p-4">
                <div className="flex items-center gap-2 mb-1.5">
                  <ShieldCheck size={15} className="text-primary" />
                  <p className="text-sm font-semibold text-charcoal">How scoring works</p>
                </div>
                <p className="text-[12px] text-muted leading-relaxed">
                  Structure (30), readability (15), skills (25) and content quality (30) add up to 100. The same
                  normalized text and engine version always produce the same score. This is not a real ATS vendor
                  score.
                </p>
              </div>

              <Link
                to="/ats"
                className="flex items-center justify-between gap-2 bg-white border border-borderc rounded-[14px] p-4 shadow-card hover:border-primary/40 transition-colors"
              >
                <div>
                  <p className="text-sm font-semibold text-charcoal">Match a job description</p>
                  <p className="text-[12px] text-muted">Compare this resume with a specific role.</p>
                </div>
                <ArrowRight size={16} className="text-primary" />
              </Link>
            </aside>
          </div>
        )}

        <div className="flex items-center gap-2 text-[11px] text-muted">
          <Award size={12} />
          Suggestions are based on the text you upload. Add only skills and achievements you genuinely have.
        </div>
      </div>
    </div>
  );
}
