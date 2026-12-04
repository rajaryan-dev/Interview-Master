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

The root `netlify.toml` config builds the frontend from `frontend/` and rewrites app routes to `index.html`. Deploy the repository's `main` branch on Netlify.

The root `render.yaml` defines a free Render web service for the Express API. Create a Blueprint in Render from this repository and provide the requested MongoDB URI, Gemini API key, and frontend origin in Render's environment settings. Render generates the JWT secret.

After Render creates the backend, set `VITE_API_URL` in Netlify to the backend's public origin, without an `/api` suffix, then trigger a new frontend deployment. Set `FRONTEND_URL` in Render to the Netlify site origin. The Blueprint uses `COOKIE_SAME_SITE=none` for cross-site HTTP-only cookies; production cookies require HTTPS.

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

Authentication uses an HTTP-only cookie. Resume uploads currently accept PDF files up to 3 MB.
