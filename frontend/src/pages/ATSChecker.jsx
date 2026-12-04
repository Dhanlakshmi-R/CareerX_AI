import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Clock3,
  FileText,
  GitCompareArrows,
  LoaderCircle,
  RefreshCw,
  Save,
  Search,
  Trash2,
  XCircle,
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
  'Not specified by employer': 'bg-slate-100 text-slate-600 border-slate-200',
};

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

function ScoreRing({ score }) {
  const safe = Math.max(0, Math.min(100, Number(score) || 0));
  return (
    <div
      className="w-28 h-28 rounded-full grid place-items-center"
      style={{ background: `conic-gradient(#2F5D50 ${safe * 3.6}deg, #E5E7EB 0deg)` }}
      aria-label={`Overall match score ${safe}%`}
    >
      <div className="w-20 h-20 rounded-full bg-white grid place-items-center border border-borderc">
        <div className="text-center">
          <div className="font-heading text-[24px] font-bold text-charcoal leading-none">{safe}%</div>
          <div className="text-[10px] text-muted mt-1">Match</div>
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
  const [loading, setLoading] = useState({ init: true, analyze: false, save: false, compare: false });
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const selectedResume = useMemo(() => resumes.find((item) => item.id === selectedResumeId) || null, [resumes, selectedResumeId]);

  const loadInitial = async () => {
    setLoading((state) => ({ ...state, init: true }));
    setError('');
    try {
      const [resumeRes, jobRes, matchRes] = await Promise.all([
        api.get('/resume/history'),
        api.get('/jobs'),
        api.get('/jobs/matches/history'),
      ]);
      const resumeItems = resumeRes.data.resumes || [];
      const jobItems = jobRes.data.jobs || [];
      const matchItems = matchRes.data.matches || [];
      setResumes(resumeItems);
      setJobs(jobItems);
      setMatches(matchItems);

      const qResume = searchParams.get('resumeId');
      const qJob = searchParams.get('jobId');
      const qMatch = searchParams.get('matchId');
      const defaultResume = resumeItems.find((item) => item.id === qResume) || resumeItems[0];
      if (defaultResume) setSelectedResumeId(defaultResume.id);
      const defaultJob = jobItems.find((item) => item.id === qJob);
      if (defaultJob) {
        setSelectedJobId(defaultJob.id);
        setJobForm(formFromJob(defaultJob));
        setJobPreview(defaultJob);
      }
      if (qMatch) {
        const detail = await api.get(`/jobs/matches/${qMatch}`);
        setCurrentMatch(detail.data.match);
        if (detail.data.match?.resumeId) setSelectedResumeId(detail.data.match.resumeId);
        if (detail.data.match?.jobId) setSelectedJobId(detail.data.match.jobId);
      }
    } catch (err) {
      setError(err.message || 'Unable to load Job Description Matcher data.');
    } finally {
      setLoading((state) => ({ ...state, init: false }));
    }
  };

  useEffect(() => { loadInitial(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const updateJobField = (field, value) => {
    if (selectedJobId) {
      setSelectedJobId('');
      setJobPreview(null);
      setNotice('You are editing a saved job description as a new unsaved job. Save it to keep a reusable version.');
    }
    setJobForm((state) => ({ ...state, [field]: value }));
  };

  const loadJob = async (jobId) => {
    if (!jobId) {
      setSelectedJobId('');
      setJobPreview(null);
      setJobForm(EMPTY_JOB);
      return;
    }
    setError('');
    try {
      const res = await api.get(`/jobs/${jobId}`);
      const job = res.data.job;
      setSelectedJobId(job.id);
      setJobPreview(job);
      setJobForm(formFromJob(job));
    } catch (err) {
      setError(err.message || 'Unable to load the saved job description.');
    }
  };

  const analyzeDescription = async () => {
    setLoading((state) => ({ ...state, analyze: true }));
    setError('');
    setNotice('');
    try {
      const res = await api.post('/jobs/analyze', buildJobPayload(jobForm));
      setJobPreview({ ...res.data, id: selectedJobId || res.data.id, description: res.data.content });
      setNotice('Job description analyzed. Review extracted requirements before saving or matching.');
    } catch (err) {
      setError(err.message || 'Unable to analyze the job description.');
    } finally {
      setLoading((state) => ({ ...state, analyze: false }));
    }
  };

  const saveDescription = async () => {
    setLoading((state) => ({ ...state, save: true }));
    setError('');
    setNotice('');
    try {
      const res = await api.post('/jobs/save', buildJobPayload(jobForm));
      const job = res.data.job;
      setJobs((prev) => [job, ...prev.filter((item) => item.id !== job.id)]);
      setSelectedJobId(job.id);
      setJobPreview(job);
      setNotice('Job description saved. You can reuse it for future resume comparisons.');
    } catch (err) {
      setError(err.message || 'Unable to save the job description.');
    } finally {
      setLoading((state) => ({ ...state, save: false }));
    }
  };

  const runMatch = async ({ save }) => {
    if (!selectedResumeId) return setError('Select an uploaded resume before matching.');
    setLoading((state) => ({ ...state, [save ? 'save' : 'analyze']: true }));
    setError('');
    setNotice('');
    try {
      let jobId = selectedJobId;
      if (!jobId) {
        const saveRes = await api.post('/jobs/save', buildJobPayload(jobForm));
        const job = saveRes.data.job;
        jobId = job.id;
        setJobs((prev) => [job, ...prev.filter((item) => item.id !== job.id)]);
        setSelectedJobId(job.id);
        setJobPreview(job);
      }
      const endpoint = save ? '/jobs/matches/save' : '/jobs/matches/analyze';
      const res = await api.post(endpoint, { resumeId: selectedResumeId, jobId, ...buildJobPayload(jobForm) });
      if (save) {
        const match = res.data.match;
        setCurrentMatch(match);
        setMatches((prev) => [match, ...prev.filter((item) => item.id !== match.id)]);
        setSearchParams((params) => {
          params.set('resumeId', selectedResumeId);
          params.set('jobId', jobId);
          params.set('matchId', match.id);
          return params;
        });
        setNotice('Match report saved to your history.');
      } else {
        setCurrentMatch(res.data.result);
        setNotice('Match computed. Save it if you want to reopen or compare it later.');
      }
    } catch (err) {
      setError(err.message || 'Unable to compare the resume with this job.');
    } finally {
      setLoading((state) => ({ ...state, [save ? 'save' : 'analyze']: false }));
    }
  };

  const openMatch = async (matchId) => {
    setError('');
    try {
      const res = await api.get(`/jobs/matches/${matchId}`);
      const match = res.data.match;
      setCurrentMatch(match);
      if (match.resumeId) setSelectedResumeId(match.resumeId);
      if (match.jobId) await loadJob(match.jobId);
      setSearchParams((params) => {
        params.set('matchId', match.id);
        if (match.resumeId) params.set('resumeId', match.resumeId);
        if (match.jobId) params.set('jobId', match.jobId);
        return params;
      });
    } catch (err) {
      setError(err.message || 'Unable to open the match report.');
    }
  };

  const deleteMatch = async (matchId) => {
    if (!window.confirm('Delete this match report? This does not delete the resume or job description.')) return;
    try {
      await api.delete(`/jobs/matches/${matchId}`);
      setMatches((prev) => prev.filter((item) => item.id !== matchId));
      if (currentMatch?.id === matchId) setCurrentMatch(null);
      setCompareIds((prev) => prev.filter((id) => id !== matchId));
    } catch (err) {
      setError(err.message || 'Unable to delete the match report.');
    }
  };

  const deleteJob = async (jobId) => {
    if (!window.confirm('Delete this saved job description and its related matches?')) return;
    try {
      await api.delete(`/jobs/${jobId}`);
      setJobs((prev) => prev.filter((item) => item.id !== jobId));
      setMatches((prev) => prev.filter((item) => item.jobId !== jobId));
      if (selectedJobId === jobId) { setSelectedJobId(''); setJobPreview(null); setJobForm(EMPTY_JOB); }
      if (currentMatch?.jobId === jobId) setCurrentMatch(null);
    } catch (err) {
      setError(err.message || 'Unable to delete the job description.');
    }
  };

  const toggleCompare = (id) => {
    setCompareIds((prev) => prev.includes(id) ? prev.filter((item) => item !== id) : prev.length >= 4 ? prev : [...prev, id]);
  };

  const runCompare = async () => {
    if (compareIds.length < 2) return setError('Select at least two saved match reports to compare.');
    setLoading((state) => ({ ...state, compare: true }));
    setError('');
    try {
      const res = await api.post('/jobs/matches/compare', { ids: compareIds });
      setCompareResult(res.data.matches || []);
    } catch (err) {
      setError(err.message || 'Unable to compare selected matches.');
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
    <div className="min-h-screen bg-[#F4F6F3]">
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

        {error && <div className="bg-red-50 border border-red-200 text-red-700 rounded-[10px] px-4 py-3 text-sm flex items-start gap-2"><AlertCircle size={16} className="mt-0.5" />{error}</div>}
        {notice && <div className="bg-sage border border-sage text-primary rounded-[10px] px-4 py-3 text-sm">{notice}</div>}

        <div className="grid xl:grid-cols-[1.1fr_0.9fr] gap-6 items-start">
          <div className="space-y-6">
            <div className="bg-white border border-borderc rounded-[14px] p-5 shadow-card space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-medium text-muted mb-1 block">Resume to compare</label>
                  <select value={selectedResumeId} onChange={(e) => { setSelectedResumeId(e.target.value); setCurrentMatch(null); setCompareResult(null); }} className="w-full rounded-[8px] bg-surface border border-borderc px-3 py-2.5 text-sm text-charcoal">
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
                  <label className="text-xs font-medium text-muted mb-1 block">Saved job description</label>
                  <div className="flex gap-2">
                    <select value={selectedJobId} onChange={(e) => { setCurrentMatch(null); setCompareResult(null); loadJob(e.target.value); }} className="w-full rounded-[8px] bg-surface border border-borderc px-3 py-2.5 text-sm text-charcoal">
                      <option value="">New / unsaved job description</option>
                      {jobs.map((job) => (
                        <option key={job.id} value={job.id}>{job.title || 'Untitled role'}{job.company ? ` — ${job.company}` : ''}</option>
                      ))}
                    </select>
                    {selectedJobId && <button onClick={() => deleteJob(selectedJobId)} className="px-3 rounded-[8px] border border-red-200 text-red-600 hover:bg-red-50" title="Delete saved job"><Trash2 size={15} /></button>}
                  </div>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <input value={jobForm.title} onChange={(e) => updateJobField('title', e.target.value)} placeholder="Job title (optional)" className="rounded-[8px] bg-surface border border-borderc px-3 py-2.5 text-sm" />
                <input value={jobForm.company} onChange={(e) => updateJobField('company', e.target.value)} placeholder="Company (optional)" className="rounded-[8px] bg-surface border border-borderc px-3 py-2.5 text-sm" />
                <input value={jobForm.location} onChange={(e) => updateJobField('location', e.target.value)} placeholder="Location (optional)" className="rounded-[8px] bg-surface border border-borderc px-3 py-2.5 text-sm" />
                <input value={jobForm.employmentType} onChange={(e) => updateJobField('employmentType', e.target.value)} placeholder="Employment type (optional)" className="rounded-[8px] bg-surface border border-borderc px-3 py-2.5 text-sm" />
              </div>

              <div>
                <label className="text-xs font-medium text-muted mb-1 block">Job description</label>
                <textarea value={jobForm.description} onChange={(e) => updateJobField('description', e.target.value)} rows={12} placeholder="Paste the real job description here..." className="w-full rounded-[8px] bg-surface border border-borderc px-3 py-3 text-sm text-charcoal focus:outline-none focus:ring-2 focus:ring-primary/20" />
                <p className="text-[11px] text-muted mt-1">Only requirements present in the supplied JD are evaluated. The system will not invent missing employer requirements.</p>
              </div>

              <details className="rounded-[10px] border border-borderc bg-surface/60 px-3 py-2">
                <summary className="cursor-pointer text-sm font-medium text-charcoal">Add structured job details (optional)</summary>
                <div className="grid sm:grid-cols-2 gap-3 mt-3">
                  <div>
                    <label className="text-[11px] font-medium text-muted mb-1 block">Required skills</label>
                    <input value={jobForm.requiredSkills} onChange={(e) => updateJobField('requiredSkills', e.target.value)} placeholder="React, Node.js, SQL" className="w-full rounded-[8px] bg-white border border-borderc px-3 py-2 text-sm" />
                  </div>
                  <div>
                    <label className="text-[11px] font-medium text-muted mb-1 block">Preferred skills</label>
                    <input value={jobForm.preferredSkills} onChange={(e) => updateJobField('preferredSkills', e.target.value)} placeholder="TypeScript, Docker" className="w-full rounded-[8px] bg-white border border-borderc px-3 py-2 text-sm" />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-[11px] font-medium text-muted mb-1 block">Responsibilities (one per line)</label>
                    <textarea value={jobForm.responsibilities} onChange={(e) => updateJobField('responsibilities', e.target.value)} rows={3} placeholder="Build responsive interfaces&#10;Integrate REST APIs" className="w-full rounded-[8px] bg-white border border-borderc px-3 py-2 text-sm" />
                  </div>
                  <div>
                    <label className="text-[11px] font-medium text-muted mb-1 block">Experience requirement</label>
                    <input value={jobForm.experience} onChange={(e) => updateJobField('experience', e.target.value)} placeholder="1+ years or internship experience" className="w-full rounded-[8px] bg-white border border-borderc px-3 py-2 text-sm" />
                  </div>
                  <div>
                    <label className="text-[11px] font-medium text-muted mb-1 block">Education requirement</label>
                    <input value={jobForm.education} onChange={(e) => updateJobField('education', e.target.value)} placeholder="Bachelor's in Computer Science" className="w-full rounded-[8px] bg-white border border-borderc px-3 py-2 text-sm" />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-[11px] font-medium text-muted mb-1 block">Certifications (optional)</label>
                    <input value={jobForm.certifications} onChange={(e) => updateJobField('certifications', e.target.value)} placeholder="AWS Cloud Practitioner" className="w-full rounded-[8px] bg-white border border-borderc px-3 py-2 text-sm" />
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
                <button onClick={() => runMatch({ save: false })} disabled={loading.analyze} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[8px] bg-primary text-white text-sm font-medium hover:bg-secondary disabled:opacity-50">
                  {loading.analyze ? <LoaderCircle size={14} className="animate-spin" /> : <Briefcase size={14} />} Check Match
                </button>
                <button onClick={() => runMatch({ save: true })} disabled={loading.save} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[8px] border border-primary text-primary text-sm font-medium hover:bg-sage disabled:opacity-50">
                  <Save size={14} /> Save Match Report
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
                    <p className="text-[11px] text-muted mt-1">Resume: {currentMatch.resumeSnapshot?.originalFileName || selectedResume?.originalFileName || 'Selected resume'} • {currentMatch.createdAt ? new Date(currentMatch.createdAt).toLocaleString() : 'Not saved yet'}</p>
                  </div>
                  <ScoreRing score={currentMatch.overallScore} />
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <StatusBadge status={currentMatch.assessment} />
                  <span className="text-[11px] text-muted">Engine: {currentMatch.engine}/{currentMatch.version || '1.0.0'}</span>
                  {currentMatch.aiGenerated === false && <span className="text-[11px] text-muted">Not AI-generated</span>}
                </div>
                <p className="text-sm text-muted mt-4">{currentMatch.summary}</p>
                <div className="mt-4 space-y-3">
                  {(currentMatch.scoreBreakdown || []).map((item) => (
                    <div key={item.key}>
                      <div className="flex items-center justify-between text-[12px] mb-1"><span className="text-charcoal">{item.label}</span><span className="text-muted">{item.score}/{item.max}</span></div>
                      <div className="h-2 bg-surface rounded-full overflow-hidden"><div className="h-full bg-primary rounded-full" style={{ width: `${item.percentage || 0}%` }} /></div>
                    </div>
                  ))}
                </div>
                <div className="mt-4 p-3 rounded-[10px] bg-surface text-[12px] text-muted">
                  <p className="font-medium text-charcoal mb-1">Limitations</p>
                  <p>{currentMatch.limitationNote || 'This is an internal rule-based compatibility estimate, not an employer ATS score.'}</p>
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
                      <button onClick={() => openMatch(match.id)} className="text-left">
                        <p className="text-sm font-medium text-charcoal">{match.jobTitle || 'Job match'}</p>
                        <p className="text-[11px] text-muted">{match.companyName || 'Company not specified'} • {match.overallScore}% • {match.createdAt ? new Date(match.createdAt).toLocaleDateString() : ''}</p>
                      </button>
                      <div className="flex items-center gap-2">
                        <label className="text-[11px] text-muted inline-flex items-center gap-1"><input type="checkbox" checked={compareIds.includes(match.id)} onChange={() => toggleCompare(match.id)} /> Compare</label>
                        <button onClick={() => deleteMatch(match.id)} className="text-red-500 hover:text-red-700" title="Delete match"><Trash2 size={14} /></button>
                      </div>
                    </div>
                  </div>
                )) : <p className="text-sm text-muted">Saved match reports will appear here.</p>}
              </div>
              <div className="mt-3 flex gap-2">
                <button onClick={runCompare} disabled={loading.compare || compareIds.length < 2} className="inline-flex items-center gap-2 px-3 py-2 rounded-[8px] border border-borderc text-sm disabled:opacity-50"><GitCompareArrows size={14} /> Compare selected</button>
                {compareIds.length > 0 && <button onClick={() => { setCompareIds([]); setCompareResult(null); }} className="px-3 py-2 rounded-[8px] text-sm text-muted hover:bg-surface">Clear</button>}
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
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-muted border-b border-borderc">
                    <th className="py-2 pr-3">Report</th>
                    <th className="py-2 pr-3">Resume</th>
                    <th className="py-2 pr-3">Job</th>
                    <th className="py-2 pr-3">Score</th>
                    <th className="py-2 pr-3">Required matched</th>
                    <th className="py-2 pr-3">Missing/Partial</th>
                    <th className="py-2 pr-3">Created</th>
                  </tr>
                </thead>
                <tbody>
                  {compareResult.map((match) => (
                    <tr key={match.id} className="border-b border-borderc/60">
                      <td className="py-2 pr-3 font-medium text-charcoal">{match.id.slice(-6)}</td>
                      <td className="py-2 pr-3">{match.resumeSnapshot?.originalFileName || 'Resume'}</td>
                      <td className="py-2 pr-3">{match.jobTitle || 'Job'}{match.companyName ? ` — ${match.companyName}` : ''}</td>
                      <td className="py-2 pr-3">{match.overallScore}%</td>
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
