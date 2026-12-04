# CareerX AI

## Backend startup

```
cd backend
npm install
npm run dev
```

Backend runs at `http://localhost:5000`.

## Frontend startup

```
cd frontend
npm install
npm run dev
```

Frontend runs at `http://localhost:5173`.

## Environment

- Copy `backend/.env.example` to `backend/.env` and set `MONGO_URI`, `JWT_SECRET`, `CLIENT_ORIGIN`.
- Copy `frontend/.env.example` to `frontend/.env` if needed (defaults to `http://localhost:5000/api`).

## MongoDB

Database name: `careerx_ai`. Collections: users, profiles, resumes, jobdescriptions, jobmatches, skillgapanalyses, learningprogresses.

## Tested endpoints

- POST /api/auth/register
- POST /api/auth/login
- POST /api/auth/logout
- GET /api/auth/me
- GET /api/profile
- PUT /api/profile
- GET /api/dashboard
- GET /api/health
- POST /api/resume/upload
- POST /api/resume/analyze/:resumeId
- GET /api/resume/me
- GET /api/resume/history
- GET /api/resume/:resumeId
- GET /api/resume/compare/:baseId/:targetId
- PATCH /api/resume/:resumeId/checklist/:taskId
- PUT /api/resume/:resumeId/reanalyze
- DELETE /api/resume/:resumeId
- POST /api/jobs/analyze
- POST /api/jobs/save
- GET /api/jobs
- GET /api/jobs/:id
- DELETE /api/jobs/:id
- POST /api/jobs/matches/analyze
- POST /api/jobs/matches/save
- GET /api/jobs/matches/history
- POST /api/jobs/matches/compare
- GET /api/jobs/matches/:id
- GET /api/jobs/matches/:id/skill-gap-context
- DELETE /api/jobs/matches/:id
- POST /api/skill-gap/analyze
- GET /api/skill-gap/roles
- GET /api/skill-gap/history
- GET /api/skill-gap/:analysisId
- DELETE /api/skill-gap/:analysisId
- GET /api/skill-gap/:analysisId/roadmap
- GET /api/skill-gap/:analysisId/progress
- PUT /api/skill-gap/:analysisId/progress

Resume Analyzer details, scoring weights and privacy behavior are documented in
`backend/docs/resume-analyzer.md`. Job Description Matcher scoring, evidence rules,
persistence and API details are documented in `backend/docs/job-matcher.md`.
Skill Gap Analysis classification, roadmap generation, progress tracking and API
details are documented in `backend/docs/skill-gap.md`.