# Career Dashboard & Progress Tracking

Module 6 aggregates the records already produced by Modules 1–5 into one
personalised dashboard. Nothing is copied into a separate dashboard store and
nothing is demo data: every value is derived on request from records owned by
the signed-in user.

The module does not replace or modify the Resume Analyzer, Job Description
Matcher, Skill Gap Analysis, Company Intelligence or Interview Preparation
screens. It reads their saved results and links back to them.

## Data sources

| Dashboard section | Source records | Notes |
| --- | --- | --- |
| Career goal | Latest skill-gap analysis `targetRole`, else latest interview preparation `targetRole`, else latest mock interview `targetRole`, else latest job match `jobTitle`, else the first profile career interest | The response and the UI always show which source produced the goal. No goal is invented when none of these exist. |
| Resume progress | `Resume.analysis.overallScore` and analysis metadata | Only analyses with a numeric score are counted. Resume quality is reported separately from job matching. |
| Job matching | `JobMatch.overallScore`, `missingRequirements`, `recommendations` | Matches without enough information to score are saved and listed but excluded from the average and distribution. |
| Skill development | `SkillGapAnalysis` metrics, gaps and `learningRoadmap`, merged with `LearningProgress` records | Reuses `mergeProgress` from `skillGapService.js`. The stored analysis is never mutated. |
| Interview preparation | `InterviewPreparation.counts` and `MockInterview.performanceReport` | Only completed mock interviews with a saved report contribute to the average score. |
| Recommendations | All of the above | Generated deterministically from the user's actual records, highest priority first, at most one action per module. |

## API endpoints

All endpoints require authentication and are scoped to `req.user._id`. There is
no query parameter that can select another user's data.

| Method | Path | Returns |
| --- | --- | --- |
| `GET` | `/api/dashboard` | Legacy payload (`user`, `profile`, `hasResume`). Preserved unchanged for existing clients. |
| `GET` | `/api/dashboard/snapshot` | The full dashboard payload in one request. |
| `GET` | `/api/dashboard/overview` | `overview` (career goal, counts, overall preparation), plus `careerGoal`. |
| `GET` | `/api/dashboard/resume-progress` | Resume score history, latest/previous score, improvement and chart data. |
| `GET` | `/api/dashboard/job-progress` | Saved match history, scored/unscored counts, average, best match and score distribution. |
| `GET` | `/api/dashboard/skill-progress` | Latest gap analysis, high-priority gaps, skill coverage, roadmap stages/tasks and next tasks. |
| `GET` | `/api/dashboard/interview-progress` | Companies explored, preparation topic completion, mock interview history, average score and category strengths/weaknesses. |
| `GET` | `/api/dashboard/recommendations` | Career goal plus prioritised, data-driven next steps. |

Each response includes `success: true` and `generatedAt` so the UI can show how
fresh the data is and offer a refresh.

## Overall preparation percentage

The overall percentage is the **unweighted average of the indicators that
currently have data**:

1. Latest resume analysis `overallScore`.
2. Average score across saved job matches that have a usable score.
3. Skill coverage: `strongCount / (strongCount + developingCount + missingCount)` from the latest skill-gap analysis.
4. Current learning-roadmap completion: completed tasks divided by total tasks in the latest roadmap.
5. Average `overallScore` of completed mock interviews.

Indicators without data are **excluded** from the average, not treated as zero.
A brand-new user therefore sees an unavailable overall score (`null` / `—`)
rather than `0%`. The breakdown in the API and UI shows each indicator's value
and whether it is available.

The response also exposes the formula and a note stating that the percentage is a
preparation summary of saved module results, not a prediction of hiring
outcomes. Resume quality, job-match alignment, skill coverage, roadmap
completion and mock-interview scores measure different things and are displayed
separately.

## Empty states and unavailable data

- `hasData` is `false` for a section the user has not used.
- Counts (e.g. `resumesAnalyzed`, `mockInterviewsCompleted`) are real zeroes.
- A score that cannot be computed is `null`, never `0`.
- Job matches with `insufficientInformation` are counted in `totalSaved` and
  `unscoredCount` but excluded from `averageScore`, `bestMatch` and the
  distribution chart.
- Mock interviews that are still in progress are counted separately and do not
  contribute to the average until completed.

## Limitations

- History queries are bounded (recent resumes, matches, analyses, preparations
  and interviews) so the dashboard stays fast. Counts describe the records used
  by the dashboard, not an unlimited archive.
- Skill coverage depends on the counts from the latest analysis. If an older
  analysis is still the latest, its metrics are shown as-is.
- Career goal is derived, not stored. Changing module data changes the goal and
  the source label shown.
- Recommendations are rule-based heuristics over saved records. They are
  preparation guidance, not personalised career advice or hiring predictions.
- Community-reported company information from Module 5 is not included because
  no reliable moderated source exists in this build.

## Tests

`backend/tests/careerDashboard.test.js` covers:

- a new user with no activity (honest empty states, no fake score, legacy
  endpoint still working, unauthenticated access rejected);
- resume history, latest/previous comparison and improvement;
- multiple scored and unscored job matches, average and distribution;
- skill-gap metrics merged with learning progress without mutating the saved
  analysis;
- preparation topics and multiple completed/in-progress mock interviews;
- overall percentage using only available indicators;
- recommendations generated from real records;
- updates after new activity, persistence after logout/login, and strict user
  isolation;
- the existing five modules' endpoints continuing to respond.

Run with `npm test` in `backend`.
