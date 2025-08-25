# AI Mock Interviewer — Backend

## Quick Start
```bash
cp .env.example .env
# edit .env to add OPENAI_API_KEY and Mongo URI
npm install
npm run dev
```
Runs on `http://localhost:5000`.

### Endpoints
- `GET /api/health`
- `POST /api/session/start` `{ topic: "JavaScript"|"DBMS"|"Data Structures"|"System Design"|"CS Fundamentals", difficulty: "easy"|"medium"|"hard", maxQuestions?:1-10 }`
- `POST /api/session/:id/answer` `{ answer: string }`
- `GET /api/session/:id`
- `GET /api/analytics`

Uses `x-user-id` header to mock authentication (defaults to `demo-user`).

If `OPENAI_API_KEY` is not set, the app falls back to sample questions and feedback so you can still test locally.
