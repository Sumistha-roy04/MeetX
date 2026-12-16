<div align="center">

<img src="docs/screenshots/landing.png" alt="MeetX landing page" width="100%" />

# MeetX

**Video meetings in the browser. Share a link, sign in, and you're face to face in HD, with chat, a shared whiteboard and live captions.**

[![Live demo](https://img.shields.io/badge/Live_demo-meetx--frontend.onrender.com-6366f1?style=for-the-badge&logo=render&logoColor=white)](https://meetx-frontend.onrender.com)

![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=000)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?logo=nodedotjs&logoColor=white)
![Socket.IO](https://img.shields.io/badge/Socket.IO-4-010101?logo=socketdotio&logoColor=white)
![WebRTC](https://img.shields.io/badge/WebRTC-TURN_relay-333333?logo=webrtc&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?logo=mongodb&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?logo=tailwindcss&logoColor=white)
[![CI](https://github.com/Sumistha-roy04/MeetX/actions/workflows/ci.yml/badge.svg)](https://github.com/Sumistha-roy04/MeetX/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

<sub>Hosted on Render's free tier, so the first load can take up to a minute while the server wakes up.</sub>

</div>

## 🎬 Demo

<div align="center">
  <img src="docs/demo.gif" alt="Starting a meeting, three people joining, chat, whiteboard and pinning a speaker" width="100%" />
  <br />
  <sub>Start a meeting from the dashboard, two people join from the link, then chat, whiteboard and pin. <a href="docs/demo.mp4">Watch as MP4</a>.</sub>
</div>

## 📑 Table of contents

- [Features](#-features)
- [Screenshots](#-screenshots)
- [Tech stack](#️-tech-stack)
- [Architecture](#️-architecture)
- [Getting started](#-getting-started)
- [Environment variables](#-environment-variables)
- [API reference](#-api-reference)
- [Testing](#-testing)
- [Project structure](#-project-structure)
- [Deployment](#️-deployment)
- [Roadmap](#️-roadmap)
- [Contributing](#-contributing)
- [License](#-license)

## ✨ Features

| Area | What you get |
|---|---|
| **Video calls** | HD peer-to-peer video (720p, 30 fps) with echo cancellation and a bitrate cap for smooth calls. A TURN relay keeps people connected across mobile data, office Wi‑Fi and strict firewalls. The connection restarts on its own if the network drops |
| **Layout** | The grid adapts to the number of people. Pin a speaker (double-click) to make them big, or open any tile in full screen |
| **In the call** | Screen sharing, mute and camera controls, live call timer, People panel with mic/camera/hand state, keyboard shortcuts (Ctrl+D mic, Ctrl+E camera), Settings to pick the microphone, speaker and camera, automatic switch when a Bluetooth headset connects or disconnects |
| **Collaboration** | Real-time chat with search, a shared whiteboard (pen, shapes, undo, PNG export), live captions, emoji reactions and raise hand |
| **Join by link** | Every meeting has a shareable link. Signed-out people are asked to sign in first, then go straight into the meeting |
| **Accounts** | Sign in with Google (ID token verified on the server) or email and password. JWT sessions expire after 7 days. Rate limiting on auth routes. Optional email OTP on sign-up |
| **Dashboard** | Quick actions to start, join or schedule a link for later, plus recent meetings with rejoin and copy link |
| **Everywhere** | Responsive down to phones, with dark and light themes |

## 📸 Screenshots

| Dashboard | Meeting room |
|---|---|
| <img src="docs/screenshots/dashboard.png" alt="Dashboard with quick actions and recent meetings" /> | <img src="docs/screenshots/meeting.png" alt="Meeting with three people" /> |
| **People panel** | **In-call chat** |
| <img src="docs/screenshots/people-panel.png" alt="People panel listing everyone in the call" /> | <img src="docs/screenshots/chat.png" alt="In-call chat" /> |
| **Shared whiteboard** | **Sign in to join a meeting link** |
| <img src="docs/screenshots/whiteboard.png" alt="Shared whiteboard" /> | <img src="docs/screenshots/sign-in.png" alt="Sign-in page with the meeting you are joining" /> |

<details>
<summary><b>Mobile</b></summary>
<br />
<p align="center">
  <img src="docs/screenshots/mobile-dashboard.png" alt="Dashboard on a phone" width="300" />
  &nbsp;&nbsp;
  <img src="docs/screenshots/mobile-meeting.png" alt="Meeting on a phone" width="300" />
</p>
</details>

## 🛠️ Tech stack

| Layer | Tools |
|---|---|
| Frontend | React 18, TypeScript, Vite, Tailwind CSS, lucide-react |
| Realtime | WebRTC (audio and video), Socket.IO (signaling, chat, whiteboard, reactions, captions) |
| Backend | Node.js, Express, Socket.IO, JSON Web Tokens, bcrypt, express-rate-limit |
| Auth | Google Identity Services + google-auth-library, email and password, optional OTP via Brevo or Resend |
| Data | MongoDB Atlas (JSON file fallback for local development) |
| Networking | STUN + TURN relay (Metered or any TURN server), credentials served by the backend |
| Testing and tooling | node:test, GitHub Actions CI, Docker Compose |
| Hosting | Render (static site + web service) |

## 🏗️ Architecture

```mermaid
flowchart LR
    subgraph Browsers
      A[Participant A<br/>React app]
      B[Participant B<br/>React app]
    end
    S[(Node.js API<br/>Express + Socket.IO)]
    DB[(MongoDB Atlas)]
    G[Google Identity]
    T[TURN relay]

    A -- "REST: sign in, /api/ice-servers" --> S
    A -- "Socket.IO: join-room, offer/answer,<br/>ICE, chat, whiteboard, reactions" --> S
    B -- "Socket.IO" --> S
    S --> DB
    S -- "verify ID token" --> G
    A <== "audio + video (peer-to-peer)" ==> B
    A -. "when a direct path is blocked" .-> T -.-> B
```

1. **Sign in.** Email and password, or Google. For Google, the backend verifies the ID token before creating a session, then returns a JWT that expires in 7 days.
2. **Join.** The browser asks the backend for ICE servers (STUN + TURN, so TURN credentials never live in the frontend), opens a Socket.IO connection and emits `join-room`.
3. **Connect.** The server tells newcomers who is in the room and relays WebRTC offers, answers and ICE candidates. Audio and video then flow directly between browsers, or through the TURN relay when a firewall blocks a direct path.
4. **Collaborate.** Chat messages, whiteboard strokes, reactions, captions and mic/camera state go through Socket.IO to everyone in the room.

## 🚀 Getting started

### Prerequisites

- Node.js 18 or newer
- npm

### Run locally

```bash
git clone https://github.com/Sumistha-roy04/MeetX.git
cd MeetX

# install root, backend and frontend dependencies
npm install
npm run install-all

# backend settings (works as-is for local use)
cp backend/.env.example backend/.env

# start backend (port 5000) and frontend (port 3000) together
npm run dev
```

Open http://localhost:3000, create an account and start a meeting. To try a call on one machine, open the meeting link in a second browser window (or a private window) and sign in as another user.

### Run with Docker

```bash
docker-compose up --build
```

Frontend: http://localhost:3000. Backend: http://localhost:5000.

## 🔐 Environment variables

Create `backend/.env` from [`backend/.env.example`](backend/.env.example). Everything is optional for local development.

| Variable | Needed in production | Description |
|---|---|---|
| `JWT_SECRET` | Yes | Secret used to sign session tokens |
| `MONGODB_URI` | Yes | MongoDB connection string. Without it, accounts are kept in a local JSON file |
| `TURN_URLS`, `TURN_USERNAME`, `TURN_CREDENTIAL` | Yes | TURN relay so people on different networks can see each other. Comma-separated URLs |
| `METERED_APP`, `METERED_API_KEY` | | Alternative to the three above: fetch TURN credentials from a Metered app |
| `GOOGLE_CLIENT_ID` | | Turns on **Sign in with Google** (OAuth Web client ID; add your site to its authorized JavaScript origins) |
| `OTP_ENABLED` | | `true` requires an emailed code on sign-up. Default `false` |
| `BREVO_API_KEY`, `BREVO_SENDER` | | Sends OTP emails over HTTP (works on hosts that block SMTP) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | | SMTP fallback for OTP emails |
| `PORT` | | Backend port, default 5000 |

Frontend: set `VITE_BACKEND_URL` at build time if your backend isn't the default Render URL, and `VITE_PUBLIC_URL` to control the domain used in meeting links.

## 🔌 API reference

### REST

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/auth/config` | Public sign-in settings: whether OTP is on, and the Google client ID |
| `POST` | `/api/auth/register` | Create an account with name, email and password (when OTP is off) |
| `POST` | `/api/auth/send-otp` | Email a 6-digit sign-up code (when OTP is on) |
| `POST` | `/api/auth/register-otp` | Create an account with the emailed code (5 attempts) |
| `POST` | `/api/auth/login` | Email and password sign-in. Returns a JWT |
| `POST` | `/api/auth/google` | Sign in with a Google ID token, verified on the server. Creates or links the account |
| `GET` | `/api/auth/me` | Current user from the `Authorization: Bearer <token>` header |
| `GET` | `/api/ice-servers` | STUN and TURN servers for WebRTC, with `turn: true` when a relay is configured |

Auth routes are rate limited to 30 requests per 15 minutes per IP.

### Socket.IO events

| Event | Direction | Purpose |
|---|---|---|
| `join-room` → `all-users`, `user-joined` | client → server → room | Join a meeting. The newcomer gets the list of people already there |
| `sending-signal` → `user-joined`, `returning-signal` → `receiving-returned-signal`, `ice-candidate` | peer ↔ peer via server | Relay WebRTC offers, answers and ICE candidates |
| `media-state` | client → room | Share mic and camera on/off so every tile shows the right icon |
| `send-message` → `receive-message` | client → room | In-call chat |
| `draw`, `clear-board` | client → room | Whiteboard strokes and clearing |
| `send-reaction` → `receive-reaction`, `toggle-hand` → `user-hand-toggled` | client → room | Emoji reactions and raise hand |
| `speech-caption` | client → room | Live captions |
| `disconnect` → `user-disconnected` | server → room | Remove the person's tile when they leave |

## 🧪 Testing

```bash
cd backend && npm test
```

GitHub Actions runs these tests and a full frontend type check and build on every push and pull request. The backend suite (node:test) covers the auth routes (sign-up, login, Google sign-in, OTP rules, expiring sessions), TURN and ICE server configuration and the email fallback chain.

## 📁 Project structure

```
MeetX/
├── backend/
│   ├── server.js         # Express app, Socket.IO signaling, ICE server route
│   ├── auth.js           # sign-up, login, Google sign-in, OTP, /me
│   ├── userStore.js      # MongoDB store with a JSON-file fallback
│   ├── iceServers.js     # STUN + TURN config from env or Metered
│   ├── mailer.js         # Brevo -> Resend -> SMTP email with timeouts
│   └── test/             # node:test suites
├── frontend/
│   └── src/
│       ├── pages/        # Landing, Auth, Dashboard, MeetingRoom, Profile, Help, ...
│       ├── components/   # ChatPanel, Whiteboard, SupportChatbot
│       ├── lib/          # config, meeting codes and recents, clipboard
│       └── App.tsx       # routing, session check, sign-in before joining
├── docs/                 # screenshots and demo recording
├── docker-compose.yml
└── deployment_guide.md
```

## ☁️ Deployment

The live demo runs on [Render](https://render.com).

- **Frontend (Static Site):** build the `frontend` folder with `npm install && npm run build` and publish `frontend/dist`. Add a rewrite from `/*` to `/index.html` so meeting links open the app.
- **Backend (Web Service):** run `backend/server.js` (the repo includes a Dockerfile). Set `JWT_SECRET`, `MONGODB_URI`, the TURN variables and `GOOGLE_CLIENT_ID`. Check that `/api/ice-servers` returns `"turn": true`.

See [deployment_guide.md](deployment_guide.md) for a VPS setup with Nginx and PM2.

## 🗺️ Roadmap

**Done**
- ✅ Peer-to-peer HD video with a TURN relay for calls across networks
- ✅ Adaptive grid, pinning, full screen, People panel, call timer, keyboard shortcuts
- ✅ Chat, shared whiteboard, live captions, reactions, raise hand, screen sharing
- ✅ Google sign-in, JWT sessions with expiry, rate limiting, optional email OTP
- ✅ MongoDB Atlas storage
- ✅ Join by link with sign-in first
- ✅ Dashboard with recent meetings
- ✅ CI with GitHub Actions

**Planned**
- 🔲 Host controls: admit from a waiting room, mute or remove participants
- 🔲 Meeting recording
- 🔲 Background blur
- 🔲 Playwright end-to-end tests for multi-user calls

## 🤝 Contributing

1. Fork the repository
2. Create a branch: `git checkout -b feature/your-feature`
3. Run the checks: `cd backend && npm test`, then `cd ../frontend && npm run build`
4. Commit your changes and push the branch
5. Open a pull request

Found a bug or have an idea? [Open an issue](https://github.com/Sumistha-roy04/MeetX/issues).

## 📄 License

[MIT](LICENSE)

---

<div align="center">

Built by <a href="https://github.com/Sumistha-roy04">Sumistha Roy</a>

⭐ Star this repo if you found it useful!

</div>
