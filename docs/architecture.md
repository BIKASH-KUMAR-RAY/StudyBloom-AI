# Architecture

```mermaid
flowchart LR
  Browser[React Client] --> API[Express API]
  API --> Auth[Clerk Session Verification]
  API --> Academic[Academic Profile and Syllabus]
  Academic --> Mongo[(MongoDB)]
  API --> Mongo
  API --> Gemini[Gemini API]
  API --> Planner[Deterministic Fallback Planner]
```

The frontend communicates through typed Axios services. Express routes delegate request handling to controllers-style route handlers and domain services. Mongoose models store user-owned data, and ownership filters use the authenticated Clerk user ID.

Academic profiles retain institution, branch, year, semester, curriculum, and availability settings. Subjects are semester-tagged; each subject can contain ordered unit and topic subdocuments. Legacy subject-level topic strings remain supported while students build a structured syllabus.
