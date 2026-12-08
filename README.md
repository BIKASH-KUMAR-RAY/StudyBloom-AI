# StudyBloom

StudyBloom is a personalized study-planning app for students. It helps learners organize subjects and exam dates, follow a weekly plan, track focused study time, and ask an AI assistant for learning help. The project is aligned with UN Sustainable Development Goal 4: Quality Education.

## What students can do

- **Landing page and sign-in:** Learn about StudyBloom and sign in or create an account with Clerk.
- **Dashboard:** See total recorded study time, completed planned sessions, subject and exam counts, today's plan, and upcoming exam dates.
- **Academic profile:** Save your name, institution, engineering branch, academic year, semester, curriculum, study availability, and goals.
- **Subjects and syllabus:** Organize a semester into subjects, units, and topics. Set topic difficulty and estimated time, reorder syllabus items, track topic completion, and archive subjects without deleting them.
- **Exams:** Upcoming exams are shown on the dashboard. The API supports creating, viewing, editing, and deleting exam records.
- **Study plans:** Generate a one-week schedule based on study profile, available days, study time, subjects, and exams. Mark plan sessions complete or pending.
- **Focus timer:** Start with 25 minutes or set a custom duration from 1 to 1,440 minutes. Pause, resume, and reset it. Timer state is saved in browser storage for the signed-in user, so it survives navigation and refresh on that browser. Completed sessions are recorded by the API.
- **AI study assistant:** Ask for explanations, revision help, quizzes, or study strategies. Replies render Markdown for readability. The latest conversation is stored by the API and restored when the assistant is reopened or reloaded.
- **Topic quizzes:** Generate multiple-choice quizzes for structured syllabus topics. The server stores correct answers privately, scores submissions, returns explanations, and tracks quiz history and repeatedly weak topics.
- **Weekly report:** Review planned and actual study minutes, completed/incomplete/missed sessions, syllabus completion, quiz performance, weak topics, and deterministic study priorities.
- **Analytics:** Review total study time, completed sessions, current and longest timezone-aware study streaks, activity by day for the current seven-day period, and study time by subject. Refresh the page data with the Analytics refresh button.

### Client pages

| Path | Page |
| --- | --- |
| `/` | Landing page and sign-in entry point. |
| `/app` | Dashboard. |
| `/app/profile` | Engineering academic profile and study availability. |
| `/app/subjects` | Subject management. |
| `/app/plans` | Weekly plans and session completion. |
| `/app/focus` | Persistent focus timer. |
| `/app/assistant` | Gemini study assistant. |
| `/app/quizzes` | Topic quizzes, answer explanations, attempt history, and weak topics. |
| `/app/reports` | Weekly study and syllabus report with next-week priorities. |
| `/app/analytics` | Study statistics and charts. |

## Typical student workflow

1. Sign in, configure your academic profile, and add subjects with units and topics.
2. Add exam dates through the exams API; the dashboard displays upcoming deadlines.
3. Generate a weekly study plan and review its scheduled sessions.
4. Study with the plan or focus timer, then mark planned sessions complete.
5. Practice with quizzes and review the weekly report to decide what to study next.
6. Review the dashboard and Analytics page to see recorded progress.
7. Ask the assistant for learning explanations or revision guidance when needed.

## How the application works

```text
Browser (React client)
   └── authenticated HTTP requests
       └── Express REST API (/api/v1)
           ├── Clerk verifies identity
           ├── MongoDB stores user-owned study data
           └── Gemini generates AI content
               └── deterministic planner is used if plan generation fails
```

- The client uses Clerk's session token for protected API calls.
- The server uses the verified Clerk user ID to scope profiles, subjects, exams, plans, logs, and conversations.
- Request bodies are validated with Zod before the server writes data.
- Successful API responses use a `{ success, message, data }` shape.
- The app stores active timer state in browser storage; study records and other app-owned data are stored in MongoDB.

## Technology stack and why

| Technology | Purpose |
| --- | --- |
| React, TypeScript, Vite | Build the interactive, typed client and provide a fast local development/build workflow. |
| React Router | Route between the dashboard, subjects, plans, focus timer, assistant, quizzes, reports, and analytics pages. |
| Axios | Make API requests and attach the Clerk session token. |
| Clerk | Provide user sign-in and identity for protected data. |
| Node.js, Express, TypeScript | Run the REST API and its middleware. |
| Zod | Validate environment settings, request data, and generated plan content. |
| MongoDB, Mongoose | Persist user profiles, subjects, exams, study plans, session logs, quizzes, reports, and AI conversations. |
| Google Gemini (`@google/genai`) | Generate study plans and answer assistant questions. |
| Recharts, Motion, React Markdown | Display analytics, animate interface elements, and format assistant replies. |
| Helmet, CORS, express-rate-limit | Add standard HTTP security headers, control client access, and limit AI requests. |

## AI behavior and requirements

- `POST /api/v1/plans/generate` tries Gemini first. If Gemini is unavailable or its output is invalid, the server creates a deterministic fallback plan from available profile and subject data. At least one subject is needed to generate a plan.
- `POST /api/v1/ai/chat` requires a working Gemini API key and an available model. Chat errors such as provider rate limits or temporary outages are returned to the client; chat does not use the fallback planner.
- The Gemini model is configurable with `GEMINI_MODEL`. Use a model ID available to your Google AI Studio project.
- AI output can be inaccurate; students should verify important academic information.

## Data stored

- **User profile:** Name, institution, engineering branch, academic year, current semester, curriculum, timezone, study availability, preferred time, goals, and onboarding status.
- **Subject:** Name, semester, difficulty, preparation/target levels, priority, weekly target, legacy topics, and ordered units with topics. Topics track difficulty, estimated minutes, and completion separately from preparation level.
- **Examination:** Title, date, linked subjects/topics, and notes.
- **Study plan:** Date range, AI/fallback source, status, and scheduled sessions.
- **Study log:** Start/end times, duration, optional subject/plan links, and notes.
- **Quiz and quiz attempt:** Private generated answer keys and user-scoped submitted answers, scores, topic snapshots, and timestamps.
- **Weekly report:** User-scoped persisted report snapshots, including weekly activity, current syllabus progress, quiz performance, and revision priorities.
- **AI conversation:** User and assistant messages.

Each record is associated with a user ID. The focus timer's active state is kept in local browser storage, not synchronized across devices.

## API overview

Protected endpoints are under `/api/v1`. Except for `GET /health`, requests require authentication (unless local development bypass is explicitly enabled).

| Route | Methods | Purpose |
| --- | --- | --- |
| `/health` | `GET` | Check API and MongoDB connection status. |
| `/users/me` | `GET`, `PATCH` | Read or update the signed-in user's profile. |
| `/onboarding` | `POST`; `/onboarding/status` | Save onboarding data and check completion. |
| `/subjects` | `GET`, `POST` | List active subjects or create a subject with an optional unit/topic syllabus. Pass `?includeArchived=true` to include archived subjects. |
| `/subjects/:id` | `GET`, `PATCH`, `DELETE` | Read, update, archive/restore, or delete a subject. |
| `/exams` | `GET`, `POST` | List or create exams. |
| `/exams/:id` | `GET`, `PATCH`, `DELETE` | Read, update, or delete an exam. |
| `/plans` | `GET` | List study plans. |
| `/plans/generate` | `POST` | Generate an AI or fallback plan. |
| `/plans/:id` | `GET`, `PATCH` | Read or update a plan. |
| `/plans/:id/sessions/:sessionId` | `PATCH` | Update a planned session; completion creates a study log. |
| `/sessions`, `/sessions/history` | `GET`; `/sessions` also supports `POST` | Record and retrieve study sessions. |
| `/ai/conversation` | `GET` | Retrieve the signed-in user's latest AI conversation. |
| `/ai/chat` | `POST` | Ask the Gemini study assistant a question and continue a conversation. |
| `/quizzes/generate` | `POST` | Generate a topic quiz without exposing correct answers before submission. |
| `/quizzes/:id/attempts` | `POST` | Score a quiz on the server and return explanations. |
| `/quizzes/history`, `/quizzes/weak-topics` | `GET` | Retrieve quiz history and repeated low-accuracy topics. |
| `/reports/weekly` | `GET` | Retrieve the current Monday–Sunday report; accepts an optional Monday `weekStart=YYYY-MM-DD`. |
| `/analytics/summary`, `/analytics/weekly`, `/analytics/subjects` | `GET` | Retrieve study totals, current and longest study streaks, and activity summaries. |

## Run locally

### Requirements

- Node.js and npm.
- A MongoDB database (for example, MongoDB Atlas).
- Clerk keys for the sign-in flow.
- A Google Gemini API key for AI features. Plan generation can fall back if Gemini is unavailable; chat requires Gemini.

### Install and configure

From the project root:

```bash
npm install
npm run install:all
```

Use `.env.example` as a reference. Put server settings in `server/.env` and Vite client settings in `client/.env`.

| File | Setting | Purpose |
| --- | --- | --- |
| `server/.env` | `MONGODB_URI` | MongoDB connection string. |
| `server/.env` | `MONGODB_DNS_SERVERS` | Optional comma-separated DNS server IPs when Node cannot resolve MongoDB SRV records. |
| `server/.env` | `CLERK_SECRET_KEY` | Verify Clerk sessions on the API. |
| `server/.env` | `GEMINI_API_KEY` | Enable Gemini plan generation and chat. |
| `server/.env` | `GEMINI_MODEL` | Select the Gemini API model. |
| `server/.env` | `PORT`, `CLIENT_ORIGIN`, `NODE_ENV` | Configure the API port, allowed client origin, and runtime mode. |
| `server/.env` | `DEV_AUTH_BYPASS` | Optional local-only API auth bypass; keep disabled in production. |
| `client/.env` | `VITE_API_URL` | API base URL, normally `http://localhost:5000/api/v1`. |
| `client/.env` | `VITE_CLERK_PUBLISHABLE_KEY` | Start the Clerk-powered client. |

Never commit `.env` files or share their contents; they can contain credentials. Restart the relevant dev server after changing environment values.

The server-side development bypass does not replace the client Clerk setup: the current client still needs `VITE_CLERK_PUBLISHABLE_KEY` to start.

### Start the app

```bash
npm run dev
```

The client is at `http://localhost:5173`; the API is at `http://localhost:5000`. The root command starts both development servers.

## Project layout

```text
client/                 React/Vite application and UI tests
  src/App.tsx            Pages, routing, and main client behavior
  src/components/        Shared layout, Clerk bridge, and assistant renderer
server/                 Express API
  src/app.ts             API routes and middleware setup
  src/models/            Mongoose data models
  src/services/          Gemini, fallback planning, analytics, and reports
  src/middleware/        Authentication and error handling
docs/architecture.md    High-level system diagram
.env.example             Environment variable reference
```

## Build and test

Run from the project root:

```bash
npm run build
npm run test
```
