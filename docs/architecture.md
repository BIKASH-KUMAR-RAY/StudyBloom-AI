# Architecture

```mermaid
flowchart LR
  Browser[React Client] --> API[Express API]
  API --> Auth[Clerk Session Verification]
  API --> Mongo[(MongoDB)]
  API --> Gemini[Gemini API]
  API --> Planner[Deterministic Fallback Planner]
```

The frontend communicates through typed Axios services. Express routes delegate request handling to controllers-style route handlers and domain services. Mongoose models store user-owned data, and ownership filters use the authenticated Clerk user ID.
