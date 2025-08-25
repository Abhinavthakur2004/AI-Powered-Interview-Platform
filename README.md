# AI-Powered Mock Interviewer (Simple Full-Stack)

Vite + React + Tailwind (frontend) and Node.js + Express + MongoDB (backend) with OpenAI hooks.

## Monorepo Layout
```
ai-mock-interviewer/
  backend/
  frontend/
```

## Run Locally
1) **Backend**
```
cd backend
cp .env.example .env   # add OPENAI_API_KEY and MONGODB_URI
npm install
npm run dev
```
2) **Frontend**
```
cd ../frontend
cp .env.example .env   # set VITE_API_BASE to backend URL
npm install
npm run dev
```

## Notes
- If you don't set `OPENAI_API_KEY`, the app uses placeholder questions and feedback so you can still test the flow.
- Authentication is mocked with an `x-user-id` header (defaults to `demo-user`). Replace with JWT/OAuth for production.
