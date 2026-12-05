# Interview Master

Interview Master helps candidates prepare for a role by analyzing a resume or self-description against a job description. It generates an interview report with a match score, technical and behavioral questions, skill gaps, and a preparation plan. It can also generate a tailored resume PDF.

## Requirements

- Node.js 22 or newer
- MongoDB (MongoDB Atlas or a local MongoDB server)
- A Gemini API key from Google AI Studio

## Configuration

Create `backend/.env` and set the following values:

```env
MONGO_URI=mongodb+srv://<database-user>:<password>@<cluster-host>/interview-master
JWT_SECRET=replace-with-a-long-random-secret
GEMINI_API_KEY=your-google-ai-studio-api-key
```

Keep this file private. It is excluded from Git. The backend also accepts `GOOGLE_API_KEY`, `GOOGLE_GENAI_API_KEY`, or `Google_GENAI_Api_Key` for the Gemini key.

## Deployment

### Frontend on Vercel

Import this repository into Vercel and set the project root directory to `frontend`. Vercel builds with `npm run build` and publishes `dist`. Set the Vercel environment variable `VITE_API_URL` to the backend's public origin, without an `/api` suffix (for example, `https://interview-master-api.onrender.com`), then redeploy the frontend. The browser sends API requests, including resume uploads, directly to Render; Vercel only serves the frontend. The `frontend/vercel.json` rewrite supports direct navigation to React Router routes.

### Backend on Render

The root `render.yaml` defines the Express API service. Create a Blueprint in Render from this repository and provide `MONGO_URI`, `GEMINI_API_KEY`, and `FRONTEND_URL` in Render's environment settings. Render generates `JWT_SECRET`.

Set `FRONTEND_URL` to the exact Vercel production origin (for example, `https://interview-master-sepia-nu.vercel.app`). The Blueprint uses `COOKIE_SAME_SITE=none` for cross-site HTTP-only cookies; production cookies require HTTPS. If you change Vercel domains, update `FRONTEND_URL` and redeploy the backend.

The frontend defaults to `http://localhost:3000` for local development.

## Run locally

Install dependencies and start the backend:

```bash
cd backend
npm install
npm run dev
```

In another terminal, install dependencies and start the frontend:

```bash
cd frontend
npm install
npm run dev
```

Open the frontend at `http://localhost:5173`. The API listens on `http://localhost:3000`; `GET /api/health` checks that the backend is running. The backend connects to MongoDB before it starts listening.

## Frontend checks

Run these commands from `frontend`:

```bash
npm run lint
npm run build
```

## Main API routes

- `POST /api/auth/register` — create an account
- `POST /api/auth/login` — sign in
- `POST /api/auth/logout` — sign out
- `GET /api/auth/getMe` — get the signed-in user
- `GET /api/interview` — list the signed-in user's reports
- `POST /api/interview` — generate a report (PDF resume or self-description and job description)
- `GET /api/interview/:interviewId` — retrieve a report
- `POST /api/interview/resume/pdf/:interviewReportId` — generate a tailored resume PDF

Authentication uses an HTTP-only cookie. Resume uploads accept PDF and DOCX files up to 5 MB. Uploads use `POST /api/interview` as `multipart/form-data`, with the file in the `resume` field. Render's `FRONTEND_URL` must allow the deployed Vercel origin for credentialed API requests.
