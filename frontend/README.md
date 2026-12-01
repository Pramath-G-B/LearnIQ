# LearnIQ frontend

## Run (needs Node.js 20 or newer)
Open a terminal in this `frontend` folder:

    npm install
    npm run dev

Open http://localhost:5173. It starts in **mock mode** (no backend needed).
Mock grading is fake: 20+ words passes, fewer is "needs work".

## Connect the real backend
1. Copy `.env.example` and name the copy `.env.local` (inside `frontend`).
2. Set `VITE_USE_MOCK=false`.
3. Stop `npm run dev` (Ctrl+C) and start it again.

## API
Follows the backend's `schemas.py` (`GET /session`, `POST /evaluate`, `GET /progress`).
Default backend address: `http://127.0.0.1:8000`. See the top of `src/api.js`.

## Settings
Pass mark: `PASS_SCORE` (0.8) in `src/components/FeedbackPanel.jsx`.
A follow-up appears when the score is below 0.8 or points are missing.
