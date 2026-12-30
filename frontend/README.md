# NeuroOrigami Frontend

React + Vite frontend.

## Setup

```
npm install
```

Copy `.env.example` to `.env` if you need to point at a non-default backend URL
(defaults to http://localhost:8000).

## Run

```
npm run dev
```

App at http://localhost:5173.

## Pages

- `Home.jsx` -- landing page, CTA to login
- `Login.jsx` / `Register.jsx` -- student auth
- `AdminLogin.jsx` -- admin auth
- `UserDashboard.jsx` -- difficulty selection + progress summary
- `DifficultySelect.jsx` -- lists published origami at a given difficulty
- `OrigamiIntro.jsx` -- origami details; webcam is NOT started here
- `LearningSession.jsx` -- the core AI page: camera setup gate, then two-panel
  instructional-video + live-webcam view with real-time WebSocket AI feedback
- `FinalReport.jsx` -- shown only after all steps are completed
- `AdminDashboard.jsx` -- overview metrics, AI analytics, scaffolded management sections
