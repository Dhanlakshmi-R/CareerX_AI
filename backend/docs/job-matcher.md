# Job Description Matcher

The Job Description Matcher is a deterministic, rule-based module. It compares one uploaded Resume Analyzer resume version with a job description supplied by the student. It is separate from the Resume Analyzer score and from the company Skill Gap demo data.

## What it does

1. Parses a pasted job description or structured job fields into inspectable requirements.
2. Classifies requirements as required, preferred, uncertain, or role-context responsibilities.
3. Compares each requirement against evidence in the selected resume.
4. Reports matched, partially matched, missing, and uncertain results with resume evidence.
5. Persists the job description and match report for history, reopen, comparison, and Skill Gap context.

The engine does **not** claim to reproduce a real employer ATS, does not use an AI model, and does not invent employer requirements, skills, certifications, degrees, or experience.

## Scoring

The configuration lives in `backend/config/jobMatching.js`.

| Category | Weight |
| --- | ---: |
| Required skills | 40 |
| Preferred skills | 15 |
| Experience alignment | 20 |
| Education alignment | 10 |
| Responsibility / project evidence | 15 |

Each requirement can be:

- `Matched` — found in projects, experience, or internships.
- `Partially Matched` — mentioned in the resume but not demonstrated in project/work context.
- `Missing` — not identified in the uploaded resume.
- `Uncertain` — the job wording or resume text is too ambiguous to verify reliably.
- `Not specified by employer` — the JD did not specify that category.

Requirement results are weighted to produce category scores and the overall score. Categories not specified by the employer are not penalized. The same resume content, same job description, same engine version (`1.0.0`) and same configuration version (`1.0.0`) always produce the same result.

## Persistence and security

- `JobDescription` records are scoped to `user` and store the normalized content, SHA-256 content hash, extracted requirements, raw section evidence, and extraction versions.
- `JobMatch` records are scoped to `user`, reference the exact resume and job description, and store the score, category breakdowns, requirement results, evidence, recommendations, resume/JD hashes, engine/config versions, and timestamps.
- Every read, compare, and delete endpoint enforces authenticated ownership.
- Deleting a match report does not delete the resume or job description. Deleting a job description also removes its match reports for that user.

## API

All endpoints require an authenticated cookie session.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| POST | `/api/jobs/analyze` | Extract requirements from pasted/structured JD |
| POST | `/api/jobs/save` | Save a job description |
| GET | `/api/jobs` | List saved job descriptions |
| GET | `/api/jobs/:id` | Reopen a saved job description |
| DELETE | `/api/jobs/:id` | Delete a job description and its matched reports |
| POST | `/api/jobs/matches/analyze` | Compute a match without saving |
| POST | `/api/jobs/matches/save` | Save a match report |
| GET | `/api/jobs/matches/history` | List saved match reports |
| POST | `/api/jobs/matches/compare` | Compare 2–4 saved reports |
| GET | `/api/jobs/matches/:id` | Reopen a saved match report |
| DELETE | `/api/jobs/matches/:id` | Delete a saved match report |
| GET | `/api/jobs/matches/:id/skill-gap-context` | Read-only context for `/skill-gap` |

## Validation limits

- Description required or structured details must provide substance.
- Combined job input must be at least 80 characters.
- Pasted description is capped at 20,000 characters by the API controller; the parser also enforces a 30,000-character safety limit.
- Structured arrays are deduplicated and capped.

## Frontend behavior

The `/ats` page:

- loads the authenticated user's resume history and saved jobs;
- supports pasted and structured job fields;
- shows extracted requirements before matching;
- shows overall and category scores, requirement evidence, missing/weak requirements, and job-specific recommendations;
- supports saving, reopening, comparing, and deleting reports;
- passes only `matchId`/`jobId` in the URL to `/skill-gap`.

The Skill Gap page fetches the saved context through the backend. It does not modify the match report or create a learning roadmap.

## Tests

`backend/tests/jobMatcher.test.js` covers validation, extraction, preferred-marker handling, ownership, deterministic scoring, resume-specific results, hashes/versions, history, comparison, deletion, and Skill Gap context.
