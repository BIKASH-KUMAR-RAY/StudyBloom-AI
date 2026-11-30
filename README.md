# StudyBloom

StudyBloom is a personalized study-planning app designed to help students organize subjects, prepare for exams, and build consistent study habits. It supports the UN Sustainable Development Goal 4: Quality Education.

## What the app does

- Organizes subjects, exams, and study plans.
- Generates weekly plans with Gemini, with a deterministic fallback if plan generation is unavailable.
- Provides a focus timer with custom durations and study-session tracking.
- Offers a Gemini study assistant for explanations and revision help.
- Shows weekly and subject-based study analytics.

## How it works

1. Students sign in through Clerk.
2. The React app sends authenticated requests to the Express API.
3. The API validates requests, scopes user data to the signed-in account, and stores profiles, plans, exams, conversations, and study logs in MongoDB.
4. Gemini supports study-plan generation and chat. If Gemini is unavailable, plan generation can use the built-in fallback planner; chat displays the provider error.
5. Analytics are calculated from saved study logs. The focus timer also saves its active state in the browser so it can resume after navigation or refresh.

## Technology stack

| Technology | Why it is used |
| --- | --- |
| React, TypeScript, Vite | Build a typed, responsive app with a fast development workflow. |
| React Router | Navigate between the dashboard, plans, focus timer, assistant, and analytics. |
| Express, TypeScript, Zod | Provide the REST API and validate incoming data. |
| MongoDB, Mongoose | Store user profiles and study data as related documents. |
| Clerk | Handle sign-in and identify users for protected API requests. |
| Google Gemini (`@google/genai`) | Generate study guidance and answer learning questions. |
| Axios, Recharts, Motion, React Markdown | Connect to the API, visualize analytics, add UI transitions, and format assistant replies. |

## Run locally

**Requirements:** Node.js/npm, a MongoDB database, and Clerk keys. A Gemini API key is needed for live AI features.

1. Install the root and app dependencies:
   ```bash
   npm install
   npm run install:all
   ```
2. Configure `server/.env` using the server variables in `.env.example`. Configure `client/.env` with the client variables (`VITE_API_URL` and `VITE_CLERK_PUBLISHABLE_KEY`).
3. Start the client and API:
   ```bash
   npm run dev
   ```
4. Open `http://localhost:5173`. The API runs at `http://localhost:5000`.

Keep `.env` files private and never commit API keys or other secrets. `DEV_AUTH_BYPASS` is for local development only and must not be enabled in production.

## Main API routes

Protected routes use the `/api/v1` prefix.

- `GET /health` — API and database health.
- `/users/me`, `/onboarding` — user profile and onboarding.
- `/subjects`, `/exams` — study subjects and examinations.
- `/plans` — retrieve, generate, and update study plans.
- `/sessions` — record and retrieve study sessions.
- `POST /ai/chat` — send a message to the study assistant.
- `/analytics/summary`, `/analytics/weekly`, `/analytics/subjects` — study statistics.

## Build and tests

```bash
npm run build
npm run test
```
