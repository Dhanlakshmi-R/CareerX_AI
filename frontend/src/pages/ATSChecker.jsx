import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Briefcase,
  FileText,
  GitCompareArrows,
  LoaderCircle,
  RefreshCw,
  Save,
  Search,
  Trash2,
} from 'lucide-react';
import api from '../services/api';

const EMPTY_JOB = {
  title: '',
  company: '',
  location: '',
  employmentType: '',
  description: '',
  requiredSkills: '',
  preferredSkills: '',
  responsibilities: '',
  experience: '',
  education: '',
  certifications: '',
};

const splitCommaList = (value) =>
  String(value || '')
    .split(/[\n,;|]+/)
    .map((item) => item.trim())
    .filter(Boolean);

const splitLineList = (value) =>
  String(value || '')
    .split(/\n+/)
    .map((item) => item.replace(/^[\s>*_•●▪◦\-–—]+/, '').trim())
    .filter(Boolean);

const joinList = (value) => (Array.isArray(value) ? value.filter(Boolean).join('\n') : String(value || ''));

const buildJobPayload = (form) => ({
  title: form.title,
  company: form.company,
  location: form.location,
  employmentType: form.employmentType,
  description: form.description,
  requiredSkills: splitCommaList(form.requiredSkills),
  preferredSkills: splitCommaList(form.preferredSkills),
  responsibilities: splitLineList(form.responsibilities),
  experience: form.experience,
  education: form.education,
  certifications: splitCommaList(form.certifications),
});

const formFromJob = (job) => {
  const structured = job?.input?.structured || {};
  const requirements = job?.requirements || {};
  return {
    title: job?.title || '',
    company: job?.company || '',
    location: job?.location || '',
    employmentType: job?.employmentType || '',
    description: job?.description || job?.content || '',
    requiredSkills: joinList(structured.requiredSkills || (requirements.requiredSkills || []).map((item) => item.name)),
    preferredSkills: joinList(structured.preferredSkills || (requirements.preferredSkills || []).map((item) => item.name)),
    responsibilities: joinList(structured.responsibilities || (requirements.responsibilities || []).map((item) => item.text)),
    experience: structured.experience || (requirements.experience?.requirements || []).map((item) => item.text).join('\n') || '',
    education: structured.education || (requirements.education?.requirements || []).map((item) => item.text).join('\n') || '',
    certifications: joinList(structured.certifications || (requirements.education?.certifications || []).map((item) => item.name)),
  };
};

const STATUS_STYLE = {
  Matched: 'bg-sage text-primary border-sage',
  'Partially Matched': 'bg-amber-50 text-amber-700 border-amber-200',
  Missing: 'bg-red-50 text-red-700 border-red-200',
  Uncertain: 'bg-slate-100 text-slate-600 border-slate-200',
  'Not Specified': 'bg-slate-100 text-slate-600 border-slate-200',
  'Not specified by employer': 'bg-slate-100 text-slate-600 border-slate-200',
  'Strong Match': 'bg-sage text-primary border-sage',
  'Excellent Match': 'bg-sage text-primary border-sage',
  'Good Match': 'bg-sage text-primary border-sage',
  'Moderate Match': 'bg-amber-50 text-amber-700 border-amber-200',
  'Partial Match': 'bg-amber-50 text-amber-700 border-amber-200',
  'Low Match': 'bg-red-50 text-red-700 border-red-200',
  'Insufficient Information': 'bg-slate-100 text-slate-600 border-slate-200',
};

const formatScore = (value) =>
  value === null || value === undefined || !Number.isFinite(Number(value)) ? 'Not available' : `${value}%`;

const priorityStyle = {
  high: 'bg-red-50 text-red-700',
  medium: 'bg-amber-50 text-amber-700',
  low: 'bg-slate-100 text-slate-600',
};

function StatusBadge({ status }) {
  return (
    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-medium border ${STATUS_STYLE[status] || STATUS_STYLE.Uncertain}`}>
      {status}
    </span>
  );
}

function ScoreRing({ score, insufficient }) {
  const hasScore = !insufficient && score !== null && score !== undefined && Number.isFinite(Number(score));
  const safe = hasScore ? Math.max(0, Math.min(100, Number(score))) : 0;
  return (
    <div
      className="w-28 h-28 rounded-full grid place-items-center"
      style={{
        background: hasScore
          ? `conic-gradient(#2F5D50 ${safe * 3.6}deg, #E5E7EB 0deg)`
          : 'conic-gradient(#E5E7EB 360deg, #E5E7EB 0deg)',
      }}
      aria-label={hasScore ? `Overall match score ${safe}%` : 'Insufficient information to calculate match'}
    >
      <div className="w-20 h-20 rounded-full bg-white grid place-items-center border border-borderc">
        <div className="text-center px-2">
          <div className="font-heading text-[22px] font-bold text-charcoal leading-none">
            {hasScore ? `${safe}%` : '—'}
          </div>
          <div className="text-[10px] text-muted mt-1 leading-tight">
            {hasScore ? 'Match' : 'Not enough info'}
          </div>
        </div>
      </div>
    </div>
  );
}

function RequirementList({ title, items, empty }) {
  return (
    <div className="bg-white border border-borderc rounded-[14px] p-5 shadow-card">
      <h3 className="font-heading text-[15px] font-semibold text-charcoal mb-3">{title}</h3>
      {items?.length ? (
        <div className="space-y-3">
          {items.map((item, index) => (
            <div key={`${item.requirement}-${index}`} className="border border-borderc rounded-[10px] p-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-medium text-charcoal">{item.requirement}</p>
                  {item.category && <p className="text-[11px] text-muted capitalize">{item.category}</p>}
                </div>
                <StatusBadge status={item.status} />
              </div>
              {item.evidence && <p className="text-[12px] text-muted mt-2"><span className="font-medium text-charcoal">Evidence:</span> {item.evidence}</p>}
              {item.explanation && <p className="text-[12px] text-muted mt-1">{item.explanation}</p>}
            </div>
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted">{empty}</p>
      )}
    </div>
  );
}

export default function ATSChecker() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [resumes, setResumes] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [matches, setMatches] = useState([]);
  const [selectedResumeId, setSelectedResumeId] = useState('');
  const [selectedJobId, setSelectedJobId] = useState('');
  const [jobForm, setJobForm] = useState(EMPTY_JOB);
  const [jobPreview, setJobPreview] = useState(null);
  const [currentMatch, setCurrentMatch] = useState(null);
  const [compareIds, setCompareIds] = useState([]);
  const [compareResult, setCompareResult] = useState(null);
  const [loading, setLoading] = useState({ init: true, analyze: false, save: false, match: false, compare: false, open: false });
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  // Monotonic tokens prevent an older async response from overwriting a newer
  // selection (for example, opening two reports quickly).
  const initSeq = useRef(0);
  const jobSeq = useRef(0);
  const matchSeq = useRef(0);
  const compareSeq = useRef(0);

  const selectedResume = useMemo(() => resumes.find((item) => item.id === selectedResumeId) || null, [resumes, selectedResumeId]);

  const clearMatchParam = () => {
    if (!searchParams.get('matchId')) return;
    setSearchParams((params) => {
      params.delete('matchId');
      return params;
    }, { replace: true });
  };

  const loadInitial = async () => {
    const token = ++initSeq.current;
    // A manual refresh starts a new view of the data; cancel any older
    // job or match request that could otherwise land afterwards.
    jobSeq.current += 1;
    matchSeq.current += 1;
    setLoading((state) => ({ ...state, init: true }));
    setError('');
    try {
      const [resumeRes, jobRes, matchRes] = await Promise.all([
        api.get('/resume/history'),
        api.get('/jobs'),
        api.get('/jobs/matches/history'),
      ]);
      if (token !== initSeq.current) return;
      const resumeItems = resumeRes.data.resumes || [];
      const jobItems = jobRes.data.jobs || [];
      const matchItems = matchRes.data.matches || [];
      setResumes(resumeItems);
      setJobs(jobItems);
      setMatches(matchItems);

      const qResume = searchParams.get('resumeId');
      const qJob = searchParams.get('jobId');
      const qMatch = searchParams.get('matchId');

      const resumeCandidate =
        resumeItems.find((item) => item.id === qResume) ||
        resumeItems.find((item) => item.id === selectedResumeId) ||
        resumeItems[0];
      if (resumeCandidate) setSelectedResumeId(resumeCandidate.id);

      const jobCandidate = jobItems.find((item) => item.id === qJob);
      if (jobCandidate) {
        setSelectedJobId(jobCandidate.id);
        setJobPreview(jobCandidate);
        setJobForm(formFromJob(jobCandidate));
      } else if (selectedJobId && !jobItems.some((item) => item.id === selectedJobId)) {
        setSelectedJobId('');
        setJobPreview(null);
      }

      if (qMatch) {
        const detail = await api.get(`/jobs/matches/${qMatch}`);
        if (token !== initSeq.current) return;
        const match = detail.data.match;
        setCurrentMatch(match);
        if (match?.resumeId) setSelectedResumeId(match.resumeId);

        let matchJob = match?.jobId
          ? jobItems.find((item) => item.id === match.jobId)
          : null;
        if (!matchJob && match?.jobId) {
          try {
            const jobRes = await api.get(`/jobs/${match.jobId}`);
            matchJob = jobRes.data.job;
          } catch {
            matchJob = null;
          }
          if (token !== initSeq.current) return;
        }
        if (matchJob) {
          setSelectedJobId(matchJob.id);
          setJobPreview(matchJob);
          setJobForm(formFromJob(matchJob));
        } else if (match?.jobSnapshot) {
          // The saved report remains usable when the original job record was deleted.
          setSelectedJobId('');
          setJobPreview({
            title: match.jobSnapshot.title || match.jobTitle || '',
            company: match.jobSnapshot.company || '',
            requirements: match.jobSnapshot.requirements || {},
          });
          setJobForm(EMPTY_JOB);
        }
      }
    } catch (err) {
      if (token === initSeq.current) setError(err.message || 'Unable to load Job Description Matcher data.');
    } finally {
      if (token === initSeq.current) setLoading((state) => ({ ...state, init: false }));
    }
  };

  useEffect(() => { loadInitial(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const updateJobField = (field, value) => {
    // Editing the form invalidates any in-flight extraction, save or report.
    matchSeq.current += 1;
    jobSeq.current += 1;
    clearMatchParam();
    if (selectedJobId) {
      setSelectedJobId('');
      setJobPreview(null);
      setNotice('You are editing a saved job description as a new unsaved job. Save it to keep a reusable version.');
    }
    setCurrentMatch(null);
    setCompareResult(null);
    setJobForm((state) => ({ ...state, [field]: value }));
  };

  const loadJob = async (jobId) => {
    const token = ++jobSeq.current;
    if (!jobId) {
      setSelectedJobId('');
      setJobPreview(null);
      setJobForm(EMPTY_JOB);
      setSearchParams((params) => {
        params.delete('jobId');
        params.delete('matchId');
        return params;
      }, { replace: true });
      return;
    }
    setError('');
    try {
      const res = await api.get(`/jobs/${jobId}`);
      if (token !== jobSeq.current) return;
      const job = res.data.job;
      setSelectedJobId(job.id);
      setJobPreview(job);
      setJobForm(formFromJob(job));
      setSearchParams((params) => {
        params.set('jobId', job.id);
        params.delete('matchId');
        return params;
      }, { replace: true });
    } catch (err) {
      if (token === jobSeq.current) setError(err.message || 'Unable to load the saved job description.');
    }
  };

  const analyzeDescription = async () => {
    const token = ++jobSeq.current;
    setLoading((state) => ({ ...state, analyze: true }));
    setError('');
    setNotice('');
    try {
      const res = await api.post('/jobs/analyze', buildJobPayload(jobForm));
      if (token !== jobSeq.current) return;
      setCurrentMatch(null);
      setJobPreview({ ...res.data, id: selectedJobId || res.data.id, description: res.data.content });
      setNotice('Job description analyzed. Review extracted requirements before saving or matching.');
    } catch (err) {
      if (token === jobSeq.current) setError(err.message || 'Unable to analyze the job description.');
    } finally {
      setLoading((state) => ({ ...state, analyze: false }));
    }
  };

  const saveDescription = async () => {
    const token = ++jobSeq.current;
    setLoading((state) => ({ ...state, save: true }));
    setError('');
    setNotice('');
    try {
      const res = await api.post('/jobs/save', buildJobPayload(jobForm));
      if (token !== jobSeq.current) return;
      const job = res.data.job;
      setJobs((prev) => [job, ...prev.filter((item) => item.id !== job.id)]);
      setSelectedJobId(job.id);
      setJobPreview(job);
      setCurrentMatch(null);
      setCompareResult(null);
      setSearchParams((params) => {
        params.set('jobId', job.id);
        params.delete('matchId');
        return params;
      }, { replace: true });
      setNotice('Job description saved. You can reuse it for future resume comparisons.');
    } catch (err) {
      if (token === jobSeq.current) setError(err.message || 'Unable to save the job description.');
    } finally {
      setLoading((state) => ({ ...state, save: false }));
    }
  };

  const runMatch = async ({ save }) => {
    if (!selectedResumeId) return setError('Select an uploaded resume before matching.');
    const hasStructured = Object.entries(jobForm).some(
      ([key, value]) => key !== 'description' && String(value || '').trim()
    );
    if (!String(jobForm.description || '').trim() && !hasStructured) {
      return setError('Add a job description or structured job details before matching.');
    }
    const token = ++matchSeq.current;
    const resumeId = selectedResumeId;
    const formSnapshot = jobForm;
    setLoading((state) => ({ ...state, match: true }));
    setError('');
    setNotice('');
    try {
      let jobId = selectedJobId;
      if (!jobId) {
        const saveRes = await api.post('/jobs/save', buildJobPayload(formSnapshot));
        if (token !== matchSeq.current) return;
        const job = saveRes.data.job;
        jobId = job.id;
        setJobs((prev) => [job, ...prev.filter((item) => item.id !== job.id)]);
        setSelectedJobId(job.id);
        setJobPreview(job);
      }
      // The saved job description is the single source of truth. The backend
      // must not receive a second, possibly stale, JD payload alongside it.
      const endpoint = save ? '/jobs/matches/save' : '/jobs/matches/analyze';
      const res = await api.post(endpoint, { resumeId, jobId });
      if (token !== matchSeq.current) return;
      if (save) {
        const match = res.data.match;
        setCurrentMatch(match);
        setMatches((prev) => [match, ...prev.filter((item) => item.id !== match.id)]);
        setSearchParams((params) => {
          params.set('resumeId', resumeId);
          params.set('jobId', jobId);
          params.set('matchId', match.id);
          return params;
        });
        setNotice('Match report saved to your history.');
      } else {
        const result = res.data.result;
        setCurrentMatch({
          ...result,
          resumeId,
          jobId,
          saved: false,
        });
        setSearchParams((params) => {
          params.set('resumeId', resumeId);
          params.set('jobId', jobId);
          params.delete('matchId');
          return params;
        }, { replace: true });
        setNotice('Match computed. Save it if you want to reopen or compare it later.');
      }
    } catch (err) {
      if (token === matchSeq.current) setError(err.message || 'Unable to compare the resume with this job.');
    } finally {
      setLoading((state) => ({ ...state, match: false }));
    }
  };

  const openMatch = async (matchId) => {
    const token = ++matchSeq.current;
    setError('');
    setNotice('');
    setLoading((state) => ({ ...state, open: true }));
    try {
      const res = await api.get(`/jobs/matches/${matchId}`);
      if (token !== matchSeq.current) return;
      const match = res.data.match;

      let job = null;
      if (match.jobId) {
        try {
          const jobRes = await api.get(`/jobs/${match.jobId}`);
          job = jobRes.data.job;
        } catch {
          job = null;
        }
        if (token !== matchSeq.current) return;
      }

      setCurrentMatch(match);
      if (match.resumeId) setSelectedResumeId(match.resumeId);
      if (job) {
        setSelectedJobId(job.id);
        setJobPreview(job);
        setJobForm(formFromJob(job));
      } else if (match.jobSnapshot) {
        // The saved report still works if its original job record was removed.
        setSelectedJobId('');
        setJobPreview({
          title: match.jobSnapshot.title || match.jobTitle || '',
          company: match.jobSnapshot.company || '',
          requirements: match.jobSnapshot.requirements || {},
        });
        setJobForm(EMPTY_JOB);
        setNotice('The original saved job description is unavailable, so this report is shown from its saved snapshot.');
      }
      setSearchParams((params) => {
        params.set('matchId', match.id);
        if (match.resumeId) params.set('resumeId', match.resumeId);
        else params.delete('resumeId');
        if (match.jobId) params.set('jobId', match.jobId);
        else params.delete('jobId');
        return params;
      });
    } catch (err) {
      if (token === matchSeq.current) setError(err.message || 'Unable to open the match report.');
    } finally {
      if (token === matchSeq.current) setLoading((state) => ({ ...state, open: false }));
    }
  };

  const deleteMatch = async (matchId) => {
    if (!window.confirm('Delete this match report? This does not delete the resume or job description.')) return;
    try {
      await api.delete(`/jobs/matches/${matchId}`);
      setMatches((prev) => prev.filter((item) => item.id !== matchId));
      if (currentMatch?.id === matchId) setCurrentMatch(null);
      setCompareIds((prev) => prev.filter((id) => id !== matchId));
      setCompareResult((prev) => (prev || []).filter((item) => item.id !== matchId));
      setSearchParams((params) => {
        if (params.get('matchId') === matchId) params.delete('matchId');
        return params;
      });
    } catch (err) {
      setError(err.message || 'Unable to delete the match report.');
    }
  };

  const deleteJob = async (jobId) => {
    if (!window.confirm('Delete this saved job description and its related matches?')) return;
    try {
      await api.delete(`/jobs/${jobId}`);
      const removedMatchIds = matches.filter((item) => item.jobId === jobId).map((item) => item.id);
      matchSeq.current += 1;
      compareSeq.current += 1;
      setJobs((prev) => prev.filter((item) => item.id !== jobId));
      setMatches((prev) => prev.filter((item) => item.jobId !== jobId));
      setCompareIds((prev) => prev.filter((id) => !removedMatchIds.includes(id)));
      setCompareResult((prev) => (prev || []).filter((item) => !removedMatchIds.includes(item.id)));
      if (selectedJobId === jobId) { setSelectedJobId(''); setJobPreview(null); setJobForm(EMPTY_JOB); }
      if (currentMatch?.jobId === jobId) setCurrentMatch(null);
      setSearchParams((params) => {
        if (params.get('jobId') === jobId) params.delete('jobId');
        if (removedMatchIds.includes(params.get('matchId'))) params.delete('matchId');
        return params;
      });
    } catch (err) {
      setError(err.message || 'Unable to delete the job description.');
    }
  };

  const toggleCompare = (id) => {
    compareSeq.current += 1;
    setCompareIds((prev) => prev.includes(id) ? prev.filter((item) => item !== id) : prev.length >= 4 ? prev : [...prev, id]);
  };

  const runCompare = async () => {
    if (compareIds.length < 2) return setError('Select at least two saved match reports to compare.');
    const token = ++compareSeq.current;
    const ids = [...compareIds];
    setLoading((state) => ({ ...state, compare: true }));
    setError('');
    try {
      const res = await api.post('/jobs/matches/compare', { ids });
      if (token !== compareSeq.current) return;
      setCompareResult(res.data.matches || []);
    } catch (err) {
      if (token === compareSeq.current) setError(err.message || 'Unable to compare selected matches.');
    } finally {
      setLoading((state) => ({ ...state, compare: false }));
    }
  };

  const skillGapLink = useMemo(() => {
    if (!currentMatch?.id && !currentMatch?._id) return '/skill-gap';
    const matchId = currentMatch.id || currentMatch._id;
    const params = new URLSearchParams();
    params.set('matchId', matchId);
    if (currentMatch.jobId || currentMatch.jobDescription) params.set('jobId', currentMatch.jobId || currentMatch.jobDescription);
    return `/skill-gap?${params.toString()}`;
  }, [currentMatch]);

  const previewRequirements = jobPreview?.requirements || {};

  return (
    <div className="min-h-screen bg-warm">
      <div className="p-4 sm:p-6 lg:p-8 max-w-[1320px] mx-auto space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-3">
          <div>
            <h1 className="font-heading text-[24px] font-bold text-charcoal mb-1">Job Description Matcher</h1>
            <p className="text-sm text-muted max-w-3xl">
              Compare a selected resume with a real job description. Results are rule-based, evidence-backed, and scoped to the selected resume version.
            </p>
          </div>
          <button onClick={loadInitial} className="inline-flex items-center gap-2 px-3 py-2 rounded-[8px] border border-borderc bg-white text-sm text-charcoal hover:bg-surface">
            <RefreshCw size={14} /> Refresh
          </button>
        </div>

        {error && <div role="alert" className="bg-red-50 border border-red-200 text-red-700 rounded-[10px] px-4 py-3 text-sm flex items-start gap-2"><AlertCircle size={16} className="mt-0.5" />{error}</div>}
        {notice && <div role="status" className="bg-sage border border-sage text-primary rounded-[10px] px-4 py-3 text-sm">{notice}</div>}

        <div className="grid xl:grid-cols-[1.1fr_0.9fr] gap-6 items-start">
          <div className="space-y-6">
            <div className="bg-white border border-borderc rounded-[14px] p-5 shadow-card space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="match-resume" className="text-xs font-medium text-muted mb-1 block">Resume to compare</label>
                  <select id="match-resume" value={selectedResumeId} onChange={(e) => {
                    matchSeq.current += 1;
                    const nextResumeId = e.target.value;
                    setSearchParams((params) => {
                      if (nextResumeId) params.set('resumeId', nextResumeId);
                      else params.delete('resumeId');
                      params.delete('matchId');
                      return params;
                    }, { replace: true });
                    setSelectedResumeId(nextResumeId);
                    setCurrentMatch(null);
                    setCompareResult(null);
                  }} className="w-full rounded-[8px] bg-surface border border-borderc px-3 py-2.5 text-sm text-charcoal">
                    <option value="">Select an uploaded resume</option>
                    {resumes.map((resume) => (
                      <option key={resume.id} value={resume.id}>
                        {resume.originalFileName || 'Resume'} {resume.createdAt ? `— ${new Date(resume.createdAt).toLocaleDateString()}` : ''}
                      </option>
                    ))}
                  </select>
                  {selectedResume && <p className="text-[11px] text-muted mt-1">Analysis: {selectedResume.analysisStatus || 'unknown'} {selectedResume.score !== null && selectedResume.score !== undefined ? `• Resume score ${selectedResume.score}%` : ''}</p>}
                </div>
                <div>
                  <label htmlFor="match-job" className="text-xs font-medium text-muted mb-1 block">Saved job description</label>
                  <div className="flex gap-2">
                    <select id="match-job" value={selectedJobId} onChange={(e) => { matchSeq.current += 1; setCurrentMatch(null); setCompareResult(null); loadJob(e.target.value); }} className="w-full rounded-[8px] bg-surface border border-borderc px-3 py-2.5 text-sm text-charcoal">
                      <option value="">New / unsaved job description</option>
                      {jobs.map((job) => (
                        <option key={job.id} value={job.id}>{job.title || 'Untitled role'}{job.company ? ` — ${job.company}` : ''}</option>
                      ))}
                    </select>
                    {selectedJobId && <button onClick={() => deleteJob(selectedJobId)} className="px-3 rounded-[8px] border border-red-200 text-red-600 hover:bg-red-50" title="Delete saved job" aria-label="Delete saved job description"><Trash2 size={15} /></button>}
                  </div>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <input aria-label="Job title (optional)" value={jobForm.title} onChange={(e) => updateJobField('title', e.target.value)} placeholder="Job title (optional)" className="rounded-[8px] bg-surface border border-borderc px-3 py-2.5 text-sm" />
                <input aria-label="Company (optional)" value={jobForm.company} onChange={(e) => updateJobField('company', e.target.value)} placeholder="Company (optional)" className="rounded-[8px] bg-surface border border-borderc px-3 py-2.5 text-sm" />
                <input aria-label="Location (optional)" value={jobForm.location} onChange={(e) => updateJobField('location', e.target.value)} placeholder="Location (optional)" className="rounded-[8px] bg-surface border border-borderc px-3 py-2.5 text-sm" />
                <input aria-label="Employment type (optional)" value={jobForm.employmentType} onChange={(e) => updateJobField('employmentType', e.target.value)} placeholder="Employment type (optional)" className="rounded-[8px] bg-surface border border-borderc px-3 py-2.5 text-sm" />
              </div>

              <div>
                <label htmlFor="match-description" className="text-xs font-medium text-muted mb-1 block">Job description</label>
                <textarea id="match-description" value={jobForm.description} onChange={(e) => updateJobField('description', e.target.value)} rows={12} placeholder="Paste the real job description here..." className="w-full rounded-[8px] bg-surface border border-borderc px-3 py-3 text-sm text-charcoal focus:outline-none focus:ring-2 focus:ring-primary/20" />
                <p className="text-[11px] text-muted mt-1">Only requirements present in the supplied JD are evaluated. The system will not invent missing employer requirements.</p>
              </div>

              <details className="rounded-[10px] border border-borderc bg-surface/60 px-3 py-2">
                <summary className="cursor-pointer text-sm font-medium text-charcoal">Add structured job details (optional)</summary>
                <div className="grid sm:grid-cols-2 gap-3 mt-3">
                  <div>
                    <label htmlFor="match-required-skills" className="text-[11px] font-medium text-muted mb-1 block">Required skills</label>
                    <input id="match-required-skills" value={jobForm.requiredSkills} onChange={(e) => updateJobField('requiredSkills', e.target.value)} placeholder="React, Node.js, SQL" className="w-full rounded-[8px] bg-white border border-borderc px-3 py-2 text-sm" />
                  </div>
                  <div>
                    <label htmlFor="match-preferred-skills" className="text-[11px] font-medium text-muted mb-1 block">Preferred skills</label>
                    <input id="match-preferred-skills" value={jobForm.preferredSkills} onChange={(e) => updateJobField('preferredSkills', e.target.value)} placeholder="TypeScript, Docker" className="w-full rounded-[8px] bg-white border border-borderc px-3 py-2 text-sm" />
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="match-responsibilities" className="text-[11px] font-medium text-muted mb-1 block">Responsibilities (one per line)</label>
                    <textarea id="match-responsibilities" value={jobForm.responsibilities} onChange={(e) => updateJobField('responsibilities', e.target.value)} rows={3} placeholder="Build responsive interfaces&#10;Integrate REST APIs" className="w-full rounded-[8px] bg-white border border-borderc px-3 py-2 text-sm" />
                  </div>
                  <div>
                    <label htmlFor="match-experience" className="text-[11px] font-medium text-muted mb-1 block">Experience requirement</label>
                    <input id="match-experience" value={jobForm.experience} onChange={(e) => updateJobField('experience', e.target.value)} placeholder="1+ years or internship experience" className="w-full rounded-[8px] bg-white border border-borderc px-3 py-2 text-sm" />
                  </div>
                  <div>
                    <label htmlFor="match-education" className="text-[11px] font-medium text-muted mb-1 block">Education requirement</label>
                    <input id="match-education" value={jobForm.education} onChange={(e) => updateJobField('education', e.target.value)} placeholder="Bachelor's in Computer Science" className="w-full rounded-[8px] bg-white border border-borderc px-3 py-2 text-sm" />
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="match-certifications" className="text-[11px] font-medium text-muted mb-1 block">Certifications (optional)</label>
                    <input id="match-certifications" value={jobForm.certifications} onChange={(e) => updateJobField('certifications', e.target.value)} placeholder="AWS Cloud Practitioner" className="w-full rounded-[8px] bg-white border border-borderc px-3 py-2 text-sm" />
                  </div>
                </div>
              </details>

              <div className="flex flex-wrap gap-2">
                <button onClick={analyzeDescription} disabled={loading.analyze} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[8px] border border-borderc bg-white text-sm font-medium text-charcoal hover:bg-surface disabled:opacity-50">
                  {loading.analyze ? <LoaderCircle size={14} className="animate-spin" /> : <Search size={14} />} Analyze JD
                </button>
                <button onClick={saveDescription} disabled={loading.save} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[8px] border border-borderc bg-white text-sm font-medium text-charcoal hover:bg-surface disabled:opacity-50">
                  <Save size={14} /> Save JD
                </button>
                <button onClick={() => runMatch({ save: false })} disabled={loading.match} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[8px] bg-primary text-white text-sm font-medium hover:bg-secondary disabled:opacity-50">
                  {loading.match ? <LoaderCircle size={14} className="animate-spin" /> : <Briefcase size={14} />} Check Match
                </button>
                <button onClick={() => runMatch({ save: true })} disabled={loading.match} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[8px] border border-primary text-primary text-sm font-medium hover:bg-sage disabled:opacity-50">
                  {loading.match ? <LoaderCircle size={14} className="animate-spin" /> : <Save size={14} />} Save Match Report
                </button>
              </div>
            </div>

            {jobPreview && (
              <div className="bg-white border border-borderc rounded-[14px] p-5 shadow-card">
                <div className="flex items-center justify-between gap-3 mb-4">
                  <div>
                    <h2 className="font-heading text-[16px] font-semibold text-charcoal">Extracted job requirements</h2>
                    <p className="text-[12px] text-muted">Review what was detected before relying on the match.</p>
                  </div>
                  <span className="text-[11px] text-muted">Rule-based extraction</span>
                </div>
                <div className="grid md:grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted mb-2">Required skills</p>
                    <div className="flex flex-wrap gap-2">{(previewRequirements.requiredSkills || []).length ? previewRequirements.requiredSkills.map((item) => <span key={item.name} className="px-2.5 py-1 rounded-full bg-sage text-primary text-[12px]">{item.name}</span>) : <span className="text-muted text-[12px]">No explicit required skills detected.</span>}</div>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted mb-2">Preferred skills</p>
                    <div className="flex flex-wrap gap-2">{(previewRequirements.preferredSkills || []).length ? previewRequirements.preferredSkills.map((item) => <span key={item.name} className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-[12px]">{item.name}</span>) : <span className="text-muted text-[12px]">No preferred skills detected.</span>}</div>
                  </div>
                </div>
                <div className="grid md:grid-cols-3 gap-4 mt-4 text-[12px] text-muted">
                  <div><p className="font-medium text-charcoal mb-1">Experience</p>{(previewRequirements.experience?.requirements || []).length ? previewRequirements.experience.requirements.map((r) => <p key={r.id || r.text}>• {r.text}</p>) : <p>Not specified by employer.</p>}</div>
                  <div><p className="font-medium text-charcoal mb-1">Education / Certifications</p>{(previewRequirements.education?.requirements || []).length || (previewRequirements.education?.certifications || []).length ? [...(previewRequirements.education?.requirements || []), ...(previewRequirements.education?.certifications || [])].map((r, i) => <p key={`${r.text || r.name}-${i}`}>• {r.text || r.name}</p>) : <p>Not specified by employer.</p>}</div>
                  <div><p className="font-medium text-charcoal mb-1">Responsibilities</p>{(previewRequirements.responsibilities || []).length ? previewRequirements.responsibilities.slice(0, 4).map((r) => <p key={r.id || r.text}>• {r.text}</p>) : <p>No explicit responsibilities extracted.</p>}</div>
                </div>
                {((jobPreview.extractionWarnings || previewRequirements.extractionWarnings || []).length > 0) && (
                  <div className="mt-4 rounded-[10px] border border-amber-200 bg-amber-50 px-3 py-2 text-[12px] text-amber-800">
                    <p className="font-medium mb-1 inline-flex items-center gap-1"><AlertCircle size={13} /> Extraction review</p>
                    <ul className="list-disc pl-4 space-y-1">
                      {(jobPreview.extractionWarnings || previewRequirements.extractionWarnings || []).map((warning, index) => (
                        <li key={index}>{warning}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="space-y-6">
            {currentMatch ? (
              <div className="bg-white border border-borderc rounded-[14px] p-5 shadow-card">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs uppercase tracking-wide text-muted font-semibold">Match report</p>
                    <h2 className="font-heading text-[18px] font-semibold text-charcoal">{currentMatch.jobTitle || currentMatch.jobSnapshot?.title || 'Job match'}</h2>
                    <p className="text-sm text-muted">{currentMatch.companyName || currentMatch.jobSnapshot?.company || 'Company not specified'}</p>
                    <div className="text-[11px] text-muted mt-1 space-y-0.5">
                      <p>Resume: {currentMatch.resumeSnapshot?.originalFileName || selectedResume?.originalFileName || 'Selected resume'}
                        {(currentMatch.resumeSnapshot?.createdAt || selectedResume?.createdAt) ? ` (uploaded ${new Date(currentMatch.resumeSnapshot?.createdAt || selectedResume.createdAt).toLocaleDateString()})` : ''}
                      </p>
                      <p>
                        {currentMatch.saved === false
                          ? 'Computed now (not saved)'
                          : `Saved ${currentMatch.createdAt ? new Date(currentMatch.createdAt).toLocaleString() : ''}`}
                        {' • '}
                        Engine: {currentMatch.engine || 'rule-based'} v{currentMatch.version || '—'}
                      </p>
                    </div>
                  </div>
                  <ScoreRing score={currentMatch.overallScore} insufficient={currentMatch.insufficientInformation} />
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <StatusBadge status={currentMatch.assessment || 'Insufficient Information'} />
                  {currentMatch.aiGenerated === false && <span className="text-[11px] text-muted">Rule-based, not AI-generated</span>}
                </div>
                {(currentMatch.insufficientInformation || currentMatch.overallScore === null) && (
                  <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-[8px] px-3 py-2 mt-3">
                    Insufficient information to calculate a meaningful match. The job description does not contain enough specific, verifiable requirements.
                  </p>
                )}
                <p className="text-sm text-muted mt-4">{currentMatch.summary}</p>
                <div className="mt-4 space-y-3">
                  {(currentMatch.scoreBreakdown || []).map((item) => {
                    const applicable = item.applicable !== false && item.status !== 'Not Specified';
                    const percentage = applicable && Number.isFinite(Number(item.percentage)) ? Number(item.percentage) : 0;
                    return (
                      <div key={item.key}>
                        <div className="flex items-center justify-between text-[12px] mb-1 gap-3">
                          <span className="text-charcoal">{item.label}</span>
                          <span className="text-muted text-right">
                            {applicable ? (
                              <>
                                {item.score}/{item.max} • {percentage}%
                                {item.status === 'Uncertain' && <span className="ml-1 text-slate-500">(uncertain)</span>}
                              </>
                            ) : (
                              <span className="text-slate-500">Not specified — not scored</span>
                            )}
                          </span>
                        </div>
                        <div className="h-2 bg-surface rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${applicable ? 'bg-primary' : 'bg-slate-200'}`}
                            style={{ width: `${applicable ? percentage : 0}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="mt-4 p-3 rounded-[10px] bg-surface text-[12px] text-muted">
                  <p className="font-medium text-charcoal mb-1">What this score means</p>
                  <p>This is an internal rule-based compatibility estimate between your selected resume version and this job description. It is not an employer ATS score and does not guarantee an interview. Categories marked Not Specified are excluded and the remaining weights are re-normalized.</p>
                  <p className="mt-2">{currentMatch.limitationNote || 'Only requirements present in the supplied job description are evaluated.'}</p>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {currentMatch.id || currentMatch._id ? (
                    <Link to={skillGapLink} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[8px] bg-primary text-white text-sm font-medium hover:bg-secondary">
                      Explore My Skill Gaps <ArrowRight size={14} />
                    </Link>
                  ) : (
                    <span className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[8px] bg-surface text-muted text-sm">
                      Save this match report to open Skill Gap context
                    </span>
                  )}
                </div>
              </div>
            ) : (
              <div className="bg-white border border-borderc rounded-[14px] p-10 text-center shadow-card">
                <FileText size={26} className="text-muted mx-auto mb-3" />
                <h3 className="font-heading text-[16px] font-semibold text-charcoal mb-1">No match report yet</h3>
                <p className="text-sm text-muted">Select a resume, add a job description, and run a match to see evidence-based results.</p>
              </div>
            )}

            <div className="bg-white border border-borderc rounded-[14px] p-5 shadow-card">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-heading text-[15px] font-semibold text-charcoal">Match history</h3>
                <span className="text-[11px] text-muted">{matches.length} saved</span>
              </div>
              <div className="space-y-2 max-h-[360px] overflow-auto pr-1">
                {matches.length ? matches.map((match) => (
                  <div key={match.id} className={`border rounded-[10px] p-3 ${currentMatch?.id === match.id ? 'border-primary bg-sage/20' : 'border-borderc'}`}>
                    <div className="flex items-start justify-between gap-2">
                      <button onClick={() => openMatch(match.id)} disabled={loading.open} className="text-left disabled:opacity-60">
                        <p className="text-sm font-medium text-charcoal">{match.jobTitle || 'Job match'}</p>
                        <p className="text-[11px] text-muted">{match.companyName || 'Company not specified'} • {formatScore(match.overallScore)} • {match.createdAt ? new Date(match.createdAt).toLocaleDateString() : ''}</p>
                      </button>
                      <div className="flex items-center gap-2">
                        <label className="text-[11px] text-muted inline-flex items-center gap-1"><input type="checkbox" checked={compareIds.includes(match.id)} onChange={() => toggleCompare(match.id)} /> Compare</label>
                        <button onClick={() => deleteMatch(match.id)} className="text-red-500 hover:text-red-700" title="Delete match" aria-label="Delete match report"><Trash2 size={14} /></button>
                      </div>
                    </div>
                  </div>
                )) : <p className="text-sm text-muted">Saved match reports will appear here.</p>}
              </div>
              <div className="mt-3 flex gap-2">
                <button onClick={runCompare} disabled={loading.compare || compareIds.length < 2} className="inline-flex items-center gap-2 px-3 py-2 rounded-[8px] border border-borderc text-sm disabled:opacity-50"><GitCompareArrows size={14} /> Compare selected</button>
                {compareIds.length > 0 && <button onClick={() => { compareSeq.current += 1; setCompareIds([]); setCompareResult(null); }} className="px-3 py-2 rounded-[8px] text-sm text-muted hover:bg-surface">Clear</button>}
              </div>
            </div>
          </div>
        </div>

        {currentMatch && (
          <div className="grid lg:grid-cols-2 gap-6">
            <RequirementList title="Required skills" items={currentMatch.requiredSkills} empty="No required skills were identified in the job description." />
            <RequirementList title="Preferred skills" items={currentMatch.preferredSkills} empty="No preferred skills were identified in the job description." />
            <RequirementList title="Experience alignment" items={currentMatch.experienceAlignment} empty="No experience requirements were specified by the employer." />
            <RequirementList title="Education & certification alignment" items={currentMatch.educationAlignment} empty="No education or certification requirements were specified by the employer." />
            <RequirementList title="Responsibility / project evidence" items={currentMatch.responsibilityAlignment} empty="No specific responsibilities were extracted for comparison." />
            <div className="bg-white border border-borderc rounded-[14px] p-5 shadow-card">
              <h3 className="font-heading text-[15px] font-semibold text-charcoal mb-3">Missing / weak requirements</h3>
              {(currentMatch.missingRequirements || []).length ? (
                <div className="space-y-3">
                  {currentMatch.missingRequirements.map((item, index) => (
                    <div key={`${item.requirement}-${index}`} className="border border-borderc rounded-[10px] p-3">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-medium text-charcoal">{item.requirement}</p>
                        <span className={`px-2 py-0.5 rounded-full text-[11px] ${priorityStyle[item.priority] || priorityStyle.medium}`}>{item.priority || 'medium'}</span>
                      </div>
                      <p className="text-[12px] text-muted mt-1">{item.whyItMatters}</p>
                      <p className="text-[12px] text-muted mt-1"><span className="font-medium text-charcoal">Action:</span> {item.suggestedAction}</p>
                    </div>
                  ))}
                </div>
              ) : <p className="text-sm text-muted">No missing or weak requirements were identified for the extracted JD requirements.</p>}
            </div>
          </div>
        )}

        {currentMatch && (
          <div className="bg-white border border-borderc rounded-[14px] p-5 shadow-card">
            <h3 className="font-heading text-[15px] font-semibold text-charcoal mb-3">Job-specific recommendations</h3>
            {(currentMatch.recommendations || []).length ? (
              <div className="grid md:grid-cols-2 gap-3">
                {currentMatch.recommendations.map((item, index) => (
                  <div key={`${item.requirement}-${index}`} className="border border-borderc rounded-[10px] p-3">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <p className="text-sm font-medium text-charcoal">{item.requirement || 'Recommendation'}</p>
                      <span className={`px-2 py-0.5 rounded-full text-[11px] ${priorityStyle[item.priority] || priorityStyle.medium}`}>{item.priority}</span>
                    </div>
                    {item.issue && <p className="text-[12px] text-muted">{item.issue}</p>}
                    {item.why && <p className="text-[12px] text-muted mt-1"><span className="font-medium text-charcoal">Why it matters:</span> {item.why}</p>}
                    {item.evidence && <p className="text-[12px] text-muted mt-1"><span className="font-medium text-charcoal">Evidence:</span> {item.evidence}</p>}
                    <p className="text-[12px] text-muted mt-1"><span className="font-medium text-charcoal">Suggested:</span> {item.action}</p>
                  </div>
                ))}
              </div>
            ) : <p className="text-sm text-muted">No recommendations were generated.</p>}
          </div>
        )}

        {compareResult?.length > 0 && (
          <div className="bg-white border border-borderc rounded-[14px] p-5 shadow-card">
            <h3 className="font-heading text-[15px] font-semibold text-charcoal mb-3">Match comparison</h3>
            <div className="overflow-auto">
              <table aria-label="Match comparison" className="w-full text-sm">
                <thead>
                  <tr className="text-left text-muted border-b border-borderc">
                    <th scope="col" className="py-2 pr-3">Report</th>
                    <th scope="col" className="py-2 pr-3">Resume</th>
                    <th scope="col" className="py-2 pr-3">Job</th>
                    <th scope="col" className="py-2 pr-3">Score</th>
                    <th scope="col" className="py-2 pr-3">Required matched</th>
                    <th scope="col" className="py-2 pr-3">Missing/Partial</th>
                    <th scope="col" className="py-2 pr-3">Created</th>
                  </tr>
                </thead>
                <tbody>
                  {compareResult.map((match) => (
                    <tr key={match.id} className="border-b border-borderc/60">
                      <td className="py-2 pr-3 font-medium text-charcoal">{match.id.slice(-6)}</td>
                      <td className="py-2 pr-3">{match.resumeSnapshot?.originalFileName || 'Resume'}</td>
                      <td className="py-2 pr-3">{match.jobTitle || 'Job'}{match.companyName ? ` — ${match.companyName}` : ''}</td>
                      <td className="py-2 pr-3">{formatScore(match.overallScore)}</td>
                      <td className="py-2 pr-3">{(match.requiredSkills || []).filter((i) => i.status === 'Matched').length}/{(match.requiredSkills || []).length}</td>
                      <td className="py-2 pr-3">{(match.requiredSkills || []).filter((i) => i.status === 'Missing').length}/{(match.requiredSkills || []).filter((i) => i.status === 'Partially Matched').length}</td>
                      <td className="py-2 pr-3">{match.createdAt ? new Date(match.createdAt).toLocaleDateString() : ''}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {loading.init && <div className="text-sm text-muted inline-flex items-center gap-2"><LoaderCircle size={14} className="animate-spin" /> Loading matcher data...</div>}
      </div>
    </div>
  );
}
