# Company Intelligence & Interview Preparation

This module is deterministic and rule-based. No AI provider is configured in this build. Company overview information is curated from official public websites, while interview rounds, practice questions and answer feedback are clearly labelled as general preparation guidance. They are not confirmed company processes, actual interview questions or a semantic AI assessment.

The module is intentionally separate from the Resume Analyzer score, the Job Description Matcher score and the Skill Gap Analysis score. It can reuse a saved resume, a saved job match or a saved Skill Gap analysis, but it never overwrites those records.

## Data sources and labels

| Information | Source | Label shown in the UI |
| --- | --- | --- |
| Company overview, products, technology areas, official links | Curated from official public company websites and careers pages | `Public overview` |
| Interview rounds and topic expectations | General preparation guidance from the role baseline | `Rule-based preparation` |
| Practice questions | Generated from the role baseline, company context and selected saved data | Question `source` field |
| Answer feedback and final report | Deterministic rule-based checks on the submitted answer | `Not semantic AI evaluation` |
| User-added company | Entered by the signed-in user | `User-provided company` |

No salary figures, exact current hiring policies, confirmed interview rounds, actual interview questions or invented performance scores are stored.

## Seeded directory

`backend/data/companyInterviewCatalog.js` contains 12 public-overview companies and 10 role baselines:

- Companies: Microsoft, Google, Amazon, Infosys, TCS, Accenture, Wipro, Deloitte, IBM, Oracle, Adobe, Capgemini.
- Roles: software engineer, frontend developer, backend developer, full-stack developer, data analyst, data scientist, AI/ML engineer, Java developer, cloud engineer and cybersecurity analyst.

Each role baseline defines topic groups, importance, explanations, key concepts, example questions, practice activities and recommended rounds. Company differentiation comes from publicly listed products and technology areas, which add company-context topics and questions rather than invented hiring policies.

## Models

| Model | Purpose |
| --- | --- |
| `Company` | Public or user-provided company profile. Seeded profiles are public; user-provided profiles are scoped to their owner. |
| `InterviewPreparation` | A saved preparation workspace for one user, company and role. Stores topics, rounds, the question bank, personalisation snapshots and progress. |
| `MockInterview` | One mock interview session with the selected questions, submitted answers, per-answer evaluations and the final performance report. |

Preparation progress is stored in `InterviewPreparation.preparationProgress`. Completing or deleting a preparation does not modify saved mock interview reports. Deleting a preparation detaches its interviews but keeps their reports.

## API endpoints

All endpoints require authentication. Company discovery also returns the signed-in user's own private companies, while seeded public profiles remain shared.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/companies` | List companies with optional `search`, `industry` and `role` filters. |
| `GET` | `/api/companies/search` | Search alias for the company list. |
| `GET` | `/api/companies/industries` | List available industry filters. |
| `GET` | `/api/companies/:companyId` | Company profile, hiring context, interview guidance, sources and role options. Accepts an id or slug. |
| `POST` | `/api/companies` | Add a private user-provided company. |
| `DELETE` | `/api/companies/:companyId` | Delete a company the user added. |
| `POST` | `/api/company-preparation` | Create or reuse a preparation workspace. |
| `GET` | `/api/company-preparation` | List the user's preparation workspaces, optionally filtered by `companyId`. |
| `GET` | `/api/company-preparation/:preparationId` | Read one preparation workspace. |
| `PATCH` | `/api/company-preparation/:preparationId/progress` | Update a topic or round status and notes. |
| `DELETE` | `/api/company-preparation/:preparationId` | Remove a workspace while keeping saved interview reports. |
| `POST` | `/api/mock-interviews` | Start a mock interview from a saved preparation or from a company + role. |
| `GET` | `/api/mock-interviews` | List the user's interview history. |
| `GET` | `/api/mock-interviews/:interviewId` | Reopen an interview. Expected concepts are hidden until each question is answered. |
| `POST` | `/api/mock-interviews/:interviewId/answers` | Submit the current question and receive per-answer feedback. |
| `POST` | `/api/mock-interviews/:interviewId/complete` | Finish the interview and generate the final report. |
| `DELETE` | `/api/mock-interviews/:interviewId` | Remove a saved interview. |

## Preparation workspace

The frontend workspace is split into tabs so the page does not become one congested screen:

1. **Company Overview** — public overview, products, technology areas, hiring context, sources and verification note.
2. **Role Expectations** — role-specific technical focus, HR and behavioural preparation guidance.
3. **Technical Preparation** — topic groups with importance, explanation, key concepts, example questions, practice activity and persistent `Not Started` / `In Progress` / `Completed` status.
4. **Interview Rounds** — general round guidance with skills assessed, relevant topics and preparation tips.
5. **Practice Questions** — filterable question bank with category, difficulty, interview type, hint and expected concepts.
6. **Mock Interview** — company, role, interview type, difficulty and question count selection.
7. **Performance History** — saved mock interviews and preparation workspaces that can be reopened.

## Question generation

`buildPreparation` combines:

- The selected role baseline.
- Up to three public company technology areas, added as company-context topics.
- Requirements from a selected saved job match.
- Missing and developing skills from a selected saved Skill Gap analysis.
- Project snippets from the selected saved resume.
- General HR and behavioural question banks.

Question selection for a mock interview filters by interview type and orders by difficulty. A mixed interview uses round-robin selection across technical, project, behavioural and HR questions so one category does not dominate.

## Answer evaluation

Each answer is evaluated deterministically using the expected concepts stored on the practice question. The report includes:

- Relevance to the question.
- Technical correctness (rule-based estimate, technical and project questions).
- Conceptual understanding.
- Completeness.
- Clarity and structure.
- Practical examples.
- Logical explanation.
- STAR structure (behavioural questions only).

Feedback includes strengths, issues, missing concepts, suggestions, the expected concepts and a stronger-answer outline. The final report aggregates category performance, dimension averages, strong and weak areas, missing concepts, recommended next steps and question-by-question feedback. Every score is labelled as rule-based; it is not semantic AI evaluation and can miss valid alternative wording.

## Persistence and security

- Preparation workspaces and mock interviews are stored per user and queried with the authenticated user id.
- A completed interview cannot accept new answers and repeated completion returns the saved report instead of recalculating it.
- Expected concepts are omitted from the API response for unanswered mock interview questions.
- Saved resumes, job matches and Skill Gap analyses are read only and are never modified by this module.
- Progress updates are validated against the topic and round ids that belong to the preparation workspace.

## Limitations

- Company information reflects public overview data and can become outdated; the official careers page is the source of truth for current openings.
- Interview rounds and questions are general preparation guidance, not a confirmed company process.
- The rule-based evaluator uses concept coverage, length, structure and examples; it cannot fully judge correctness or meaning.
- Custom roles outside the curated role list use a general professional baseline.
- If no resume, job match or Skill Gap analysis is available, the workspace still works from the company and role baseline with fewer personalised questions.
