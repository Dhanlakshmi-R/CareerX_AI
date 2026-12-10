import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Circle,
  Clock3,
  FileText,
  Mic,
  RefreshCw,
  Target,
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
import SectionCard from '../components/dashboard/SectionCard';
import ProgressRing from '../components/dashboard/ProgressRing';
import EmptySection from '../components/dashboard/EmptySection';
import RecommendationList from '../components/dashboard/RecommendationList';
import {
  formatDate,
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

const statusStyles = {
  Completed: 'bg-[#EAF3ED] text-success border-[#D3E7DA]',
  'In Progress': 'bg-[#FBF3E5] text-warning border-[#EEDFC2]',
  'Not Started': 'bg-surface text-muted border-borderc',
};

function ScoreBadge({ score }) {
  return (
    <span
      className={`inline-flex items-center justify-center min-w-[34px] px-2 py-0.5 rounded-full border text-[11.5px] font-semibold flex-shrink-0 ${scoreBadgeTone(score)}`}
    >
      {score === null || score === undefined ? '—' : score}
    </span>
  );
}

function StatusPill({ status }) {
  const Icon = status === 'Completed' ? CheckCircle2 : status === 'In Progress' ? Clock3 : Circle;
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10.5px] font-medium flex-shrink-0 ${
        statusStyles[status] || statusStyles['Not Started']
      }`}
    >
      <Icon size={10} /> {status}
    </span>
  );
}

function LoadingState() {
  return (
    <div className="min-h-screen bg-warm" role="status" aria-busy="true" aria-label="Loading progress history">
      <span className="sr-only">Loading progress history…</span>
      <div className="p-4 sm:p-6 lg:p-8 max-w-[1240px] mx-auto space-y-6 animate-pulse">
        <div className="h-[150px] rounded-panel bg-white border border-borderc" />
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="h-[260px] rounded-card bg-white border border-borderc" />
        ))}
      </div>
    </div>
  );
}

export default function MyProgress() {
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
      setError(requestError.message || 'Progress history could not be loaded.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load(false);
  }, [load]);

  if (loading) return <LoadingState />;

  if (error && !snapshot) {
    return (
      <div className="min-h-screen bg-warm flex items-center justify-center p-6">
        <div role="alert" className="bg-white border border-borderc rounded-panel shadow-card p-6 max-w-md w-full text-center">
          <div className="w-11 h-11 rounded-full bg-[#FBECEB] flex items-center justify-center mx-auto mb-3">
            <AlertCircle size={20} className="text-error" />
          </div>
          <h1 className="font-heading text-[18px] font-semibold text-charcoal mb-1">
            Could not load progress history
          </h1>
          <p className="text-sm text-muted mb-4">{error}</p>
          <button
            type="button"
            onClick={() => load(false)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-input bg-primary text-white text-sm font-medium hover:bg-secondary transition-colors"
          >
            <RefreshCw size={14} /> Try again
          </button>
        </div>
      </div>
    );
  }

  if (!snapshot) return null;

  const { overview, resume, jobs, skills, interview, recommendations } = snapshot;
  const { counts, overall } = overview;

  return (
    <div className="min-h-screen bg-warm">
      <div className="p-4 sm:p-6 lg:p-8 max-w-[1240px] mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
          <div>
            <h1 className="font-heading text-[24px] font-bold text-charcoal mb-1">
              Detailed progress
            </h1>
            <p className="text-sm text-muted max-w-2xl leading-relaxed">
              Full histories for your resume analyses, job matches, learning roadmap and mock
              interviews. Scores are kept separate by module.
            </p>
          </div>
          <button
            type="button"
            onClick={() => load(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-input border border-borderc bg-white text-[12px] font-medium text-charcoal hover:bg-surface transition-colors disabled:opacity-60 self-start"
          >
            <RefreshCw size={13} className={refreshing ? 'animate-spin' : ''} />
            {refreshing ? 'Refreshing…' : 'Refresh'}
          </button>
        </div>

        {error ? (
          <div role="alert" className="flex items-start gap-2 bg-error/10 border border-error/30 rounded-[10px] p-3 text-error text-sm">
            <AlertCircle size={16} className="mt-0.5 flex-shrink-0" />
            <span className="flex-1">{error} Showing the last loaded data.</span>
          </div>
        ) : null}

        <section className="bg-white border border-borderc rounded-panel shadow-card p-5">
          <div className="flex flex-col sm:flex-row sm:items-center gap-5">
            <ProgressRing
              value={overall.score}
              size={126}
              stroke={11}
              label="Overall"
              sublabel={`${overall.availableCount}/${overall.totalIndicators} indicators`}
            />
            <div className="flex-1 min-w-0">
              <p className="text-[10.5px] uppercase tracking-wide text-muted font-semibold">
                Career goal
              </p>
              <p className="font-heading text-[19px] font-semibold text-charcoal">
                {overview.careerGoal?.title || 'No career goal selected yet'}
              </p>
              <p className="text-[12px] text-muted mt-0.5">
                {overview.careerGoal
                  ? `Derived from your ${overview.careerGoal.source}`
                  : 'Run a Skill Gap Analysis or set career interests in your profile.'}
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-3">
                <div className="rounded-input border border-borderc bg-warm/60 p-2.5">
                  <p className="text-[10px] uppercase tracking-wide text-muted font-semibold">Resumes</p>
                  <p className="font-heading text-[17px] font-bold text-charcoal">{counts.resumesAnalyzed}</p>
                  <p className="text-[10px] text-muted">analysed</p>
                </div>
                <div className="rounded-input border border-borderc bg-warm/60 p-2.5">
                  <p className="text-[10px] uppercase tracking-wide text-muted font-semibold">Job matches</p>
                  <p className="font-heading text-[17px] font-bold text-charcoal">{counts.jobMatches}</p>
                  <p className="text-[10px] text-muted">saved</p>
                </div>
                <div className="rounded-input border border-borderc bg-warm/60 p-2.5">
                  <p className="text-[10px] uppercase tracking-wide text-muted font-semibold">Skill gaps</p>
                  <p className="font-heading text-[17px] font-bold text-charcoal">{counts.skillGaps}</p>
                  <p className="text-[10px] text-muted">identified</p>
                </div>
                <div className="rounded-input border border-borderc bg-warm/60 p-2.5">
                  <p className="text-[10px] uppercase tracking-wide text-muted font-semibold">Mock interviews</p>
                  <p className="font-heading text-[17px] font-bold text-charcoal">{counts.mockInterviewsCompleted}</p>
                  <p className="text-[10px] text-muted">completed</p>
                </div>
              </div>
            </div>
          </div>
          <div className="mt-4 grid sm:grid-cols-2 xl:grid-cols-5 gap-2">
            {overall.breakdown.map((indicator) => (
              <div key={indicator.key} className="rounded-input border border-borderc p-2.5">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[10.5px] text-muted">{indicator.label}</span>
                  <span className="text-[11px] font-semibold text-charcoal">
                    {indicator.available ? indicator.score : 'No data'}
                  </span>
                </div>
                <div className="h-1.5 bg-sage rounded-full mt-1.5 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${indicator.available ? 'bg-primary' : 'bg-borderc'}`}
                    style={{ width: indicator.available ? `${indicator.score}%` : '0%' }}
                  />
                </div>
              </div>
            ))}
          </div>
          <p className="text-[10.5px] text-muted mt-2.5 leading-snug">{overall.formula}</p>
        </section>

        {error ? (
          <p className="text-[12px] text-error flex items-center gap-1.5">
            <AlertCircle size={13} /> Refresh failed: {error}. Showing the last loaded data.
          </p>
        ) : null}

        {/* Resume history */}
        <SectionCard
          title="Resume analysis history"
          subtitle="Resume quality scores only. Job-match scores are shown in the next section."
          action={
            <Link to="/resume" className="text-[11.5px] font-medium text-primary hover:underline">
              Open analyser
            </Link>
          }
        >
          {!resume.hasData ? (
            <EmptySection
              icon={FileText}
              title="No analysed resume history"
              description="Analyse your first resume to start tracking score changes over time."
              actionLabel="Analyse a resume"
              actionHref="/resume"
              compact
            />
          ) : (
            <div className="space-y-4">
              <div className="h-[180px] -ml-2">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={resume.chart} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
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
                      formatter={(value) => [`${value}/100`, 'Resume score']}
                      labelFormatter={(_, payload) => payload?.[0]?.payload?.fileName || 'Resume'}
                    />
                    <Line
                      type="monotone"
                      dataKey="score"
                      stroke={CHART.primary}
                      strokeWidth={2}
                      dot={{ r: 3.5, fill: CHART.primary }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <div className="overflow-x-auto">
                <table aria-label="Resume analysis history" className="w-full text-left text-[12px]">
                  <thead>
                    <tr className="text-[10.5px] uppercase tracking-wide text-muted border-b border-borderc">
                      <th scope="col" className="py-2 pr-3 font-semibold">Resume</th>
                      <th scope="col" className="py-2 pr-3 font-semibold">Analysed</th>
                      <th scope="col" className="py-2 pr-3 font-semibold">Score</th>
                      <th scope="col" className="py-2 font-semibold">Main weakness</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-borderc">
                    {[...resume.history].reverse().map((entry) => (
                      <tr key={entry.id}>
                        <td className="py-2 pr-3 text-charcoal max-w-[180px] truncate">{entry.fileName}</td>
                        <td className="py-2 pr-3 text-muted whitespace-nowrap">{formatDate(entry.analyzedAt)}</td>
                        <td className="py-2 pr-3"><ScoreBadge score={entry.score} /></td>
                        <td className="py-2 text-muted max-w-[260px] truncate">{entry.topWeakness || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </SectionCard>

        {/* Job match history */}
        <SectionCard
          title="Job match history"
          subtitle="Each row is a saved comparison with a specific job description."
          action={
            <Link to="/ats" className="text-[11.5px] font-medium text-primary hover:underline">
              Open matcher
            </Link>
          }
        >
          {!jobs.hasData ? (
            <EmptySection
              icon={Target}
              title="No saved job matches"
              description="Match your resume against a job description to start building this history."
              actionLabel="Match a job"
              actionHref="/ats"
              compact
            />
          ) : (
            <div className="space-y-4">
              <div className="grid sm:grid-cols-3 gap-2.5">
                <div className="rounded-input border border-borderc bg-warm/60 p-3">
                  <p className="text-[10px] uppercase tracking-wide text-muted font-semibold">Total saved</p>
                  <p className="font-heading text-[18px] font-bold text-charcoal">{jobs.totalSaved}</p>
                </div>
                <div className="rounded-input border border-borderc bg-warm/60 p-3">
                  <p className="text-[10px] uppercase tracking-wide text-muted font-semibold">Average score</p>
                  <p className={`font-heading text-[18px] font-bold ${scoreTone(jobs.averageScore)}`}>
                    {jobs.averageScore === null ? '—' : jobs.averageScore}
                  </p>
                </div>
                <div className="rounded-input border border-borderc bg-warm/60 p-3">
                  <p className="text-[10px] uppercase tracking-wide text-muted font-semibold">Best match</p>
                  <p className="font-heading text-[15px] font-bold text-charcoal truncate">
                    {jobs.bestMatch ? jobs.bestMatch.jobTitle : '—'}
                  </p>
                  <p className="text-[10px] text-muted">{jobs.bestMatch?.companyName || ''}</p>
                </div>
              </div>
              <div className="h-[150px] -ml-2">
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
                    <Bar dataKey="matches" fill={CHART.secondary} radius={[5, 5, 0, 0]} maxBarSize={44} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="overflow-x-auto">
                <table aria-label="Saved job match history" className="w-full text-left text-[12px]">
                  <thead>
                    <tr className="text-[10.5px] uppercase tracking-wide text-muted border-b border-borderc">
                      <th scope="col" className="py-2 pr-3 font-semibold">Job</th>
                      <th scope="col" className="py-2 pr-3 font-semibold">Saved</th>
                      <th scope="col" className="py-2 pr-3 font-semibold">Score</th>
                      <th scope="col" className="py-2 font-semibold">Top missing requirement</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-borderc">
                    {[...jobs.history].reverse().map((entry) => (
                      <tr key={entry.id}>
                        <td className="py-2 pr-3 text-charcoal max-w-[200px] truncate">
                          {entry.jobTitle}
                          {entry.companyName ? <span className="text-muted"> · {entry.companyName}</span> : null}
                        </td>
                        <td className="py-2 pr-3 text-muted whitespace-nowrap">{formatDate(entry.createdAt)}</td>
                        <td className="py-2 pr-3"><ScoreBadge score={entry.score} /></td>
                        <td className="py-2 text-muted max-w-[220px] truncate">
                          {entry.score === null
                            ? 'Not enough information to score'
                            : entry.missingRequirements[0] || 'No missing requirements listed'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </SectionCard>

        {/* Learning roadmap */}
        <SectionCard
          title="Learning roadmap progress"
          subtitle="Progress is stored separately from the saved analysis, so completed tasks are never overwritten."
          action={
            <Link
              to={skills.analysisId ? `/skill-gap?analysisId=${skills.analysisId}` : '/skill-gap'}
              className="text-[11.5px] font-medium text-primary hover:underline"
            >
              Open roadmap
            </Link>
          }
        >
          {!skills.hasData ? (
            <EmptySection
              icon={BarChart3}
              title="No learning roadmap yet"
              description="Run a Skill Gap Analysis to generate a four-stage roadmap with trackable tasks."
              actionLabel="Run skill gap analysis"
              actionHref="/skill-gap"
              compact
            />
          ) : (
            <div className="space-y-4">
              <div className="grid sm:grid-cols-4 gap-2.5">
                <div className="rounded-input border border-borderc bg-warm/60 p-3">
                  <p className="text-[10px] uppercase tracking-wide text-muted font-semibold">Completed</p>
                  <p className="font-heading text-[18px] font-bold text-success">{skills.roadmap.completed}</p>
                </div>
                <div className="rounded-input border border-borderc bg-warm/60 p-3">
                  <p className="text-[10px] uppercase tracking-wide text-muted font-semibold">In progress</p>
                  <p className="font-heading text-[18px] font-bold text-warning">{skills.roadmap.inProgress}</p>
                </div>
                <div className="rounded-input border border-borderc bg-warm/60 p-3">
                  <p className="text-[10px] uppercase tracking-wide text-muted font-semibold">Not started</p>
                  <p className="font-heading text-[18px] font-bold text-charcoal">{skills.roadmap.notStarted}</p>
                </div>
                <div className="rounded-input border border-borderc bg-warm/60 p-3">
                  <p className="text-[10px] uppercase tracking-wide text-muted font-semibold">Completion</p>
                  <p className="font-heading text-[18px] font-bold text-primary">{skills.roadmap.completionPercent}%</p>
                </div>
              </div>

              {skills.roadmap.stages.map((stage) => {
                const stageTasks = skills.tasks.filter((task) => task.stageId === stage.id);
                return (
                  <div key={stage.id} className="rounded-input border border-borderc p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                      <div>
                        <p className="text-[12.5px] font-semibold text-charcoal">{stage.title}</p>
                        <p className="text-[10.5px] text-muted">{stage.description}</p>
                      </div>
                      <span className="text-[11px] text-muted">
                        {stage.completed}/{stage.total} · {stage.completionPercent}%
                      </span>
                    </div>
                    <div className="h-1.5 bg-sage rounded-full overflow-hidden mb-2">
                      <div
                        className="h-full bg-primary rounded-full"
                        style={{ width: `${stage.completionPercent}%` }}
                      />
                    </div>
                    <ul className="space-y-1.5">
                      {stageTasks.map((task) => (
                        <li key={task.id} className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-[11.5px] text-charcoal leading-snug">{task.topic}</p>
                            <p className="text-[10px] text-muted">
                              {task.skill || 'General'} · {task.priority} priority
                            </p>
                          </div>
                          <StatusPill status={task.status} />
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}

              {skills.categoryDistribution.length ? (
                <div>
                  <p className="text-[10.5px] uppercase tracking-wide text-muted font-semibold mb-1.5">
                    Gap distribution by category
                  </p>
                  <div className="space-y-1.5">
                    {skills.categoryDistribution.map((item) => (
                      <div key={item.category} className="flex items-center gap-2 text-[11.5px]">
                        <span className="w-24 text-muted truncate">{item.category}</span>
                        <div className="flex-1 h-2 bg-sage rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#C28A36]"
                            style={{
                              width: `${
                                item.gapCount && skills.totalGaps
                                  ? Math.round((item.gapCount / skills.totalGaps) * 100)
                                  : 0
                              }%`,
                            }}
                          />
                        </div>
                        <span className="w-16 text-right text-charcoal font-medium">
                          {item.gapCount} gap{item.gapCount === 1 ? '' : 's'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          )}
        </SectionCard>

        {/* Mock interview history */}
        <SectionCard
          title="Mock interview history"
          subtitle="Only completed interviews with a saved report are included in the average."
          action={
            <Link to="/companies" className="text-[11.5px] font-medium text-primary hover:underline">
              Practise an interview
            </Link>
          }
        >
          {!interview.hasData ? (
            <EmptySection
              icon={Mic}
              title="No mock interview history"
              description="Choose a company and role, answer one question at a time and receive a saved rule-based report."
              actionLabel="Explore companies"
              actionHref="/companies"
              compact
            />
          ) : (
            <div className="space-y-4">
              <div className="grid sm:grid-cols-4 gap-2.5">
                <div className="rounded-input border border-borderc bg-warm/60 p-3">
                  <p className="text-[10px] uppercase tracking-wide text-muted font-semibold">Companies</p>
                  <p className="font-heading text-[18px] font-bold text-charcoal">{interview.companiesExplored}</p>
                </div>
                <div className="rounded-input border border-borderc bg-warm/60 p-3">
                  <p className="text-[10px] uppercase tracking-wide text-muted font-semibold">Topics completed</p>
                  <p className="font-heading text-[18px] font-bold text-charcoal">
                    {interview.preparationTopicsCompleted}/{interview.preparationTopicsTotal}
                  </p>
                </div>
                <div className="rounded-input border border-borderc bg-warm/60 p-3">
                  <p className="text-[10px] uppercase tracking-wide text-muted font-semibold">Completed</p>
                  <p className="font-heading text-[18px] font-bold text-charcoal">{interview.mockInterviewsCompleted}</p>
                </div>
                <div className="rounded-input border border-borderc bg-warm/60 p-3">
                  <p className="text-[10px] uppercase tracking-wide text-muted font-semibold">Average score</p>
                  <p className={`font-heading text-[18px] font-bold ${scoreTone(interview.averageScore)}`}>
                    {interview.averageScore === null ? '—' : interview.averageScore}
                  </p>
                </div>
              </div>

              {interview.chart.length ? (
                <div className="h-[170px] -ml-2">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={interview.chart}
                      margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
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
                            ? `${item.companyName} · ${formatDate(item.date)}`
                            : 'Mock interview';
                        }}
                      />
                      <Line
                        type="monotone"
                        dataKey="score"
                        stroke={CHART.primary}
                        strokeWidth={2}
                        dot={{ r: 3.5, fill: CHART.primary }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ) : null}

              <div className="overflow-x-auto">
                <table aria-label="Mock interview history" className="w-full text-left text-[12px]">
                  <thead>
                    <tr className="text-[10.5px] uppercase tracking-wide text-muted border-b border-borderc">
                      <th scope="col" className="py-2 pr-3 font-semibold">Interview</th>
                      <th scope="col" className="py-2 pr-3 font-semibold">Completed</th>
                      <th scope="col" className="py-2 pr-3 font-semibold">Score</th>
                      <th scope="col" className="py-2 pr-3 font-semibold">Focus next</th>
                      <th scope="col" className="py-2 font-semibold">Report</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-borderc">
                    {interview.history.map((entry) => (
                      <tr key={entry.id}>
                        <td className="py-2 pr-3 text-charcoal max-w-[200px] truncate">
                          {entry.companyName || 'Mock interview'}
                          <span className="text-muted"> · {entry.targetRole}</span>
                          <span className="block text-[10px] text-muted">
                            {entry.interviewType} · {entry.difficulty}
                          </span>
                        </td>
                        <td className="py-2 pr-3 text-muted whitespace-nowrap">{formatDate(entry.completedAt)}</td>
                        <td className="py-2 pr-3"><ScoreBadge score={entry.score} /></td>
                        <td className="py-2 pr-3 text-muted max-w-[160px] truncate">
                          {entry.weakAreas?.[0] || '—'}
                        </td>
                        <td className="py-2">
                          <Link
                            to={
                              entry.companySlug
                                ? `/companies/${entry.companySlug}/interview?interviewId=${entry.interviewId}`
                                : '/companies'
                            }
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"
                          >
                            Open <ArrowRight size={11} />
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {interview.strongCategories.length || interview.weakCategories.length ? (
                <div className="grid sm:grid-cols-2 gap-2.5">
                  <div className="rounded-input border border-borderc p-3">
                    <p className="text-[10.5px] uppercase tracking-wide text-muted font-semibold mb-1.5">
                      Strongest categories
                    </p>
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
                  </div>
                  <div className="rounded-input border border-borderc p-3">
                    <p className="text-[10.5px] uppercase tracking-wide text-muted font-semibold mb-1.5">
                      Needs most practice
                    </p>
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
                  </div>
                </div>
              ) : null}
            </div>
          )}
        </SectionCard>

        <SectionCard
          title="Recommended next steps"
          subtitle="The same data-driven recommendations shown on your dashboard."
        >
          <RecommendationList recommendations={recommendations} />
        </SectionCard>

        <p className="text-[11px] text-muted text-center pb-2">
          Generated {formatDate(snapshot.generatedAt)} from your CareerX AI records. Resume quality,
          job-match and interview scores are not interchangeable.
        </p>
      </div>
    </div>
  );
}
