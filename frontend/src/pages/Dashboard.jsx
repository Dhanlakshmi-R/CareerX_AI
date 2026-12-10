import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  BriefcaseBusiness,
  Building2,
  CheckCircle2,
  FileText,
  ListChecks,
  Mic,
  RefreshCw,
  Target,
  TrendingDown,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import MetricCard from '../components/dashboard/MetricCard';
import SectionCard from '../components/dashboard/SectionCard';
import ProgressRing from '../components/dashboard/ProgressRing';
import EmptySection from '../components/dashboard/EmptySection';
import RecommendationList from '../components/dashboard/RecommendationList';
import {
  formatDate,
  formatShortDate,
  scoreBadgeTone,
  scoreTone,
} from '../utils/dashboard';

const CHART = {
  primary: '#244B35',
  secondary: '#35664A',
  warning: '#C28A36',
  border: '#E2E7E0',
  muted: '#69736A',
  sage: '#EDF1EB',
};

const tooltipStyle = {
  borderRadius: 10,
  border: `1px solid ${CHART.border}`,
  fontSize: 12,
  boxShadow: '0 4px 16px rgba(32,39,32,0.08)',
};

function DashboardSkeleton() {
  return (
    <div className="min-h-screen bg-warm" role="status" aria-busy="true" aria-label="Loading dashboard">
      <span className="sr-only">Loading dashboard…</span>
      <div className="p-4 sm:p-6 lg:p-8 max-w-[1280px] mx-auto space-y-6 animate-pulse">
        <div className="h-[230px] rounded-panel bg-white border border-borderc" />
        <div className="grid grid-cols-2 xl:grid-cols-5 gap-4">
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="h-[118px] rounded-card bg-white border border-borderc" />
          ))}
        </div>
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="h-[340px] rounded-card bg-white border border-borderc" />
          <div className="h-[340px] rounded-card bg-white border border-borderc" />
        </div>
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="h-[360px] rounded-card bg-white border border-borderc" />
          <div className="h-[360px] rounded-card bg-white border border-borderc" />
        </div>
      </div>
    </div>
  );
}

function ErrorState({ message, onRetry }) {
  return (
    <div className="min-h-screen bg-warm flex items-center justify-center p-6">
      <div role="alert" className="bg-white border border-borderc rounded-panel shadow-card p-6 max-w-md w-full text-center">
        <div className="w-11 h-11 rounded-full bg-[#FBECEB] flex items-center justify-center mx-auto mb-3">
          <AlertCircle size={20} className="text-error" />
        </div>
        <h1 className="font-heading text-[18px] font-semibold text-charcoal mb-1">
          Could not load your dashboard
        </h1>
        <p className="text-sm text-muted mb-4">{message}</p>
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-input bg-primary text-white text-sm font-medium hover:bg-secondary transition-colors"
        >
          <RefreshCw size={14} /> Try again
        </button>
      </div>
    </div>
  );
}

function ScoreBadge({ score }) {
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full border text-[11.5px] font-semibold flex-shrink-0 ${scoreBadgeTone(score)}`}
    >
      {score === null || score === undefined ? '—' : `${score}`}
    </span>
  );
}

function MiniStat({ label, value, hint, tone = 'text-charcoal' }) {
  return (
    <div className="rounded-input border border-borderc bg-warm/60 p-3">
      <p className="text-[10.5px] uppercase tracking-wide text-muted font-semibold">{label}</p>
      <p className={`font-heading text-[18px] font-bold mt-0.5 ${tone}`}>{value}</p>
      {hint ? <p className="text-[10.5px] text-muted mt-0.5 leading-snug">{hint}</p> : null}
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [snapshot, setSnapshot] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError('');
    try {
      const res = await api.get('/dashboard/snapshot');
      setSnapshot(res.data);
    } catch (requestError) {
      setError(requestError.message || 'The dashboard could not be loaded.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load(false);
  }, [load]);

  if (loading) return <DashboardSkeleton />;
  if (error && !snapshot) return <ErrorState message={error} onRetry={() => load(false)} />;
  if (!snapshot) return <ErrorState message="No dashboard data was returned." onRetry={() => load(false)} />;

  const { overview, careerGoal, resume, jobs, skills, interview, recommendations } = snapshot;
  const { counts, overall } = overview;
  const name =
    snapshot.user?.firstName ||
    user?.name?.split(' ')[0] ||
    user?.email?.split('@')[0] ||
    'Student';

  const summaryCards = [
    {
      label: 'Resumes analysed',
      value: counts.resumesAnalyzed,
      hint:
        counts.resumesAnalyzed === 0
          ? 'Upload a PDF or DOCX to start'
          : counts.resumesAnalyzed === 1
            ? 'One analysed resume version'
            : `${counts.resumesAnalyzed} analysed versions`,
      icon: FileText,
      href: '/resume',
    },
    {
      label: 'Saved job matches',
      value: counts.jobMatches,
      hint:
        counts.jobMatches === 0
          ? 'Compare your resume with a job'
          : `${counts.jobMatchesScored} with a usable score`,
      icon: BriefcaseBusiness,
      href: '/ats',
    },
    {
      label: 'Skill gaps identified',
      value: counts.skillGaps,
      hint:
        counts.skillGaps === 0 && !skills.hasData
          ? 'Run a skill gap analysis'
          : `${counts.highPriorityGaps} high priority`,
      icon: BarChart3,
      href: skills.analysisId ? `/skill-gap?analysisId=${skills.analysisId}` : '/skill-gap',
    },
    {
      label: 'Learning tasks completed',
      value: counts.learningTasksCompleted,
      hint: skills.hasData
        ? `${skills.roadmap.completionPercent}% of the current roadmap`
        : 'No learning roadmap yet',
      icon: ListChecks,
      href: skills.analysisId ? `/skill-gap?analysisId=${skills.analysisId}` : '/skill-gap',
    },
    {
      label: 'Mock interviews completed',
      value: counts.mockInterviewsCompleted,
      hint:
        interview.mockInterviewsAttempted === 0
          ? 'Practise one question at a time'
          : `${interview.mockInterviewsAttempted} attempted`,
      icon: Mic,
      href: '/companies',
    },
  ];

  const goalLink = skills.analysisId
    ? `/skill-gap?analysisId=${skills.analysisId}`
    : careerGoal?.title
      ? '/skill-gap'
      : '/profile';

  return (
    <div className="min-h-screen bg-warm">
      <div className="p-4 sm:p-6 lg:p-8 max-w-[1280px] mx-auto space-y-6">
        {error ? (
          <div role="alert" className="flex items-start gap-2 bg-error/10 border border-error/30 rounded-[10px] p-3 text-error text-sm">
            <AlertCircle size={16} className="mt-0.5 flex-shrink-0" />
            <span className="flex-1">{error} Showing the last loaded data.</span>
          </div>
        ) : null}
        {/* Hero: career goal and overall preparation */}
        <section className="bg-white border border-borderc rounded-panel shadow-card p-5 sm:p-6">
          <div className="grid lg:grid-cols-[1.45fr_0.55fr] gap-6 items-start">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span className="text-[10px] uppercase tracking-wide font-semibold text-primary bg-sage px-2 py-1 rounded-full">
                  Career dashboard
                </span>
                <span className="text-[10px] uppercase tracking-wide font-semibold text-muted bg-surface px-2 py-1 rounded-full">
                  Live module data
                </span>
              </div>
              <h1 className="font-heading text-[24px] sm:text-[27px] font-bold text-charcoal leading-tight">
                Welcome back, {name}
              </h1>
              <p className="text-sm text-muted mt-1 max-w-2xl leading-relaxed">
                This dashboard combines your saved resume analyses, job matches, skill gaps,
                learning progress and mock interviews. Nothing here is a demo value.
              </p>

              <div className="mt-4 rounded-card border border-borderc bg-warm p-4 flex flex-col sm:flex-row sm:items-center gap-3">
                <span className="w-10 h-10 rounded-full bg-white border border-borderc flex items-center justify-center flex-shrink-0">
                  <Target size={18} className="text-primary" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] uppercase tracking-wide text-muted font-semibold">
                    Career goal
                  </p>
                  <p className="font-heading text-[17px] font-semibold text-charcoal truncate">
                    {careerGoal?.title || 'No career goal selected yet'}
                  </p>
                  <p className="text-[11.5px] text-muted leading-snug">
                    {careerGoal
                      ? `Derived from your ${careerGoal.source}${
                          careerGoal.companyName ? ` · ${careerGoal.companyName}` : ''
                        }`
                      : 'Run a Skill Gap Analysis or set career interests in your profile to establish a target.'}
                  </p>
                </div>
                <Link
                  to={goalLink}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-input border border-borderc bg-white text-primary text-[12px] font-medium hover:bg-sage transition-colors flex-shrink-0"
                >
                  {careerGoal ? 'View target plan' : 'Set a goal'} <ArrowRight size={13} />
                </Link>
              </div>
            </div>

            <div className="flex flex-col items-center lg:items-end gap-2">
              <ProgressRing
                value={overall.score}
                label="Overall preparation"
                sublabel={
                  overall.availableCount
                    ? `${overall.availableCount} of ${overall.totalIndicators} indicators`
                    : 'No indicators yet'
                }
              />
              <button
                type="button"
                onClick={() => load(true)}
                disabled={refreshing}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-input border border-borderc text-[12px] font-medium text-charcoal hover:bg-surface transition-colors disabled:opacity-60"
              >
                <RefreshCw size={13} className={refreshing ? 'animate-spin' : ''} />
                {refreshing ? 'Refreshing…' : 'Refresh data'}
              </button>
            </div>
          </div>

          <div className="mt-5 grid sm:grid-cols-2 xl:grid-cols-5 gap-2.5">
            {overall.breakdown.map((indicator) => (
              <div key={indicator.key} className="rounded-input border border-borderc bg-white p-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-muted font-medium leading-tight">
                    {indicator.label}
                  </span>
                  <span
                    className={`text-[12px] font-semibold ${
                      indicator.available ? 'text-charcoal' : 'text-muted'
                    }`}
                  >
                    {indicator.available ? `${indicator.score}` : 'No data'}
                  </span>
                </div>
                <div className="h-1.5 bg-sage rounded-full mt-1.5 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      indicator.available ? 'bg-primary' : 'bg-borderc'
                    }`}
                    style={{ width: indicator.available ? `${indicator.score}%` : '0%' }}
                  />
                </div>
                <p className="text-[10px] text-muted mt-1 leading-tight">{indicator.module}</p>
              </div>
            ))}
          </div>

          <details className="mt-3 text-[11.5px] text-muted">
            <summary className="cursor-pointer font-medium text-primary">
              How the overall percentage is calculated
            </summary>
            <p className="mt-1.5 leading-relaxed">{overall.formula}</p>
            <p className="mt-1 leading-relaxed">{overall.note}</p>
          </details>

          {error ? (
            <p className="mt-3 text-[12px] text-error flex items-center gap-1.5">
              <AlertCircle size={13} /> Refresh failed: {error}. Showing the last loaded data.
            </p>
          ) : null}
        </section>

        {/* Summary cards */}
        <div className="grid grid-cols-2 xl:grid-cols-5 gap-3.5">
          {summaryCards.map((card) => (
            <MetricCard key={card.label} {...card} />
          ))}
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          {/* Resume progress */}
          <SectionCard
            title="Resume progress"
            subtitle="Resume quality scores are tracked separately from job match scores."
            action={
              <Link to="/resume" className="text-[11.5px] font-medium text-primary hover:underline">
                Open analyser
              </Link>
            }
          >
            {!resume.hasData ? (
              <EmptySection
                icon={FileText}
                title="No analysed resume yet"
                description="Upload a PDF or DOCX in the Resume Analyzer. Your score history and trend will appear here after the first analysis."
                actionLabel="Analyse a resume"
                actionHref="/resume"
                compact
              />
            ) : (
              <div>
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <p className="text-[10.5px] uppercase tracking-wide text-muted font-semibold">
                      Latest score
                    </p>
                    <div className="flex items-baseline gap-2 mt-0.5">
                      <span className={`font-heading text-[36px] leading-none font-bold ${scoreTone(resume.latest.score)}`}>
                        {resume.latest.score}
                      </span>
                      <span className="text-sm text-muted">/100</span>
                      {resume.improvement !== null ? (
                        <span
                          className={`inline-flex items-center gap-0.5 text-[11.5px] font-semibold ${
                            resume.improvement >= 0 ? 'text-success' : 'text-error'
                          }`}
                        >
                          {resume.improvement >= 0 ? (
                            <TrendingUp size={13} />
                          ) : (
                            <TrendingDown size={13} />
                          )}
                          {resume.improvement > 0 ? '+' : ''}
                          {resume.improvement} vs previous
                        </span>
                      ) : (
                        <span className="text-[11.5px] text-muted">First analysed version</span>
                      )}
                    </div>
                    <p className="text-[11.5px] text-muted mt-1">
                      {formatDate(resume.latest.analyzedAt)} · {resume.latest.fileName}
                    </p>
                  </div>
                  <span className="text-[11px] text-muted">
                    {resume.totalAnalyzed} analysed version{resume.totalAnalyzed === 1 ? '' : 's'}
                  </span>
                </div>

                <div className="h-[150px] mt-3 -ml-2">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={resume.chart} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
                      <CartesianGrid stroke={CHART.border} strokeDasharray="3 3" vertical={false} />
                      <XAxis
                        dataKey="shortName"
                        tick={{ fontSize: 11, fill: CHART.muted }}
                        axisLine={{ stroke: CHART.border }}
                        tickLine={false}
                      />
                      <YAxis
                        domain={[0, 100]}
                        tick={{ fontSize: 11, fill: CHART.muted }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        contentStyle={tooltipStyle}
                        formatter={(value) => [`${value}/100`, 'Resume score']}
                        labelFormatter={(_, payload) =>
                          payload?.[0]?.payload?.fileName || 'Resume analysis'
                        }
                      />
                      <Line
                        type="monotone"
                        dataKey="score"
                        stroke={CHART.primary}
                        strokeWidth={2}
                        dot={{ r: 3.5, fill: CHART.primary }}
                        activeDot={{ r: 5 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>

                <div className="mt-2 divide-y divide-borderc">
                  {[...resume.history].reverse().slice(0, 4).map((entry) => (
                    <div key={entry.id} className="flex items-center gap-3 py-2">
                      <ScoreBadge score={entry.score} />
                      <div className="min-w-0 flex-1">
                        <p className="text-[12.5px] text-charcoal truncate">{entry.fileName}</p>
                        <p className="text-[10.5px] text-muted">{formatDate(entry.analyzedAt)}</p>
                      </div>
                      {entry.topWeakness ? (
                        <span className="text-[10.5px] text-muted hidden sm:block max-w-[180px] truncate">
                          {entry.topWeakness}
                        </span>
                      ) : null}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </SectionCard>

          {/* Job matching */}
          <SectionCard
            title="Job matching overview"
            subtitle="Match scores measure alignment with a specific job description, not resume quality."
            action={
              <Link to="/ats" className="text-[11.5px] font-medium text-primary hover:underline">
                Open matcher
              </Link>
            }
          >
            {!jobs.hasData ? (
              <EmptySection
                icon={BriefcaseBusiness}
                title="No saved job matches yet"
                description="Paste a target job description in the Job Matcher. Your average score, best match and recent comparisons will appear here."
                actionLabel="Match a job description"
                actionHref="/ats"
                compact
              />
            ) : (
              <div>
                <div className="grid grid-cols-3 gap-2.5">
                  <MiniStat label="Saved" value={jobs.totalSaved} hint="comparisons" />
                  <MiniStat
                    label="Average"
                    value={jobs.averageScore === null ? '—' : jobs.averageScore}
                    hint={jobs.scoredCount ? `${jobs.scoredCount} scored` : 'No usable scores'}
                    tone={scoreTone(jobs.averageScore)}
                  />
                  <MiniStat
                    label="Best match"
                    value={jobs.bestMatch ? jobs.bestMatch.score : '—'}
                    hint={jobs.bestMatch?.jobTitle || 'No scored match'}
                    tone={scoreTone(jobs.bestMatch?.score ?? null)}
                  />
                </div>

                {jobs.bestMatch ? (
                  <div className="mt-3 rounded-input border border-borderc bg-sage/50 p-3 flex items-center gap-3">
                    <span className="w-9 h-9 rounded-full bg-white border border-borderc flex items-center justify-center flex-shrink-0">
                      <Trophy size={16} className="text-primary" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] uppercase tracking-wide text-muted font-semibold">
                        Best matching saved job
                      </p>
                      <p className="text-[13px] font-semibold text-charcoal truncate">
                        {jobs.bestMatch.jobTitle}
                        {jobs.bestMatch.companyName ? ` · ${jobs.bestMatch.companyName}` : ''}
                      </p>
                    </div>
                    <ScoreBadge score={jobs.bestMatch.score} />
                    <Link
                      to={`/ats?matchId=${jobs.bestMatch.matchId}`}
                      className="text-[11px] font-medium text-primary hover:underline flex-shrink-0"
                    >
                      Open
                    </Link>
                  </div>
                ) : null}

                <div className="h-[138px] mt-3 -ml-2">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={jobs.chart} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                      <CartesianGrid stroke={CHART.border} strokeDasharray="3 3" vertical={false} />
                      <XAxis
                        dataKey="name"
                        tick={{ fontSize: 10, fill: CHART.muted }}
                        axisLine={{ stroke: CHART.border }}
                        tickLine={false}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fontSize: 10, fill: CHART.muted }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        contentStyle={tooltipStyle}
                        formatter={(value) => [value, 'Saved matches']}
                        labelFormatter={(label) => `Match score ${label}`}
                      />
                      <Bar dataKey="matches" fill={CHART.secondary} radius={[5, 5, 0, 0]} maxBarSize={46} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="mt-1 divide-y divide-borderc">
                  {jobs.recent.slice(0, 3).map((entry) => (
                    <div key={entry.id} className="flex items-center gap-3 py-2">
                      <ScoreBadge score={entry.score} />
                      <div className="min-w-0 flex-1">
                        <p className="text-[12.5px] text-charcoal truncate">
                          {entry.jobTitle}
                          {entry.companyName ? ` · ${entry.companyName}` : ''}
                        </p>
                        <p className="text-[10.5px] text-muted">
                          {formatDate(entry.createdAt)}
                          {entry.score === null ? ' · not enough information to score' : ''}
                        </p>
                      </div>
                      <Link
                        to={`/ats?matchId=${entry.matchId}`}
                        className="text-[11px] text-primary hover:underline flex-shrink-0"
                      >
                        View
                      </Link>
                    </div>
                  ))}
                </div>

                {jobs.unscoredCount ? (
                  <p className="text-[10.5px] text-muted mt-2 leading-snug">
                    {jobs.unscoredCount} saved match{jobs.unscoredCount === 1 ? '' : 'es'} did not
                    contain enough specific requirements to score. {jobs.unscoredCount === 1 ? 'It is' : 'They are'}{' '}
                    excluded from the average and chart.
                  </p>
                ) : null}
              </div>
            )}
          </SectionCard>
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          {/* Skill development */}
          <SectionCard
            title="Skill development"
            subtitle="Gap counts and roadmap progress come from your latest Skill Gap Analysis."
            action={
              <Link
                to={skills.analysisId ? `/skill-gap?analysisId=${skills.analysisId}` : '/skill-gap'}
                className="text-[11.5px] font-medium text-primary hover:underline"
              >
                Open skill gap
              </Link>
            }
          >
            {!skills.hasData ? (
              <EmptySection
                icon={BarChart3}
                title="No skill gap analysis yet"
                description="Run an analysis against a saved job match or target role to identify gaps, get a four-stage roadmap and track completed learning tasks."
                actionLabel="Run skill gap analysis"
                actionHref="/skill-gap"
                compact
              />
            ) : (
              <div>
                <div className="grid grid-cols-3 gap-2.5">
                  <MiniStat label="Total gaps" value={skills.totalGaps} hint={skills.targetRole} />
                  <MiniStat
                    label="High priority"
                    value={skills.highPriorityGapCount}
                    hint="skills to start first"
                    tone={skills.highPriorityGapCount ? 'text-error' : 'text-success'}
                  />
                  <MiniStat
                    label="Roadmap"
                    value={`${skills.roadmap.completionPercent}%`}
                    hint={`${skills.roadmap.completed} of ${skills.roadmap.totalItems} tasks`}
                  />
                </div>

                <div className="mt-3">
                  <div className="flex items-center justify-between text-[11px] text-muted mb-1">
                    <span>Learning roadmap completion</span>
                    <span className="font-medium text-charcoal">
                      {skills.roadmap.completed}/{skills.roadmap.totalItems}
                    </span>
                  </div>
                  <div className="h-2 bg-sage rounded-full overflow-hidden">
                    <div
                      className="h-full bg-primary rounded-full transition-all"
                      style={{ width: `${skills.roadmap.completionPercent}%` }}
                    />
                  </div>
                </div>

                {skills.highPriorityGaps.length ? (
                  <div className="mt-3">
                    <p className="text-[10.5px] uppercase tracking-wide text-muted font-semibold mb-1.5">
                      High-priority gaps
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {skills.highPriorityGaps.slice(0, 6).map((gap) => (
                        <span
                          key={`${gap.id}-${gap.name}`}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-[#FBECEB] border border-[#F0D3D1] text-[11px] text-error font-medium"
                        >
                          {gap.name}
                          <span className="text-[9.5px] opacity-75">{gap.status}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                ) : null}

                {skills.developingSkills.length ? (
                  <div className="mt-2.5">
                    <p className="text-[10.5px] uppercase tracking-wide text-muted font-semibold mb-1.5">
                      Currently developing
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {skills.developingSkills.slice(0, 5).map((gap) => (
                        <span
                          key={`${gap.id}-${gap.name}`}
                          className="px-2 py-1 rounded-full bg-[#FBF3E5] border border-[#EEDFC2] text-[11px] text-warning font-medium"
                        >
                          {gap.name}
                        </span>
                      ))}
                    </div>
                  </div>
                ) : null}

                {skills.roadmap.chart.length ? (
                  <div className="h-[160px] mt-3 -ml-2">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={skills.roadmap.chart}
                        margin={{ top: 8, right: 8, left: -24, bottom: 0 }}
                      >
                        <CartesianGrid stroke={CHART.border} strokeDasharray="3 3" vertical={false} />
                        <XAxis
                          dataKey="name"
                          tick={{ fontSize: 10, fill: CHART.muted }}
                          axisLine={{ stroke: CHART.border }}
                          tickLine={false}
                          interval={0}
                        />
                        <YAxis
                          allowDecimals={false}
                          tick={{ fontSize: 10, fill: CHART.muted }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip contentStyle={tooltipStyle} />
                        <Bar dataKey="completed" name="Completed" stackId="tasks" fill={CHART.primary} radius={[3, 3, 0, 0]} />
                        <Bar dataKey="inProgress" name="In progress" stackId="tasks" fill={CHART.warning} />
                        <Bar dataKey="notStarted" name="Not started" stackId="tasks" fill={CHART.sage} radius={[3, 3, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : null}

                {skills.nextTasks.length ? (
                  <div className="mt-2">
                    <p className="text-[10.5px] uppercase tracking-wide text-muted font-semibold mb-1.5">
                      Next tasks
                    </p>
                    <ul className="space-y-1.5">
                      {skills.nextTasks.slice(0, 3).map((task) => (
                        <li key={task.id} className="flex items-start gap-2 text-[12px]">
                          <span
                            className={`mt-1 w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                              task.status === 'In Progress' ? 'bg-warning' : 'bg-borderc'
                            }`}
                          />
                          <span className="text-charcoal leading-snug">
                            {task.topic}
                            <span className="text-muted"> · {task.stageTitle}</span>
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}

                <p className="text-[10.5px] text-muted mt-2.5 leading-snug">
                  Skill coverage is not shown as a resume or job score. The overall dashboard uses
                  strong required skills divided by assessed required skills.
                </p>
              </div>
            )}
          </SectionCard>

          {/* Interview preparation */}
          <SectionCard
            title="Interview preparation"
            subtitle="Company exploration, topic completion and rule-based mock interview results."
            action={
              <Link to="/companies" className="text-[11.5px] font-medium text-primary hover:underline">
                Open companies
              </Link>
            }
          >
            {!interview.hasData ? (
              <EmptySection
                icon={Mic}
                title="No interview practice yet"
                description="Explore a company, run through its preparation workspace and complete a mock interview. Your history, average score and weak categories will appear here."
                actionLabel="Explore companies"
                actionHref="/companies"
                compact
              />
            ) : (
              <div>
                <div className="grid grid-cols-2 gap-2.5">
                  <MiniStat
                    label="Companies explored"
                    value={interview.companiesExplored}
                    hint={`${interview.preparations} preparation workspace${interview.preparations === 1 ? '' : 's'}`}
                  />
                  <MiniStat
                    label="Topics completed"
                    value={`${interview.preparationTopicsCompleted}/${interview.preparationTopicsTotal}`}
                    hint={`${interview.preparationCompletionPercent}% of preparation topics`}
                  />
                  <MiniStat
                    label="Mock interviews"
                    value={interview.mockInterviewsCompleted}
                    hint={
                      interview.mockInterviewsInProgress
                        ? `${interview.mockInterviewsInProgress} in progress`
                        : `${interview.mockInterviewsAttempted} attempted`
                    }
                  />
                  <MiniStat
                    label="Average score"
                    value={interview.averageScore === null ? '—' : interview.averageScore}
                    hint={
                      interview.averageScore === null
                        ? 'No completed scored interview'
                        : 'completed mock interviews'
                    }
                    tone={scoreTone(interview.averageScore)}
                  />
                </div>

                {interview.chart.length ? (
                  <div className="h-[150px] mt-3 -ml-2">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart
                        data={interview.chart}
                        margin={{ top: 8, right: 8, left: -24, bottom: 0 }}
                      >
                        <CartesianGrid stroke={CHART.border} strokeDasharray="3 3" vertical={false} />
                        <XAxis
                          dataKey="shortName"
                          tick={{ fontSize: 10, fill: CHART.muted }}
                          axisLine={{ stroke: CHART.border }}
                          tickLine={false}
                        />
                        <YAxis
                          domain={[0, 100]}
                          tick={{ fontSize: 10, fill: CHART.muted }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip
                          contentStyle={tooltipStyle}
                          formatter={(value) => [`${value}/100`, 'Mock score']}
                          labelFormatter={(_, payload) => {
                            const item = payload?.[0]?.payload;
                            return item?.companyName
                              ? `${item.companyName} · ${formatShortDate(item.date)}`
                              : 'Mock interview';
                          }}
                        />
                        <Line
                          type="monotone"
                          dataKey="score"
                          stroke={CHART.primary}
                          strokeWidth={2}
                          dot={{ r: 3.5, fill: CHART.primary }}
                          activeDot={{ r: 5 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                ) : null}

                <div className="grid sm:grid-cols-2 gap-2.5 mt-3">
                  <div className="rounded-input border border-borderc p-2.5">
                    <p className="text-[10.5px] uppercase tracking-wide text-muted font-semibold mb-1">
                      Strongest categories
                    </p>
                    {interview.strongCategories.length ? (
                      <div className="flex flex-wrap gap-1.5">
                        {interview.strongCategories.map((category) => (
                          <span
                            key={category.category}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#EAF3ED] border border-[#D3E7DA] text-[10.5px] text-success font-medium"
                          >
                            <CheckCircle2 size={10} /> {category.category} · {category.score}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[11px] text-muted">Complete a mock interview to see this.</p>
                    )}
                  </div>
                  <div className="rounded-input border border-borderc p-2.5">
                    <p className="text-[10.5px] uppercase tracking-wide text-muted font-semibold mb-1">
                      Needs most practice
                    </p>
                    {interview.weakCategories.length ? (
                      <div className="flex flex-wrap gap-1.5">
                        {interview.weakCategories.map((category) => (
                          <span
                            key={category.category}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FBF3E5] border border-[#EEDFC2] text-[10.5px] text-warning font-medium"
                          >
                            {category.category} · {category.score}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[11px] text-muted">Need at least two interview categories.</p>
                    )}
                  </div>
                </div>

                {interview.recent.length ? (
                  <div className="mt-2 divide-y divide-borderc">
                    {interview.recent.slice(0, 3).map((entry) => (
                      <div key={entry.id} className="flex items-center gap-3 py-2">
                        <ScoreBadge score={entry.score} />
                        <div className="min-w-0 flex-1">
                          <p className="text-[12.5px] text-charcoal truncate">
                            {entry.companyName || 'Mock interview'} · {entry.targetRole}
                          </p>
                          <p className="text-[10.5px] text-muted">
                            {entry.interviewType} · {entry.difficulty} · {formatDate(entry.completedAt)}
                          </p>
                        </div>
                        <Link
                          to={
                            entry.companySlug
                              ? `/companies/${entry.companySlug}/interview?interviewId=${entry.interviewId}`
                              : '/companies'
                          }
                          className="text-[11px] text-primary hover:underline flex-shrink-0"
                        >
                          Report
                        </Link>
                      </div>
                    ))}
                  </div>
                ) : null}

                <p className="text-[10.5px] text-muted mt-2.5 leading-snug">
                  Feedback is rule-based and clearly labelled. It estimates answer coverage and
                  structure; it is not an AI judgement of your ability or a hiring decision.
                </p>
              </div>
            )}
          </SectionCard>
        </div>

        {/* Recommendations and formula */}
        <div className="grid lg:grid-cols-3 gap-6">
          <SectionCard
            className="lg:col-span-2"
            title="What to focus on next"
            subtitle="Specific next steps generated from your saved module records, strongest priority first."
          >
            <RecommendationList recommendations={recommendations} />
          </SectionCard>

          <SectionCard title="How this dashboard works">
            <ul className="space-y-3 text-[12px] text-muted leading-relaxed">
              <li className="flex items-start gap-2">
                <CheckCircle2 size={14} className="text-primary flex-shrink-0 mt-0.5" />
                <span>
                  <strong className="text-charcoal">Real records only.</strong> Every number comes
                  from your saved resumes, job matches, skill gaps, learning progress, preparation
                  workspaces or mock interviews.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 size={14} className="text-primary flex-shrink-0 mt-0.5" />
                <span>
                  <strong className="text-charcoal">Missing is not zero.</strong> A module you have
                  not used is shown as unavailable and excluded from the overall percentage.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 size={14} className="text-primary flex-shrink-0 mt-0.5" />
                <span>
                  <strong className="text-charcoal">Scores stay separate.</strong> Resume quality,
                  job-match alignment, skill coverage, roadmap completion and mock-interview scores
                  measure different things.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <Building2 size={14} className="text-primary flex-shrink-0 mt-0.5" />
                <span>
                  <strong className="text-charcoal">History is preserved.</strong> New analyses add
                  to the trend; old resume, match and interview reports are not overwritten.
                </span>
              </li>
            </ul>

            <Link
              to="/progress"
              className="mt-4 inline-flex items-center gap-1.5 text-[12px] font-semibold text-primary hover:underline"
            >
              See detailed progress history <ArrowRight size={13} />
            </Link>
          </SectionCard>
        </div>

        <p className="text-[11px] text-muted text-center pb-2">
          Generated {formatDate(snapshot.generatedAt)} from your CareerX AI records. Scores are
          preparation indicators, not hiring predictions.
        </p>
      </div>
    </div>
  );
}
