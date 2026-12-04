# Resume Analyzer (Phase 2 · Module 2)

The analyzer extracts text on the server, detects resume sections and skills, then produces a deterministic
resume-quality report. It does not send resume content to an external AI provider.

## Privacy and storage

- Files are accepted only as `.pdf` or `.docx`, both by extension and actual file signature.
- The maximum upload size is 5 MB.
- Files are written with generated names (`<userId>-<uuid>.<ext>`) under `backend/storage/resumes` by default.
- The storage directory is not exposed by Express, so there is no public file URL.
- Every query uses both the resume id and the authenticated `user` id.

Set `RESUME_STORAGE_DIR` to use a different private directory in production.

## APIs

| Method | Path | Purpose |
| --- | --- | --- |
| `POST` | `/api/resume/upload` | Upload a PDF/DOCX with multipart field `resume` and extract text |
| `POST` | `/api/resume/analyze/:resumeId` | Build and save the analysis report |
| `GET` | `/api/resume/me` | Latest resume for the signed-in user |
| `GET` | `/api/resume/history` | Upload history (up to 50 records) with scores and engine version |
| `GET` | `/api/resume/:resumeId` | One owned resume with sections, skills and analysis |
| `GET` | `/api/resume/compare/:baseId/:targetId` | Compare two owned saved reports |
| `PATCH` | `/api/resume/:resumeId/checklist/:taskId` | Persist checklist task progress (`{ "done": true }`) |
| `PUT` | `/api/resume/:resumeId/reanalyze` | Re-run the full pipeline on saved text |
| `DELETE` | `/api/resume/:resumeId` | Delete the record and its private file |

All routes require the HTTP-only auth cookie.

Resumes are created only from uploaded PDF/DOCX files. Resume Builder integration has been removed; the
frontend route `/resume/builder` now redirects to `/resume`. Historical records that were created by the old
builder flow remain readable and can still be reanalyzed from their stored text.

## Deterministic scoring

Both `POST /analyze/:resumeId` and `PUT /:resumeId/reanalyze` call the same pipeline in
`backend/services/resumePipeline.js`. The pipeline normalizes the text, fingerprints it with SHA-256, detects
sections and skills in one fixed order, and calls `analyzeResume` once.

Invariants:

- Same normalized text + same engine/config version = same category scores and overall score.
- Reanalysis never adds a bonus, a random value or a time-based adjustment.
- The stored `contentHash` identifies identical content, including across re-uploads.
- `analysis.version` and `analysis.configVersion` identify the algorithm used.
- Legacy reports remain readable; the UI labels their engine version and warns when two reports were produced
  by different scoring versions.

## Scoring weights

Weights are configured in `backend/config/scoring.js` and total 100:

- Resume structure: 30
- Text readability and extraction: 15
- Skills and keywords: 25
- Content quality: 30

The response includes the configured max for every category and the exact `details` used to award points.
The report is labeled as an internal rule-based estimate. It is **not** a real ATS vendor score or an
AI-generated result, and it cannot fully judge visual layout from extracted text.

## Skills

`backend/data/skillDictionary.js` contains the expandable skill dictionary. Detected skills are:

- normalized to a canonical name,
- deduplicated by canonical name,
- grouped for later modules,
- saved with a short evidence snippet and the section where they were found.

The UI distinguishes a skill that is only **mentioned** in a skills list from one **demonstrated** in a
project, internship or work-experience description.

Soft skills are also evidence-based. A phrase such as “collaborated with a team”, “mentored 2 juniors” or
“presented weekly progress” is treated as evidence for Teamwork, Leadership or Communication. The analyzer does
not infer a soft skill from unrelated text and never adds one to the resume.

## Report fields

- `findings` contains structured, evidence-based issues: title, explanation, the actual resume excerpt, why it
  matters, a suggested improvement and a priority. Findings are generated only from the current resume text.
- `missingElements` lists **essential** gaps such as contact details or education.
- `missingElementDetails` separates missing, incomplete and present information, with what was detected and what
  is still missing.
- `optionalElements` lists non-essential additions such as certifications or internships. The UI shows these
  separately so a complete resume is not labelled as broken.
- `recommendationDetails` contains specific actions tied to detected findings and gaps. `recommendations` is the
  plain-text projection of the same list.
- `sectionDetails` contains each section's detection status, extracted evidence, observations and an optional
  suggestion. A missing heading is reported as missing, not as a failed upload.
- `checklist` contains resume-improvement tasks generated from the current findings. Progress is stored on the
  resume document in MongoDB and reconciled by task id after reanalysis.

Every report ends with the rule that new skills or numbers should be added only when the student can genuinely
discuss and demonstrate them.

## Measurable outcomes

`backend/config/scoring.js` exports `MEASUREMENT_PATTERNS`. These recognize verifiable metrics such as
`30%`, `500 records`, `2 years`, `team of 4`, `CGPA 8.5` and currency amounts. The report includes the actual
matched strings in `contentMetrics.measurableExamples`, so the score is not based on an unexplained count.
Patterns can be extended without changing the analyzer.

Missing sections and skills are reported as missing. The analyzer never fills missing data with placeholders.

## Version comparison

`GET /api/resume/compare/:baseId/:targetId` returns the two saved reports' scores, category changes, changed
sections, newly detected skills, changed project/experience excerpts, resolved findings and remaining
weaknesses. It also reports `sameContent` when the content hashes match and `algorithmComparable` when both
reports use the same engine/config version.

## Future AI provider

`backend/services/aiAnalysisService.js` defines the provider boundary. Configuration is read only from backend
environment variables (`AI_PROVIDER`, `AI_API_KEY`). No API key is required for the current rule-based engine,
and no secret is exposed to the frontend.
