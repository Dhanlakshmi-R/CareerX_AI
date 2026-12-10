# Skill Gap Analysis

The Skill Gap Analysis module is a deterministic, rule-based learning module. It compares the evidence in one uploaded Resume Analyzer resume version with target-role requirements imported from a saved Job Description Matcher report, a saved job description, a role baseline, or manually entered requirements. It then produces a prioritized gap report and a four-stage learning roadmap with saved progress.

It is deliberately separate from the Resume Analyzer score and from the Job Description Matcher score. The match score is **not** reused as the Skill Gap result, and the module does not repeat the Resume Analyzer or Job Matcher report.

## Inputs

| Input | Meaning |
| --- | --- |
| `resumeId` | An existing uploaded resume. Defaults to the saved match's resume or the latest resume. The resume is never re-uploaded. |
| `jobMatchId` | A saved Job Description Matcher report. Requirements are imported and labelled `job-match`. |
| `jobId` | A saved job description, used when no match is selected. Still labelled `job-match` because the requirements come from a saved job. |
| `roleId` | A role baseline from `backend/data/skillGapCatalog.js`. Labelled `role-catalog`. |
| `targetRole` | A free-form target role title. |
| `manualRequirements` | Manually entered `requiredSkills`, `preferredSkills`, `responsibilities`, `experience`, and `education`. Labelled `manual`. |

Requirements imported from a saved job context are shown separately from manual requirements so the source is always clear.

## Skill classification

Each target requirement is compared with resume evidence using the shared resume context builder and evidence finder from the Job Description Matcher (`buildResumeContext`, `findSkillEvidence`). The module adds its own skill catalog, aliases, and role baselines on top.

Every skill receives one status:

- `Strong` — the skill appears in project, internship, or work evidence.
- `Developing` — the skill is mentioned (for example in a skills or summary section) but is not demonstrated in project/work evidence.
- `Missing` — the requirement is not identified in the selected resume.
- `Uncertain` — the resume text is unreadable, the requirement is ambiguous, or there is not enough reliable evidence either way.

Mentioning a technology never proves expertise. The module stores the supporting evidence, section, and a plain-language reason for every status. Missing only means the selected resume does not show the skill; it is not a claim that the student lacks the skill.

A saved job match stores per-skill statuses for the resume it was created with. The Skill Gap module only reuses those statuses when the selected resume has the same content hash; if the student selects a different resume or a newer resume version, every requirement is re-evaluated against the selected resume and the API returns a warning explaining the change.

Requirements are grouped into **Technical**, **Professional**, and **Role-Specific** categories, and separated into essential, preferred, and professional requirements.

## Report sections

The analysis stores and returns:

1. **Current Skill Profile** — skills identified in the resume, with status, evidence, and reason.
2. **Required Skills** — essential, preferred, and professional requirements with status and evidence.
3. **Missing Skills** — requirements not found in the resume, with priority and a development suggestion.
4. **Skills Needing Improvement** — developing and uncertain skills that need stronger evidence.
5. **Recommended Additional Skills** — preferred/role-baseline skills that are useful but are not counted as missing requirements.

## Learning roadmap

The roadmap always has four stages:

| Stage | Focus |
| --- | --- |
| Stage 1 – Fundamentals | Foundational and high-priority gaps. |
| Stage 2 – Core Technical Skills | Applied practice for remaining gaps and developing skills. |
| Stage 3 – Practical Projects | Small portfolio projects that turn learning into honest evidence. |
| Stage 4 – Advanced Preparation | Role-specific advanced topics and interview-ready explanations. |

Every roadmap item includes the topic, why it matters, priority, estimated duration, recommended activity, expected outcome, learning resources, and a completion status. Duration figures are guidance ranges, not promises. Each stage has at least one item so the roadmap is never empty; fallback items are labelled as refresher or practice work rather than invented gaps.

## Resources

Learning resources come from `backend/data/skillGapCatalogResources.js`, which contains only reputable, stable provider pages (for example official documentation). The module never generates URLs, course names, or certifications at runtime. If a skill has no curated resource, the roadmap shows practice guidance instead of a fabricated link.

## AI status

The module is **rule-based**. It reports `engine: 'rule-based'` and `aiGenerated: false`, and its limitation note explicitly says it is not an AI assessment. If no AI provider is configured, the deterministic baseline is used; the module never presents rule-based output as AI-generated.

## Determinism and reuse

The analysis input hash is a SHA-256 hash of the stable resume content, the target requirements, and the algorithm version. With the same resume content, requirements, and algorithm version (`1.0.0`), the same analysis is returned with `reused: true` instead of creating a duplicate. Reuse preserves any previously saved progress.

## Persistence

- `SkillGapAnalysis` stores the analysis as a historical snapshot: user, resume, optional job match/job description, target role and role baseline, requirement source, resume snapshot and hash, requirements hash, input hash, engine/config/algorithm versions, requirement and skill classifications, prioritized gaps, roadmap, metrics, summary, and the limitation note.
- `LearningProgress` stores one record per roadmap task, keyed by `analysis + roadmapItemId`, with status, personal notes, and started/completed timestamps. Progress lives outside the analysis snapshot, so saving progress never overwrites a prior roadmap.
- Deleting an analysis also deletes its progress records.
- Every endpoint is authenticated and ownership-checked.

## API

All endpoints require an authenticated cookie session.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| POST | `/api/skill-gap/analyze` | Create or reuse a deterministic analysis. |
| GET | `/api/skill-gap/roles` | List target role baselines. |
| GET | `/api/skill-gap/history` | List saved analyses with merged completion counts. |
| GET | `/api/skill-gap/:analysisId` | Get one owned analysis with progress merged. |
| DELETE | `/api/skill-gap/:analysisId` | Delete an analysis and its progress. |
| GET | `/api/skill-gap/:analysisId/roadmap` | Get the four-stage roadmap with progress. |
| GET | `/api/skill-gap/:analysisId/progress` | List saved progress records and real counts. |
| PUT | `/api/skill-gap/:analysisId/progress` | Update one roadmap task's status and/or notes. |

### Progress updates

`PUT /api/skill-gap/:analysisId/progress` accepts:

```json
{
  "roadmapItemId": "stage-1-react",
  "status": "In Progress",
  "notes": "Optional personal notes, up to 1500 characters."
}
```

`status` must be one of `Not Started`, `In Progress`, or `Completed`. Unknown roadmap task ids and invalid statuses are rejected. The response includes the updated record, real counts, completion percentage, and the merged roadmap.

## Frontend behavior

The `/skill-gap` page:

- loads the user's uploaded resumes, saved matches, role baselines, and analysis history;
- lets the student pick a resume and a requirement source (saved match, target role, or manual requirements);
- shows the full report, real metric cards, roadmap progress, and category distribution with no fabricated values;
- lets the student update task status and save personal notes;
- supports reopening and deleting saved analyses;
- links back to the Job Matcher match context and to the Resume Analyzer evidence;
- shows meaningful loading, empty, warning, and error states.

## Validation limits

Limits live in `backend/config/skillGap.js` (target role, manual skills, responsibilities, notes, history). Invalid identifiers, missing resumes, and unknown roadmap tasks return clear 400/404 responses.

## Tests

`backend/tests/skillGap.test.js` covers a strong candidate, a beginner candidate, manual requirements, different roles with the same resume, different resumes for the same role, a saved match paired with a different resume (no evidence carry-over), determinism and reuse, unreadable/incomplete resumes, progress persistence across reads, re-analysis and a fresh login session, invalid updates, deletion cleanup, user isolation, and confirms the resume, job matcher, and dashboard routes still work.
