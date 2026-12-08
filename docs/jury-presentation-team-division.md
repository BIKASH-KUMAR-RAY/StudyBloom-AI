# StudyBloom: Jury Presentation and Team Division

## 1. Project overview

StudyBloom is a full-stack study-planning and progress-tracking application for students. It helps learners organize their academic profile, subjects, syllabus topics, and exam dates, then turn that information into a practical study routine.

The project addresses a common student challenge: study plans, learning progress, and exam preparation are often managed in separate places. StudyBloom brings these activities together so students can plan, study, practice, and review their progress in one application. Its goals support UN Sustainable Development Goal 4: Quality Education.

### Main features

- **Academic profile:** Save institution, course or branch, semester, study availability, timezone, and goals.
- **Subjects and syllabus:** Organize subjects into units and topics, set difficulty and estimated study time, track completion, and archive subjects.
- **Exams and study plans:** Record exam dates and generate a one-week plan using the student's profile, availability, subjects, and deadlines. A deterministic planner can provide a plan when Gemini is unavailable.
- **Focus timer and study logs:** Track focused sessions and save completed study time for later analysis.
- **StudyBloom AI:** Ask for explanations, revision help, and study strategies. Conversation history is saved.
- **Topic quizzes:** Generate multiple-choice quizzes for syllabus topics. The server keeps correct answers private until submission, scores attempts, and records explanations and results.
- **Reports and analytics:** Review weekly study activity, quiz performance, weak topics, subject progress, and current and longest study streaks.

## 2. How the system works

```text
Student
  -> React + TypeScript frontend
  -> Axios requests with Clerk session authentication
  -> Express + TypeScript REST API (/api/v1)
       -> MongoDB Atlas through Mongoose
       -> Gemini API for AI features
       -> Deterministic planner fallback for study plans
       -> Analytics and weekly-report calculations
```

The API verifies the signed-in student's identity and uses that user ID when reading or writing personal records. Request data is validated with Zod. MongoDB stores application data; the active focus-timer state is kept in the browser.

### Example data flow

1. A student signs in through Clerk and saves a profile, subjects, syllabus, and exam dates.
2. The frontend requests a study plan. The API tries Gemini and uses the deterministic planner if AI planning fails.
3. Completing a planned study session creates a study log in MongoDB.
4. The student generates and submits a topic quiz. The API scores it and stores the attempt.
5. Analytics and weekly reports use study logs, plans, syllabus progress, exams, and quiz attempts.

## 3. Database overview

MongoDB Atlas is the hosted database. Mongoose defines and validates the stored document shapes.

| Model / collection | What it stores |
| --- | --- |
| `UserProfile` | Clerk user ID, academic details, timezone, availability, and study goals. |
| `Subject` | A student's subject, difficulty, priority, and embedded units and topics. |
| `Examination` | Exam title, date, linked subjects, syllabus topics, and notes. |
| `StudyPlan` | A plan's date range and embedded scheduled sessions, including status and subject references. |
| `StudyLog` | Actual study start/end times, duration, subject, and optional plan-session reference. |
| `Quiz` | Generated questions and answer keys, linked to a subject, unit, and topic. |
| `QuizAttempt` | Submitted answers, score, accuracy, and topic snapshots for history and weak-topic analysis. |
| `WeeklyReport` | A calculated weekly snapshot of study activity, syllabus progress, quiz performance, and priorities. |
| `AIConversation` | The signed-in student's saved AI messages. |

Most user-owned records include a `userId`; profiles use the unique `clerkUserId`. The API applies ownership filters so one student's records are not returned to another student.

## 4. Technology stack

| Area | Technologies |
| --- | --- |
| Frontend | React, TypeScript, Vite, React Router, Axios |
| Authentication | Clerk |
| Backend | Node.js, Express, TypeScript |
| Database | MongoDB Atlas, Mongoose |
| Validation and protection | Zod, Helmet, CORS, express-rate-limit |
| AI | Google Gemini API |
| Visualizations and content | Recharts, React Markdown, Motion |

## 5. Responsibilities for four students

### Student 1 — Database and data design

**Main responsibility:** Explain how StudyBloom stores and organizes information in MongoDB Atlas.

**Topics to present:**

- Why a document database fits profiles, subjects, nested syllabus topics, and plans with embedded sessions.
- The main Mongoose models in the database overview table.
- How records are associated with the authenticated student's ID.
- References between plans, subjects, study logs, quizzes, and attempts.
- How the quiz answer key is stored privately and is not sent to the frontend before submission.

**Suggested demo:** Show the Atlas collections or explain a sample data flow. Do not display database passwords, API keys, or other credentials.

### Student 2 — Backend and API

**Main responsibility:** Explain how the API connects the frontend, database, authentication, and AI services.

**Topics to present:**

- Express REST API routes under `/api/v1`.
- Clerk session verification and user-scoped database queries.
- Zod request validation and standard API responses.
- Main endpoints such as `/subjects`, `/plans/generate`, `/quizzes/generate`, `/reports/weekly`, and `/analytics/summary`.
- Gemini-powered plans, chat, and quizzes; deterministic fallback planning when plan generation fails.
- Server-side quiz scoring, study-log creation, analytics, and report calculations.

**Suggested demo:** Follow one request from the frontend to an API endpoint and show how the response is saved or calculated.

### Student 3 — Frontend: account and academic setup

**Main responsibility:** Present the main student-facing application structure and academic data entry.

**Topics to present:**

- Landing page, sign-in, protected routes, and shared navigation.
- Academic profile and onboarding.
- Subject, unit, and topic management.
- Exam entry and how academic information appears on the dashboard.
- How the frontend calls the API and presents loading, empty, and error states.

**Suggested demo:** Show a student's profile, a subject with a unit/topic, and an upcoming exam.

### Student 4 — Frontend: learning tools and progress

**Main responsibility:** Present the features students use to study and review outcomes.

**Topics to present:**

- Study-plan page and focus timer.
- StudyBloom AI chat.
- Topic quiz creation, answering, scoring, and quiz history.
- Weekly report, analytics, and current/longest streak cards.
- How backend results become useful visual feedback for the student.

**Suggested demo:** Show a generated or saved plan, a topic quiz flow, and the report or streak cards.

## 6. Suggested presentation order

For a presentation of about six minutes, adjust the timings to the jury's requirements:

1. **Student 1 — 1 minute:** Introduce the project problem and database design.
2. **Student 2 — 1.5 minutes:** Explain API architecture, authentication, AI integration, and server-side scoring.
3. **Student 3 — 1.5 minutes:** Demonstrate sign-in, profile, subjects/syllabus, and exams.
4. **Student 4 — 1.5 minutes:** Demonstrate the study tools, quiz/report flow, and streaks; close with the project's student benefit.

### Recommended demo sequence

1. Open the dashboard and explain its study summary.
2. Show a subject, unit, topic, and exam date.
3. Show a study plan and how a completed session becomes a study log.
4. Generate or open a topic quiz, submit answers, and review the score.
5. Finish with the weekly report, analytics, or study streaks.

## 7. Questions the jury may ask

- **How is each student's data separated?** The API verifies Clerk identity and scopes personal database queries to that student's user ID.
- **What happens when AI planning is unavailable?** The planner can create a deterministic fallback study plan. Chat and quiz generation depend on Gemini availability.
- **How do you prevent students from seeing quiz answers early?** Correct options are stored by the server and omitted from the quiz response; the server scores submitted answers.
- **Why use MongoDB?** The data includes flexible academic profiles and nested structures such as syllabus units/topics and study-plan sessions.
- **What is the difference between a plan and a study log?** A plan is intended work; a study log records actual completed study time.
- **What do the streaks measure?** They count distinct study-log calendar days in the student's saved timezone. The current streak continues through today or yesterday; the longest streak is the highest consecutive run in recorded history.

## 8. Demo checklist

- Start both development servers and verify the frontend and API are available.
- Confirm MongoDB Atlas access and required environment variables before the presentation.
- Test the planned sign-in account and ensure it has sample profile, subject, syllabus, exam, and study-log data.
- Because Gemini availability can vary, prepare saved data as a backup and explain the planner fallback if a live AI request is temporarily unavailable.
- Never show `.env` files, API keys, database passwords, or private student data on screen.
