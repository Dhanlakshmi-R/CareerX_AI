import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Briefcase,
  CheckCircle2,
  ChevronDown,
  Circle,
  ClipboardList,
  Clock3,
  ExternalLink,
  FileText,
  History,
  Layers,
  Loader2,
  RefreshCw,
  Save,
  Target,
  Trash2,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import api from '../services/api';

const SOURCE_LABELS = {
  'job-match': 'Imported from saved job match',
  'role-catalog': 'Role baseline',
  manual: 'Manual requirements',
};

const STATUS_STYLES = {
  Strong: 'bg-success/10 text-success border-success/20',
  Developing: 'bg-warning/10 text-warning border-warning/20',
  Missing: 'bg-error/10 text-error border-error/20',
  Uncertain: 'bg-surface text-muted border-borderc',
  'Not Started': 'bg-surface text-muted border-borderc',
  'In Progress': 'bg-warning/10 text-warning border-warning/20',
  Completed: 'bg-success/10 text-success border-success/20',
};

const PRIORITY_STYLES = {
  High: 'bg-error/10 text-error',
  Medium: 'bg-warning/10 text-warning',
  Low: 'bg-sage text-primary',
};

const CATEGORY_ORDER = ['Technical', 'Professional', 'Role-Specific'];

const formatDate = (value) => {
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

const allItems = (analysis) =>
  (analysis?.learningRoadmap?.stages || []).flatMap((stage) => stage.items || []);

const sourceOf = (analysis) => {
  if (!analysis) return '';
  return SOURCE_LABELS[analysis.requirementsSource] || 'Requirements';
};

function StatusPill({ status }) {
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full border text-[11px] font-semibold ${
        STATUS_STYLES[status] || 'bg-surface text-muted border-borderc'
      }`}
    >
      {status || 'Unknown'}
    </span>
  );
}

function PriorityPill({ priority }) {
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${
        PRIORITY_STYLES[priority] || 'bg-surface text-muted'
      }`}
    >
      {priority || 'Medium'} priority
    </span>
  );
}

function SectionCard({ title, description, icon: Icon, children, action }) {
  return (
    <section className="bg-white border border-borderc rounded-card shadow-card p-5 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 mb-4">
        <div className="flex items-start gap-2.5">
          {Icon ? (
            <span className="w-9 h-9 rounded-lg bg-sage flex items-center justify-center flex-shrink-0">
              <Icon size={17} className="text-primary" />
            </span>
          ) : null}
          <div>
            <h2 className="font-heading text-[17px] font-semibold text-charcoal">{title}</h2>
            {description ? <p className="text-[12.5px] text-muted mt-0.5">{description}</p> : null}
          </div>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

function ResourceLinks({ resources = [] }) {
  if (!resources.length) return null;
  return (
    <div className="flex flex-wrap gap-2 mt-2">
      {resources.map((resource, index) =>
        resource.url ? (
          <a
            key={`${resource.name}-${index}`}
            href={resource.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-sage text-primary text-[11px] font-medium hover:bg-borderc transition-colors"
          >
            {resource.name} · {resource.provider}
            <ExternalLink size={11} />
          </a>
        ) : (
          <span
            key={`${resource.name}-${index}`}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface text-muted text-[11px]"
          >
            {resource.name} · {resource.provider}
          </span>
        )
      )}
    </div>
  );
}

function MetricCard({ label, value, hint, icon: Icon, tone = 'primary' }) {
  const tones = {
    primary: 'bg-sage text-primary',
    error: 'bg-error/10 text-error',
    warning: 'bg-warning/10 text-warning',
    success: 'bg-success/10 text-success',
  };
  return (
    <div className="bg-white border border-borderc rounded-card shadow-card p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">{label}</p>
        {Icon ? (
          <span className={`w-7 h-7 rounded-lg flex items-center justify-center ${tones[tone]}`}>
            <Icon size={14} />
          </span>
        ) : null}
      </div>
      <p className="font-heading text-[26px] font-bold text-charcoal mt-2">{value}</p>
      {hint ? <p className="text-[11.5px] text-muted mt-0.5">{hint}</p> : null}
    </div>
  );
}

function EmptyRequirementState({ children }) {
  return (
    <div className="border border-dashed border-borderc rounded-[10px] p-6 text-center">
      <p className="text-sm text-muted">{children}</p>
    </div>
  );
}

export default function SkillGap() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [resumes, setResumes] = useState([]);
  const [matches, setMatches] = useState([]);
  const [roles, setRoles] = useState([]);
  const [history, setHistory] = useState([]);

  const [loadingInit, setLoadingInit] = useState(true);
  const [loadingAnalysis, setLoadingAnalysis] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [savingItem, setSavingItem] = useState('');
  const [deletingId, setDeletingId] = useState('');

  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [warnings, setWarnings] = useState([]);

  const [resumeId, setResumeId] = useState('');
  const [source, setSource] = useState('match');
  const [matchId, setMatchId] = useState('');
  const [roleId, setRoleId] = useState('');
  const [targetRole, setTargetRole] = useState('');
  const [manual, setManual] = useState({
    requiredSkills: '',
    preferredSkills: '',
    responsibilities: '',
    experience: '',
    education: '',
  });

  const [analysis, setAnalysis] = useState(null);
  const [notesDraft, setNotesDraft] = useState({});
  // Monotonic token so a slower analysis/history request cannot overwrite a
  // newer selection, and a ref so an in-flight progress save cannot merge a
  // different analysis's roadmap into the one currently on screen.
  const analysisSeq = useRef(0);
  const activeAnalysisRef = useRef('');

  const selectedResume = useMemo(
    () => resumes.find((item) => item.id === resumeId) || null,
    [resumes, resumeId]
  );
  const selectedRole = useMemo(() => roles.find((item) => item.id === roleId) || null, [roles, roleId]);
  const selectedMatch = useMemo(() => matches.find((item) => item.id === matchId) || null, [matches, matchId]);

  const syncParams = (values) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(values).forEach(([key, value]) => {
      if (value) next.set(key, value);
      else next.delete(key);
    });
    setSearchParams(next, { replace: true });
  };

  const applyAnalysis = (next) => {
    setAnalysis(next || null);
    activeAnalysisRef.current = next?.id || '';
    if (!next) return;
    if (next.resumeId) setResumeId(next.resumeId);
    if (next.jobMatchId) {
      setSource('match');
      setMatchId(next.jobMatchId);
    } else if (next.requirementsSource === 'manual') {
      setSource('manual');
      setTargetRole(next.targetRole || '');
      const manualOnly = (items) => (items || []).filter((item) => item.source === 'manual').map((item) => item.name);
      setManual((state) => ({
        ...state,
        requiredSkills: manualOnly(next.jobRequirements?.essential).join(', '),
        preferredSkills: manualOnly(next.jobRequirements?.preferred).join(', '),
        responsibilities: (next.jobRequirements?.responsibilities || []).join('\n'),
        experience: next.jobRequirements?.experience || '',
        education: next.jobRequirements?.education || '',
      }));
    } else {
      setSource('role');
      if (next.roleId) setRoleId(next.roleId);
      setTargetRole(next.targetRole || '');
    }
  };

  const loadHistory = async () => {
    try {
      const res = await api.get('/skill-gap/history');
      setHistory(res.data.analyses || []);
    } catch {
      // History is secondary; keep the main analysis usable.
    }
  };

  useEffect(() => {
    let active = true;

    const load = async () => {
      setLoadingInit(true);
      setError('');
      try {
        const [resumeRes, matchRes, roleRes, historyRes] = await Promise.all([
          api.get('/resume/history'),
          api.get('/jobs/matches/history'),
          api.get('/skill-gap/roles'),
          api.get('/skill-gap/history'),
        ]);
        if (!active) return;

        const resumeItems = resumeRes.data.resumes || [];
        const matchItems = matchRes.data.matches || [];
        const roleItems = roleRes.data.roles || [];
        const historyItems = historyRes.data.analyses || [];

        setResumes(resumeItems);
        setMatches(matchItems);
        setRoles(roleItems);
        setHistory(historyItems);

        const qResume = searchParams.get('resumeId');
        const qMatch = searchParams.get('matchId');
        const qRole = searchParams.get('roleId') || searchParams.get('role');
        const qAnalysis = searchParams.get('analysisId');

        const defaultResume = resumeItems.find((item) => item.id === qResume) || resumeItems[0];
        if (defaultResume) setResumeId(defaultResume.id);

        if (qMatch) {
          setSource('match');
          setMatchId(qMatch);
        } else if (qRole) {
          setSource('role');
          const role = roleItems.find((item) => item.id === qRole);
          if (role) setRoleId(role.id);
          else setTargetRole(qRole);
        } else if (matchItems.length) {
          setSource('match');
          setMatchId(matchItems[0].id);
        } else if (roleItems.length) {
          setSource('role');
          setRoleId(roleItems[0].id);
        }

        if (qAnalysis) {
          setLoadingAnalysis(true);
          try {
            const detail = await api.get(`/skill-gap/${qAnalysis}`);
            if (active) applyAnalysis(detail.data.analysis);
          } finally {
            if (active) setLoadingAnalysis(false);
          }
        }
      } catch (err) {
        if (active) setError(err.message || 'Unable to load resumes, matches and roles.');
      } finally {
        if (active) setLoadingInit(false);
      }
    };

    load();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!analysis) return;
    const next = {};
    for (const item of allItems(analysis)) next[item.id] = item.notes || '';
    setNotesDraft(next);
  }, [analysis?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    activeAnalysisRef.current = analysis?.id || '';
  }, [analysis?.id]);

  const updateManual = (field, value) => setManual((state) => ({ ...state, [field]: value }));

  const analyze = async () => {
    setError('');
    setNotice('');
    setWarnings([]);

    if (!resumeId) return setError('Select an uploaded resume first.');
    if (source === 'match' && !matchId) {
      return setError('Select a saved job match, or switch to a target role.');
    }
    if (source === 'role' && !roleId) {
      return setError('Select a target role.');
    }
    if (source === 'manual') {
      if (!targetRole.trim()) return setError('Enter the target role for your manual requirements.');
      if (!manual.requiredSkills.trim() && !manual.preferredSkills.trim()) {
        return setError('Enter at least one required or preferred skill.');
      }
    }

    const token = ++analysisSeq.current;
    setAnalyzing(true);
    try {
      const payload = { resumeId };
      if (source === 'match') payload.jobMatchId = matchId;
      if (source === 'role') payload.roleId = roleId;
      if (source === 'manual') {
        payload.targetRole = targetRole.trim();
        payload.manualRequirements = { ...manual };
      }

      const res = await api.post('/skill-gap/analyze', payload);
      if (token !== analysisSeq.current) return;
      applyAnalysis(res.data.analysis);
      setWarnings(res.data.warnings || []);
      setNotice(
        res.data.reused
          ? 'Loaded your existing analysis for these inputs so saved progress stays intact.'
          : 'Skill gap analysis created. Your roadmap progress will be saved separately.'
      );
      syncParams({
        analysisId: res.data.analysis.id,
        resumeId,
        matchId: source === 'match' ? matchId : '',
        roleId: source === 'role' ? roleId : '',
        role: '',
      });
      loadHistory();
    } catch (err) {
      if (token === analysisSeq.current) {
        setError(err.message || 'Unable to run the skill gap analysis.');
      }
    } finally {
      if (token === analysisSeq.current) setAnalyzing(false);
    }
  };

  const openHistoryItem = async (id) => {
    const token = ++analysisSeq.current;
    setError('');
    setNotice('');
    setWarnings([]);
    setLoadingAnalysis(true);
    try {
      const res = await api.get(`/skill-gap/${id}`);
      if (token !== analysisSeq.current) return;
      applyAnalysis(res.data.analysis);
      syncParams({ analysisId: id });
    } catch (err) {
      if (token === analysisSeq.current) {
        setError(err.message || 'Unable to load that analysis.');
      }
    } finally {
      if (token === analysisSeq.current) setLoadingAnalysis(false);
    }
  };

  const deleteHistoryItem = async (id) => {
    if (!window.confirm('Delete this skill gap analysis and all of its saved progress?')) return;
    analysisSeq.current += 1;
    setDeletingId(id);
    setError('');
    try {
      await api.delete(`/skill-gap/${id}`);
      setHistory((prev) => prev.filter((item) => item.id !== id));
      if (analysis?.id === id) {
        activeAnalysisRef.current = '';
        setAnalysis(null);
        syncParams({ analysisId: '' });
        setNotice('Analysis deleted.');
      }
    } catch (err) {
      setError(err.message || 'Unable to delete that analysis.');
    } finally {
      setDeletingId('');
    }
  };

  const updateProgress = async (itemId, patch) => {
    if (!analysis?.id || savingItem) return;
    const analysisId = analysis.id;
    setSavingItem(itemId);
    setError('');
    try {
      const res = await api.put(`/skill-gap/${analysisId}/progress`, {
        roadmapItemId: itemId,
        ...patch,
      });
      // Drop the response if the user switched analyses while it was in flight.
      if (activeAnalysisRef.current !== analysisId) return;
      setAnalysis((prev) =>
        prev
          ? {
              ...prev,
              learningRoadmap: res.data.roadmap,
              metrics: { ...prev.metrics, roadmap: res.data.counts },
            }
          : prev
      );
      if (patch.notes !== undefined) setNotice('Note saved.');
      loadHistory();
    } catch (err) {
      if (activeAnalysisRef.current === analysisId) {
        setError(err.message || 'Unable to save progress for that task.');
      }
    } finally {
      setSavingItem('');
    }
  };

  const currentSkillsByCategory = useMemo(() => {
    const grouped = new Map();
    for (const item of analysis?.currentSkills || []) {
      if (!grouped.has(item.category)) grouped.set(item.category, []);
      grouped.get(item.category).push(item);
    }
    return CATEGORY_ORDER.filter((category) => grouped.has(category)).map((category) => ({
      category,
      items: grouped.get(category),
    }));
  }, [analysis]);

  const metrics = analysis?.metrics;
  const roadmap = analysis?.learningRoadmap;
  const roadmapItems = allItems(analysis);

  const renderSourceForm = () => {
    if (source === 'match') {
      return (
        <div className="space-y-3">
          <div>
            <label htmlFor="gap-match" className="text-xs font-medium text-muted mb-1 block">
              Saved job match
            </label>
            {matches.length ? (
              <div className="flex items-center gap-2 bg-surface border border-borderc rounded-input px-3 py-2.5">
                <Briefcase size={15} className="text-muted flex-shrink-0" />
                <select
                  id="gap-match"
                  value={matchId}
                  onChange={(event) => {
                    analysisSeq.current += 1;
                    setMatchId(event.target.value);
                  }}
                  className="bg-transparent outline-none text-sm text-charcoal w-full"
                >
                  <option value="">Select a saved match</option>
                  {matches.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.jobTitle || 'Job'}
                      {item.companyName ? ` — ${item.companyName}` : ''}
                      {typeof item.overallScore === 'number' ? ` (match score ${item.overallScore})` : ''}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div className="bg-surface border border-borderc rounded-input px-3 py-3 text-sm text-muted">
                No saved job matches yet.{' '}
                <Link to="/ats" className="text-primary font-medium hover:underline">
                  Run a Job Description match
                </Link>{' '}
                or switch to a target role.
              </div>
            )}
          </div>
          <p className="text-[12px] text-muted">
            {selectedMatch
              ? `Requirements will be imported from “${selectedMatch.jobTitle || 'this match'}”. The match score is not used as your skill gap result.`
              : 'Requirements are imported from the saved job match. No resume or job compatibility score is presented as the main result.'}
          </p>
        </div>
      );
    }

    if (source === 'role') {
      return (
        <div className="space-y-3">
          <div>
            <label htmlFor="gap-role" className="text-xs font-medium text-muted mb-1 block">
              Target role
            </label>
            <div className="flex items-center gap-2 bg-surface border border-borderc rounded-input px-3 py-2.5">
              <Target size={15} className="text-muted flex-shrink-0" />
              <select
                id="gap-role"
                value={roleId}
                onChange={(event) => {
                  analysisSeq.current += 1;
                  setRoleId(event.target.value);
                }}
                className="bg-transparent outline-none text-sm text-charcoal w-full"
              >
                <option value="">Select a target role</option>
                {roles.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.title}
                  </option>
                ))}
              </select>
            </div>
          </div>
          {selectedRole ? (
            <div className="bg-sage/60 border border-borderc rounded-input p-3">
              <p className="text-[12.5px] text-charcoal">{selectedRole.summary}</p>
              <p className="text-[11.5px] text-muted mt-1">
                {selectedRole.essentialCount} essential and {selectedRole.preferredCount} preferred role
                baseline skills. These are learning guidance, not a specific employer’s requirements.
              </p>
            </div>
          ) : null}
        </div>
      );
    }

    return (
      <div className="space-y-3">
        <div>
          <label htmlFor="gap-manual-role" className="text-xs font-medium text-muted mb-1 block">
            Target role
          </label>
          <input
            id="gap-manual-role"
            value={targetRole}
            maxLength={120}
            onChange={(event) => setTargetRole(event.target.value)}
            placeholder="e.g. Platform Engineer"
            className="w-full bg-surface border border-borderc rounded-input px-3 py-2.5 text-sm text-charcoal outline-none focus:border-primary"
          />
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="gap-required" className="text-xs font-medium text-muted mb-1 block">
              Required skills
            </label>
            <textarea
              id="gap-required"
              value={manual.requiredSkills}
              onChange={(event) => updateManual('requiredSkills', event.target.value)}
              rows={3}
              placeholder="Docker, Kubernetes, Linux"
              className="w-full bg-surface border border-borderc rounded-input px-3 py-2.5 text-sm text-charcoal outline-none focus:border-primary resize-y"
            />
          </div>
          <div>
            <label htmlFor="gap-preferred" className="text-xs font-medium text-muted mb-1 block">
              Preferred skills
            </label>
            <textarea
              id="gap-preferred"
              value={manual.preferredSkills}
              onChange={(event) => updateManual('preferredSkills', event.target.value)}
              rows={3}
              placeholder="Terraform, Prometheus"
              className="w-full bg-surface border border-borderc rounded-input px-3 py-2.5 text-sm text-charcoal outline-none focus:border-primary resize-y"
            />
          </div>
        </div>
        <p className="text-[12px] text-muted">
          Separate skills with commas or new lines. These requirements are labelled as manually entered,
          not imported from a saved match.
        </p>
        <details className="border border-borderc rounded-input">
          <summary className="cursor-pointer px-3 py-2.5 text-sm text-charcoal font-medium">
            Optional role details
          </summary>
          <div className="px-3 pb-3 space-y-3 border-t border-borderc pt-3">
            <div>
              <label htmlFor="gap-responsibilities" className="text-xs font-medium text-muted mb-1 block">
                Responsibilities (one per line)
              </label>
              <textarea
                id="gap-responsibilities"
                value={manual.responsibilities}
                onChange={(event) => updateManual('responsibilities', event.target.value)}
                rows={2}
                className="w-full bg-surface border border-borderc rounded-input px-3 py-2.5 text-sm text-charcoal outline-none focus:border-primary resize-y"
              />
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="gap-experience" className="text-xs font-medium text-muted mb-1 block">
                  Experience expectation
                </label>
                <input
                  id="gap-experience"
                  value={manual.experience}
                  onChange={(event) => updateManual('experience', event.target.value)}
                  className="w-full bg-surface border border-borderc rounded-input px-3 py-2.5 text-sm text-charcoal outline-none focus:border-primary"
                />
              </div>
              <div>
                <label htmlFor="gap-education" className="text-xs font-medium text-muted mb-1 block">
                  Education expectation
                </label>
                <input
                  id="gap-education"
                  value={manual.education}
                  onChange={(event) => updateManual('education', event.target.value)}
                  className="w-full bg-surface border border-borderc rounded-input px-3 py-2.5 text-sm text-charcoal outline-none focus:border-primary"
                />
              </div>
            </div>
          </div>
        </details>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-warm">
      <div className="p-4 sm:p-6 lg:p-8 max-w-[1180px] mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
          <div>
            <h1 className="font-heading text-[24px] font-bold text-charcoal mb-1">Skill Gap Analysis</h1>
            <p className="text-sm text-muted max-w-2xl">
              Compare your uploaded resume evidence with a saved job match or a target role, then work
              through an adaptive four-stage learning roadmap. This module is a rule-based learning
              analysis, separate from the Resume Analyzer and Job Matcher scores.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 self-start px-3 py-1.5 rounded-full bg-sage text-primary text-[12px] font-semibold">
            Rule-based · not AI-generated
          </span>
        </div>

        {error ? (
          <div role="alert" className="bg-red-50 border border-red-200 text-red-700 rounded-[10px] px-4 py-3 text-sm flex gap-2">
            <AlertCircle size={16} className="mt-0.5 flex-shrink-0" />
            <span>{error}</span>
          </div>
        ) : null}
        {notice ? (
          <div role="status" className="bg-sage border border-borderc text-charcoal rounded-[10px] px-4 py-3 text-sm flex gap-2">
            <CheckCircle2 size={16} className="mt-0.5 text-primary flex-shrink-0" />
            <span>{notice}</span>
          </div>
        ) : null}
        {warnings.map((warning) => (
          <div
            key={warning}
            role="status"
            className="bg-warning/10 border border-warning/20 text-charcoal rounded-[10px] px-4 py-3 text-sm flex gap-2"
          >
            <AlertTriangle size={16} className="mt-0.5 text-warning flex-shrink-0" />
            <span>{warning}</span>
          </div>
        ))}

        {loadingInit ? (
          <div className="bg-white border border-borderc rounded-card shadow-card p-10 text-center">
            <Loader2 size={22} className="animate-spin text-primary mx-auto mb-3" />
            <p className="text-sm text-muted">Loading your resumes, saved matches and role options…</p>
          </div>
        ) : resumes.length === 0 ? (
          <div className="bg-white border border-borderc rounded-card shadow-card p-10 text-center">
            <div className="w-12 h-12 rounded-full bg-sage flex items-center justify-center mx-auto mb-3">
              <FileText size={20} className="text-primary" />
            </div>
            <h2 className="font-heading text-[17px] font-semibold text-charcoal mb-1">
              Upload a resume to start
            </h2>
            <p className="text-sm text-muted max-w-md mx-auto mb-4">
              Skill Gap Analysis reuses your uploaded resume — you never need to upload it again. Run the
              Resume Analyzer once, then come back here.
            </p>
            <Link
              to="/resume"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-btn bg-primary text-white text-sm font-medium hover:bg-primary-dark transition-colors"
            >
              Go to Resume Analyzer <ArrowRight size={14} />
            </Link>
          </div>
        ) : (
          <>
            <section className="bg-white border border-borderc rounded-card shadow-card p-5 sm:p-6 space-y-5">
              <div className="grid lg:grid-cols-2 gap-5">
                <div>
                  <label htmlFor="gap-resume" className="text-xs font-medium text-muted mb-1 block">
                    Resume
                  </label>
                  <div className="flex items-center gap-2 bg-surface border border-borderc rounded-input px-3 py-2.5">
                    <FileText size={15} className="text-muted flex-shrink-0" />
                    <select
                      id="gap-resume"
                      value={resumeId}
                      onChange={(event) => {
                        analysisSeq.current += 1;
                        setResumeId(event.target.value);
                      }}
                      className="bg-transparent outline-none text-sm text-charcoal w-full"
                    >
                      {resumes.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.originalFileName || 'Resume'}
                          {typeof item.score === 'number' ? ` — analyzer score ${item.score}` : ''}
                          {item.analysisStatus ? ` · ${item.analysisStatus}` : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                  {selectedResume ? (
                    <p className="text-[11.5px] text-muted mt-1">
                      Reusing your existing upload{selectedResume.createdAt ? ` from ${formatDate(selectedResume.createdAt)}` : ''}.
                      {selectedResume.analysisStatus !== 'analyzed'
                        ? ' This resume has not been fully analysed; run the Resume Analyzer first for better evidence.'
                        : ''}
                    </p>
                  ) : null}
                </div>

                <div>
                  <span className="text-xs font-medium text-muted mb-1 block">Requirement source</span>
                  <div className="inline-flex w-full sm:w-auto rounded-input border border-borderc bg-surface p-1 gap-1">
                    {[
                      { id: 'match', label: 'Saved job match' },
                      { id: 'role', label: 'Target role' },
                      { id: 'manual', label: 'Manual requirements' },
                    ].map((entry) => (
                      <button
                        key={entry.id}
                        type="button"
                        onClick={() => {
                          analysisSeq.current += 1;
                          setSource(entry.id);
                        }}
                        className={`flex-1 sm:flex-none px-3 py-1.5 rounded-[6px] text-[12px] font-medium transition-colors ${
                          source === entry.id
                            ? 'bg-white text-primary shadow-sm'
                            : 'text-muted hover:text-charcoal'
                        }`}
                      >
                        {entry.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-borderc">{renderSourceForm()}</div>

              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-1">
                <p className="text-[11.5px] text-muted">
                  Missing means the selected resume does not show the skill. It never means you definitely
                  lack the skill. Mentioning a technology is treated differently from demonstrated use.
                </p>
                <button
                  type="button"
                  onClick={analyze}
                  disabled={analyzing}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-btn bg-primary text-white text-sm font-medium hover:bg-primary-dark transition-colors disabled:opacity-60"
                >
                  {analyzing ? <Loader2 size={14} className="animate-spin" /> : <Target size={14} />}
                  {analyzing ? 'Analyzing…' : 'Analyze skill gaps'}
                </button>
              </div>
            </section>

            {loadingAnalysis ? (
              <div className="bg-white border border-borderc rounded-card shadow-card p-10 text-center">
                <Loader2 size={22} className="animate-spin text-primary mx-auto mb-3" />
                <p className="text-sm text-muted">Loading the saved analysis…</p>
              </div>
            ) : null}

            {!analysis && !loadingAnalysis ? (
              <div className="bg-white border border-borderc rounded-card shadow-card p-8 text-center">
                <div className="w-12 h-12 rounded-full bg-sage flex items-center justify-center mx-auto mb-3">
                  <ClipboardList size={20} className="text-primary" />
                </div>
                <h2 className="font-heading text-[16px] font-semibold text-charcoal mb-1">
                  No analysis selected yet
                </h2>
                <p className="text-sm text-muted max-w-lg mx-auto">
                  Choose your resume and requirement source above, then analyze. Completed roadmap tasks
                  and notes are saved in your account and are never overwritten by a new analysis with the
                  same inputs.
                </p>
              </div>
            ) : null}

            {analysis ? (
              <>
                <section className="bg-white border border-borderc rounded-card shadow-card p-5 sm:p-6">
                  <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-2">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-sage text-primary text-[11.5px] font-semibold">
                          <Layers size={12} /> {sourceOf(analysis)}
                        </span>
                        {analysis.jobTitle ? (
                          <span className="text-[12px] text-muted">
                            {analysis.jobTitle}
                            {analysis.company ? ` · ${analysis.company}` : ''}
                          </span>
                        ) : null}
                        <span className="text-[12px] text-muted">·</span>
                        <span className="text-[12px] text-muted">
                          {analysis.resumeSnapshot?.originalFileName || 'Resume'}
                          {analysis.resumeVersion ? ` · version ${analysis.resumeVersion}` : ''}
                        </span>
                      </div>
                      <h2 className="font-heading text-[21px] font-bold text-charcoal">
                        {analysis.targetRole || 'Target role'}
                      </h2>
                      <p className="text-sm text-muted max-w-3xl mt-1">{analysis.summary}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {analysis.jobMatchId ? (
                        <Link
                          to={`/ats?matchId=${encodeURIComponent(analysis.jobMatchId)}${
                            analysis.jobId ? `&jobId=${encodeURIComponent(analysis.jobId)}` : ''
                          }`}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-btn border border-borderc text-charcoal text-[12.5px] font-medium hover:bg-surface transition-colors"
                        >
                          Back to Job Match <ArrowRight size={13} />
                        </Link>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => {
                          analysisSeq.current += 1;
                          activeAnalysisRef.current = '';
                          setAnalysis(null);
                          setWarnings([]);
                          setNotice('');
                          syncParams({ analysisId: '' });
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-btn border border-borderc text-charcoal text-[12.5px] font-medium hover:bg-surface transition-colors"
                      >
                        <RefreshCw size={13} /> New analysis
                      </button>
                    </div>
                  </div>
                  <div className="mt-4 pt-3 border-t border-borderc flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 text-[11.5px] text-muted">
                    <span>Algorithm version {analysis.algorithmVersion || '—'}</span>
                    <span className="hidden sm:inline">·</span>
                    <span>Analyzed {formatDate(analysis.createdAt) || 'recently'}</span>
                    <span className="hidden sm:inline">·</span>
                    <span>{analysis.limitationNote}</span>
                  </div>
                </section>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                  <MetricCard
                    label="Total gaps"
                    value={metrics?.totalGaps ?? 0}
                    hint="Missing + needs stronger evidence"
                    icon={XCircle}
                    tone="error"
                  />
                  <MetricCard
                    label="High-priority gaps"
                    value={metrics?.highPriorityGaps ?? 0}
                    hint="Required skills to address first"
                    icon={AlertTriangle}
                    tone="warning"
                  />
                  <MetricCard
                    label="Developing skills"
                    value={metrics?.developingCount ?? 0}
                    hint="Mentioned but not demonstrated"
                    icon={TrendingUp}
                    tone="warning"
                  />
                  <MetricCard
                    label="Completed tasks"
                    value={`${metrics?.roadmap?.completed ?? 0}/${metrics?.roadmap?.totalItems ?? 0}`}
                    hint={`${metrics?.roadmap?.completionPercent ?? 0}% of the roadmap`}
                    icon={CheckCircle2}
                    tone="success"
                  />
                </div>

                <section className="grid lg:grid-cols-2 gap-5">
                  <div className="bg-white border border-borderc rounded-card shadow-card p-5 sm:p-6">
                    <h2 className="font-heading text-[16px] font-semibold text-charcoal mb-3">
                      Roadmap progress
                    </h2>
                    <div className="flex items-end justify-between gap-3">
                      <p className="font-heading text-[30px] font-bold text-charcoal">
                        {metrics?.roadmap?.completionPercent ?? 0}%
                      </p>
                      <p className="text-[12px] text-muted pb-1">
                        {metrics?.roadmap?.completed ?? 0} completed ·{' '}
                        {metrics?.roadmap?.inProgress ?? 0} in progress ·{' '}
                        {metrics?.roadmap?.notStarted ?? 0} not started
                      </p>
                    </div>
                    <div className="h-2.5 bg-surface rounded-full overflow-hidden mt-3">
                      <div
                        className="h-full bg-primary rounded-full transition-all"
                        style={{ width: `${metrics?.roadmap?.completionPercent ?? 0}%` }}
                      />
                    </div>
                    <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                      {[
                        { label: 'Strong', value: metrics?.strongCount ?? 0, color: 'text-success' },
                        { label: 'Developing', value: metrics?.developingCount ?? 0, color: 'text-warning' },
                        { label: 'Missing', value: metrics?.missingCount ?? 0, color: 'text-error' },
                      ].map((entry) => (
                        <div key={entry.label} className="bg-surface rounded-[10px] px-2 py-2.5">
                          <p className={`font-heading text-[18px] font-bold ${entry.color}`}>{entry.value}</p>
                          <p className="text-[10.5px] text-muted uppercase tracking-wide">{entry.label}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="bg-white border border-borderc rounded-card shadow-card p-5 sm:p-6">
                    <h2 className="font-heading text-[16px] font-semibold text-charcoal mb-3">
                      Category distribution
                    </h2>
                    <div className="space-y-3">
                      {(metrics?.categoryDistribution || []).map((entry) => {
                        const max = Math.max(entry.identified, entry.gapCount, 1);
                        return (
                          <div key={entry.category}>
                            <div className="flex items-center justify-between text-[12px] text-charcoal">
                              <span className="font-medium">{entry.category}</span>
                              <span className="text-muted">
                                {entry.identified} identified · {entry.gapCount} gap
                                {entry.gapCount === 1 ? '' : 's'}
                              </span>
                            </div>
                            <div className="h-2 bg-surface rounded-full overflow-hidden mt-1.5">
                              <div
                                className="h-full bg-primary/70 rounded-full"
                                style={{ width: `${Math.round((entry.identified / max) * 100)}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    <p className="text-[11px] text-muted mt-3">
                      Distribution counts come directly from this analysis. Categories with zero identified
                      skills are shown as zero, not estimated.
                    </p>
                  </div>
                </section>

                <SectionCard
                  title="Current Skill Profile"
                  description="Skills found in your selected resume. Strong means project, internship or work evidence exists; Developing means it is only mentioned."
                  icon={CheckCircle2}
                >
                  {currentSkillsByCategory.length ? (
                    <div className="space-y-4">
                      {currentSkillsByCategory.map((group) => (
                        <div key={group.category}>
                          <p className="text-[11px] uppercase tracking-wide font-semibold text-muted mb-2">
                            {group.category} · {group.items.length}
                          </p>
                          <div className="grid sm:grid-cols-2 gap-2.5">
                            {group.items.map((item) => (
                              <div
                                key={`${group.category}-${item.name}`}
                                className="border border-borderc rounded-[10px] p-3"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <p className="text-sm font-medium text-charcoal">{item.name}</p>
                                  <StatusPill status={item.status} />
                                </div>
                                <p className="text-[11.5px] text-muted mt-1">{item.reason}</p>
                                {item.evidence ? (
                                  <p className="text-[11px] text-muted mt-1.5 bg-surface rounded-[6px] px-2 py-1.5">
                                    “{item.evidence}”
                                  </p>
                                ) : null}
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <EmptyRequirementState>
                      No resume skills were identified. Upload a readable resume or re-run the Resume
                      Analyzer, then create a new analysis.
                    </EmptyRequirementState>
                  )}
                </SectionCard>

                <SectionCard
                  title="Required Skills"
                  description="Essential requirements are shown separately from preferred and professional requirements."
                  icon={Target}
                >
                  <div className="space-y-5">
                    {[
                      {
                        key: 'essential',
                        label: 'Essential requirements',
                        items: analysis.jobRequirements?.essential || [],
                      },
                      {
                        key: 'preferred',
                        label: 'Preferred requirements',
                        items: analysis.jobRequirements?.preferred || [],
                      },
                      {
                        key: 'professional',
                        label: 'Professional requirements',
                        items: analysis.jobRequirements?.professional || [],
                      },
                    ].map((group) => (
                      <div key={group.key}>
                        <div className="flex items-center justify-between mb-2">
                          <p className="text-[11px] uppercase tracking-wide font-semibold text-muted">
                            {group.label}
                          </p>
                          <span className="text-[11px] text-muted">{group.items.length}</span>
                        </div>
                        {group.items.length ? (
                          <div className="space-y-2">
                            {group.items.map((item) => (
                              <details
                                key={`${group.key}-${item.name}`}
                                className="border border-borderc rounded-[10px] group"
                              >
                                <summary className="flex items-center justify-between gap-2 px-3 py-2.5 cursor-pointer list-none">
                                  <span className="flex items-center gap-2 min-w-0">
                                    <ChevronDown
                                      size={14}
                                      className="text-muted flex-shrink-0 group-open:rotate-180 transition-transform"
                                    />
                                    <span className="text-sm font-medium text-charcoal truncate">
                                      {item.name}
                                    </span>
                                    {item.importance === 'preferred' ? (
                                      <span className="px-1.5 py-0.5 rounded bg-surface text-[10px] text-muted">
                                        preferred
                                      </span>
                                    ) : null}
                                  </span>
                                  <StatusPill status={item.status} />
                                </summary>
                                <div className="px-3 pb-3 pt-1 border-t border-borderc space-y-1.5">
                                  <p className="text-[12px] text-charcoal">{item.whyItMatters}</p>
                                  <p className="text-[12px] text-muted">{item.reason}</p>
                                  {item.evidence ? (
                                    <p className="text-[11px] text-muted bg-surface rounded-[6px] px-2 py-1.5">
                                      Evidence: “{item.evidence}”
                                    </p>
                                  ) : null}
                                  {item.missingEvidence ? (
                                    <p className="text-[11px] text-error/90">{item.missingEvidence}</p>
                                  ) : null}
                                  <ResourceLinks resources={item.resources} />
                                </div>
                              </details>
                            ))}
                          </div>
                        ) : (
                          <p className="text-[12px] text-muted">
                            No {group.label.toLowerCase()} were specified by this source.
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </SectionCard>

                <div className="grid lg:grid-cols-2 gap-5">
                  <SectionCard
                    title="Missing Skills"
                    description="Required or preferred skills not identified in the selected resume."
                    icon={XCircle}
                  >
                    {analysis.missingSkills?.length ? (
                      <div className="space-y-2.5">
                        {analysis.missingSkills.map((item) => (
                          <div key={item.name} className="border border-borderc rounded-[10px] p-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="text-sm font-medium text-charcoal">{item.name}</p>
                              <div className="flex items-center gap-1.5">
                                <PriorityPill priority={item.priority} />
                                <StatusPill status={item.status} />
                              </div>
                            </div>
                            <p className="text-[11.5px] text-charcoal mt-1">{item.whyItMatters}</p>
                            <p className="text-[11.5px] text-muted mt-1">{item.missingEvidence || item.reason}</p>
                            <p className="text-[11.5px] text-charcoal mt-1.5">{item.developmentSuggestion}</p>
                            <ResourceLinks resources={item.resources} />
                          </div>
                        ))}
                      </div>
                    ) : (
                      <EmptyRequirementState>
                        No missing required skills were identified for this target from the selected resume.
                      </EmptyRequirementState>
                    )}
                  </SectionCard>

                  <SectionCard
                    title="Skills Needing Improvement"
                    description="Skills mentioned in your resume that are not yet backed by project, internship or work evidence."
                    icon={TrendingUp}
                  >
                    {[...(analysis.developingSkills || []), ...(analysis.uncertainSkills || [])].length ? (
                      <div className="space-y-2.5">
                        {[...(analysis.developingSkills || []), ...(analysis.uncertainSkills || [])].map(
                          (item) => (
                            <div key={`${item.status}-${item.name}`} className="border border-borderc rounded-[10px] p-3">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <p className="text-sm font-medium text-charcoal">{item.name}</p>
                                <div className="flex items-center gap-1.5">
                                  <PriorityPill priority={item.priority} />
                                  <StatusPill status={item.status} />
                                </div>
                              </div>
                              <p className="text-[11.5px] text-muted mt-1">{item.reason}</p>
                              <p className="text-[11.5px] text-charcoal mt-1">{item.whyItMatters}</p>
                              {item.evidence ? (
                                <p className="text-[11px] text-muted mt-1.5 bg-surface rounded-[6px] px-2 py-1.5">
                                  “{item.evidence}”
                                </p>
                              ) : null}
                              <p className="text-[11.5px] text-charcoal mt-1.5">{item.developmentSuggestion}</p>
                              <ResourceLinks resources={item.resources} />
                            </div>
                          )
                        )}
                      </div>
                    ) : (
                      <EmptyRequirementState>
                        No required skills are currently in the developing or uncertain state.
                      </EmptyRequirementState>
                    )}
                  </SectionCard>
                </div>

                <SectionCard
                  title="Recommended Additional Skills"
                  description="Preferred or role-baseline skills that are useful but not required. They are labelled separately and do not count as missing requirements."
                  icon={BookOpen}
                >
                  {analysis.recommendedSkills?.length ? (
                    <div className="grid sm:grid-cols-2 gap-2.5">
                      {analysis.recommendedSkills.map((item) => (
                        <div key={`${item.name}-${item.source}`} className="border border-borderc rounded-[10px] p-3">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-medium text-charcoal">{item.name}</p>
                            <span className="px-1.5 py-0.5 rounded bg-surface text-[10px] text-muted uppercase">
                              {item.importance}
                            </span>
                          </div>
                          <p className="text-[11.5px] text-muted mt-1">{item.whyUseful}</p>
                          <p className="text-[11.5px] text-charcoal mt-1.5">{item.developmentSuggestion}</p>
                          <ResourceLinks resources={item.resources} />
                        </div>
                      ))}
                    </div>
                  ) : (
                    <EmptyRequirementState>
                      No additional preferred skills were identified for this target.
                    </EmptyRequirementState>
                  )}
                </SectionCard>

                <SectionCard
                  title="Learning Roadmap"
                  description={`Four adaptive stages with ${roadmapItems.length} tasks. Update status and add your own notes — progress is saved to your account.`}
                  icon={ClipboardList}
                  action={
                    <div className="text-right">
                      <p className="text-[11px] text-muted uppercase tracking-wide">Estimated total</p>
                      <p className="text-sm font-semibold text-charcoal">
                        {roadmap?.estimatedTotalDuration || 'Guidance only'}
                      </p>
                    </div>
                  }
                >
                  <div className="space-y-4">
                    {(roadmap?.stages || []).map((stage, stageIndex) => (
                      <div key={stage.id} className="border border-borderc rounded-[12px] overflow-hidden">
                        <div className="bg-surface px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                          <div className="flex items-center gap-2">
                            <span className="w-6 h-6 rounded-full bg-primary text-white text-[11px] font-bold flex items-center justify-center">
                              {stageIndex + 1}
                            </span>
                            <p className="text-sm font-semibold text-charcoal">{stage.title}</p>
                          </div>
                          <span className="text-[11px] text-muted">
                            {stage.items?.length || 0} task{stage.items?.length === 1 ? '' : 's'}
                          </span>
                        </div>
                        <p className="px-3.5 pt-2.5 text-[11.5px] text-muted">{stage.description}</p>
                        <div className="p-3 space-y-3">
                          {(stage.items || []).length ? (
                            stage.items.map((item) => (
                              <div key={item.id} className="border border-borderc rounded-[10px] p-3.5">
                                <div className="flex flex-wrap items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <p className="text-sm font-semibold text-charcoal">{item.topic}</p>
                                    <p className="text-[11.5px] text-muted mt-0.5">{item.skill}</p>
                                  </div>
                                  <div className="flex items-center gap-1.5">
                                    <PriorityPill priority={item.priority} />
                                    <StatusPill status={item.completionStatus} />
                                  </div>
                                </div>

                                <div className="grid sm:grid-cols-2 gap-2 mt-2.5 text-[11.5px]">
                                  <p className="text-charcoal">
                                    <span className="text-muted">Why it matters: </span>
                                    {item.whyItMatters}
                                  </p>
                                  <p className="text-charcoal">
                                    <span className="text-muted">Expected outcome: </span>
                                    {item.expectedOutcome}
                                  </p>
                                  <p className="text-charcoal sm:col-span-2">
                                    <span className="text-muted">Activity: </span>
                                    {item.recommendedActivity}
                                  </p>
                                  <p className="text-muted inline-flex items-center gap-1">
                                    <Clock3 size={12} /> Estimated {item.estimatedDuration}
                                  </p>
                                </div>

                                {item.projectObjectives?.length ? (
                                  <div className="mt-2 bg-surface rounded-[8px] p-2.5">
                                    <p className="text-[10.5px] uppercase tracking-wide text-muted font-semibold">
                                      Project objectives
                                    </p>
                                    <ul className="mt-1 space-y-0.5">
                                      {item.projectObjectives.map((objective) => (
                                        <li key={objective} className="text-[11.5px] text-charcoal flex gap-1.5">
                                          <Circle size={6} className="mt-1.5 flex-shrink-0 text-muted" />
                                          {objective}
                                        </li>
                                      ))}
                                    </ul>
                                  </div>
                                ) : null}

                                <ResourceLinks resources={item.resources} />

                                <div className="mt-3 pt-3 border-t border-borderc grid sm:grid-cols-[160px_1fr] gap-3">
                                  <div>
                                    <label
                                      htmlFor={`status-${item.id}`}
                                      className="text-[11px] font-medium text-muted mb-1 block"
                                    >
                                      Progress
                                    </label>
                                    <select
                                      id={`status-${item.id}`}
                                      value={item.completionStatus || 'Not Started'}
                                      disabled={savingItem === item.id}
                                      onChange={(event) =>
                                        updateProgress(item.id, {
                                          status: event.target.value,
                                          notes: notesDraft[item.id] ?? item.notes ?? '',
                                        })
                                      }
                                      className="w-full bg-surface border border-borderc rounded-input px-2.5 py-2 text-[12px] text-charcoal outline-none focus:border-primary"
                                    >
                                      <option value="Not Started">Not Started</option>
                                      <option value="In Progress">In Progress</option>
                                      <option value="Completed">Completed</option>
                                    </select>
                                    {item.completedAt ? (
                                      <p className="text-[10.5px] text-muted mt-1">
                                        Completed {formatDate(item.completedAt)}
                                      </p>
                                    ) : null}
                                  </div>
                                  <div>
                                    <label
                                      htmlFor={`notes-${item.id}`}
                                      className="text-[11px] font-medium text-muted mb-1 block"
                                    >
                                      Personal notes
                                    </label>
                                    <textarea
                                      id={`notes-${item.id}`}
                                      value={notesDraft[item.id] ?? ''}
                                      maxLength={1500}
                                      rows={2}
                                      onChange={(event) =>
                                        setNotesDraft((state) => ({ ...state, [item.id]: event.target.value }))
                                      }
                                      placeholder="What did you practise? What will you build next?"
                                      className="w-full bg-surface border border-borderc rounded-input px-2.5 py-2 text-[12px] text-charcoal outline-none focus:border-primary resize-y"
                                    />
                                    <div className="flex items-center justify-between mt-1.5">
                                      <span className="text-[10.5px] text-muted">
                                        {(notesDraft[item.id] || '').length}/1500
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          updateProgress(item.id, {
                                            notes: notesDraft[item.id] ?? '',
                                          })
                                        }
                                        disabled={savingItem === item.id}
                                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[6px] bg-sage text-primary text-[11px] font-medium hover:bg-borderc transition-colors disabled:opacity-60"
                                      >
                                        {savingItem === item.id ? (
                                          <Loader2 size={11} className="animate-spin" />
                                        ) : (
                                          <Save size={11} />
                                        )}
                                        Save note
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            ))
                          ) : (
                            <p className="text-[12px] text-muted">
                              No additional tasks in this stage for this analysis.
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                  <p className="text-[11px] text-muted mt-3">{roadmap?.durationNote}</p>
                </SectionCard>
              </>
            ) : null}

            <SectionCard
              title="Recent analyses"
              description="Saved skill-gap versions for your account. Opening an older analysis keeps its own roadmap and progress."
              icon={History}
              action={
                <span className="text-[11px] text-muted">
                  {history.length} saved · progress preserved
                </span>
              }
            >
              {history.length ? (
                <div className="space-y-2">
                  {history.map((item) => (
                    <div
                      key={item.id}
                      className={`border rounded-[10px] p-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 ${
                        analysis?.id === item.id ? 'border-primary/40 bg-sage/40' : 'border-borderc'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="text-sm font-semibold text-charcoal truncate">
                            {item.targetRole || 'Target role'}
                          </p>
                          <span className="px-1.5 py-0.5 rounded bg-surface text-[10px] text-muted">
                            {SOURCE_LABELS[item.requirementsSource] || 'Requirements'}
                          </span>
                        </div>
                        <p className="text-[11.5px] text-muted mt-0.5">
                          {item.jobTitle ? `${item.jobTitle}${item.company ? ` · ${item.company}` : ''} · ` : ''}
                          {item.resumeFileName || 'Resume'} · {formatDate(item.createdAt)}
                        </p>
                        <p className="text-[11px] text-muted mt-1">
                          {item.metrics?.totalGaps ?? 0} gaps · {item.metrics?.roadmap?.completed ?? 0}/
                          {item.metrics?.roadmap?.totalItems ?? 0} tasks completed ·{' '}
                          {item.metrics?.roadmap?.completionPercent ?? 0}%
                        </p>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <button
                          type="button"
                          onClick={() => openHistoryItem(item.id)}
                          disabled={loadingAnalysis}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[6px] border border-borderc text-[11.5px] font-medium text-charcoal hover:bg-surface transition-colors disabled:opacity-60"
                        >
                          Open
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteHistoryItem(item.id)}
                          disabled={deletingId === item.id}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[6px] border border-error/20 text-[11.5px] font-medium text-error hover:bg-error/5 transition-colors disabled:opacity-60"
                        >
                          {deletingId === item.id ? (
                            <Loader2 size={11} className="animate-spin" />
                          ) : (
                            <Trash2 size={11} />
                          )}
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyRequirementState>
                  No saved analyses yet. Run an analysis above and it will appear here.
                </EmptyRequirementState>
              )}
            </SectionCard>

            <div className="flex flex-col sm:flex-row gap-3">
              <Link
                to="/ats"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-btn border border-borderc text-charcoal text-sm font-medium hover:bg-surface transition-colors"
              >
                Open Job Description Matcher <ArrowRight size={14} />
              </Link>
              <Link
                to="/resume"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-btn border border-borderc text-charcoal text-sm font-medium hover:bg-surface transition-colors"
              >
                Review resume evidence <ArrowRight size={14} />
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
