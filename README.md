<div align="center">

# MeetX

**Real-time video conferencing in the browser: WebRTC calls, in-call chat and a shared whiteboard.**

![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=000)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?logo=nodedotjs&logoColor=white)
![Socket.IO](https://img.shields.io/badge/Socket.IO-4-010101?logo=socketdotio&logoColor=white)
![WebRTC](https://img.shields.io/badge/WebRTC-peer--to--peer-333333?logo=webrtc&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?logo=tailwindcss&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-compose-2496ED?logo=docker&logoColor=white)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

### [Live demo: meetx-frontend.onrender.com](https://meetx-frontend.onrender.com)

<sub>Hosted on Render's free tier, so the first load can take up to a minute while the server wakes up.</sub>

</div>

<!-- Add a screenshot or GIF of a call here, for example: ![MeetX meeting room](docs/screenshot-meeting.png) -->

## Table of contents

- [About](#about)
- [Features](#features)
- [Tech stack](#tech-stack)
- [How it works](#how-it-works)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [Project structure](#project-structure)
- [Deployment](#deployment)
- [Roadmap](#roadmap)
- [License](#license)

## About

MeetX is a full-stack video meeting app. Users sign up with email OTP, create or join a room, and talk face to face over peer-to-peer WebRTC. During the call they can chat, react, raise a hand and sketch together on a synchronized whiteboard. A Node.js and Socket.IO server handles sign-in, rooms and WebRTC signaling.

## Features

| Area | What you get |
|---|---|
| Accounts | Email OTP sign-up, password login, JWT sessions, profile page |
| Before the call | Waiting room to preview camera and mic, participant count, audio and video check |
| In the call | Peer-to-peer HD video, screen sharing, mute and camera controls, copy meeting link, mobile-friendly control bar |
| Collaboration | Real-time whiteboard with shapes and PNG export, in-call chat with search and pinned messages, emoji reactions, raise hand |
| Captions and notes | Live speech captions shared with the room, meeting assistant panel for notes and action items |
| Dashboard | Personal room, meeting history and scheduled sessions |
| Extras | Landing, pricing, help, privacy, security and terms pages, admin overview, dark and light theme |

## Tech stack

| Layer | Tools |
|---|---|
| Frontend | React 18, TypeScript, Vite, Tailwind CSS |
| Realtime | WebRTC (media), Socket.IO (signaling, chat, whiteboard, reactions) |
| Backend | Node.js, Express, JSON Web Tokens, bcrypt, Nodemailer |
| Tooling | Docker and Docker Compose, concurrently |

## How it works

```mermaid
flowchart LR
    A[Browser A<br/>React app] -- "join-room, offer/answer,<br/>ICE candidates" --> S[(Node.js + Socket.IO<br/>signaling server)]
    B[Browser B<br/>React app] -- "join-room, offer/answer,<br/>ICE candidates" --> S
    A <== "audio and video<br/>(peer-to-peer WebRTC)" ==> B
    S -- "chat, whiteboard strokes,<br/>reactions, captions" --> A
    S -- "chat, whiteboard strokes,<br/>reactions, captions" --> B
    A -- "REST: sign up, login, meetings" --> S
```

1. Each browser opens a Socket.IO connection and emits `join-room`.
2. The server tells newcomers who is already in the room, and relays WebRTC offers, answers and ICE candidates (`sending-signal`, `returning-signal`, `ice-candidate`).
3. Once peers connect, audio and video flow directly between browsers. Only lightweight events like chat messages, whiteboard strokes and reactions go through the server.

## Getting started

### Prerequisites

- Node.js 18 or newer
- npm

### Run locally

```bash
git clone https://github.com/Sumistha-roy04/MeetX.git
cd MeetX

# install backend and frontend dependencies
npm install
npm run install-all

# set up backend environment variables
cp backend/.env.example backend/.env

# start backend (port 5000) and frontend (port 3000) together
npm run dev
```

Open http://localhost:3000. To try a call on one machine, open the meeting link in two browser windows.

### Run with Docker

```bash
docker-compose up --build
```

- Frontend: http://localhost:3000
- Backend: http://localhost:5000

## Environment variables

Create `backend/.env` from [`backend/.env.example`](backend/.env.example).

| Variable | Required | Description |
|---|---|---|
| `PORT` | No | Backend port, defaults to 5000 |
| `JWT_SECRET` | Yes in production | Secret used to sign login tokens |
| `MONGODB_URI` | Yes in production | MongoDB connection string. Without it, accounts are kept in a local JSON file |
| `GOOGLE_CLIENT_ID` | No | Enables **Sign in with Google** (OAuth Web client ID; add your site to its authorized JavaScript origins) |
| `OTP_ENABLED` | No | `true` requires an emailed OTP code on sign-up. Default `false`: people sign up directly |
| `BREVO_API_KEY`, `BREVO_SENDER` | Recommended | Sends sign-up OTP emails over HTTP (works on Render free, which blocks SMTP). Without any email provider the app runs in demo mode and shows the code on screen |
| `SMTP_HOST`, `SMTP_PORT` | No | Mail server for OTP emails |
| `SMTP_USER`, `SMTP_PASS` | No | Mail account. If empty, a free Ethereal test inbox is used and OTP emails are logged in the console |
| `TURN_URLS`, `TURN_USERNAME`, `TURN_CREDENTIAL` | Yes in production | TURN relay (for example from Metered) so people on different networks can see each other. Comma-separated URLs |
| `METERED_APP`, `METERED_API_KEY` | No | Alternative to the three above: fetch TURN credentials from a Metered app |

Frontend: set `VITE_BACKEND_URL` at build time if your backend is not the default Render URL.

## Project structure

```
MeetX/
├── backend/
│   ├── server.js            # Express API, auth, Socket.IO signaling
│   ├── .env.example
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── pages/           # Landing, Auth, Dashboard, MeetingRoom, Profile, ...
│   │   ├── components/      # Whiteboard, ChatPanel, AIPanel, SupportChatbot
│   │   ├── App.tsx
│   │   └── main.tsx
│   └── Dockerfile
├── docker-compose.yml
├── deployment_guide.md
└── package.json             # root scripts to run both apps
```

## Deployment

The live demo runs on [Render](https://render.com): the frontend at [meetx-frontend.onrender.com](https://meetx-frontend.onrender.com) and the backend as a separate web service.

- **Frontend:** build with `npm run build --prefix frontend` and host the `frontend/dist` folder on any static host (Render Static Site, Vercel, Netlify). Add a rewrite from `/*` to `/index.html` so meeting links like `/room/abc-defg-hij` open the app.
- **Backend:** run `backend/server.js` on a host that supports long-running Node.js processes and WebSockets, such as Render, Railway or a VPS. Set `JWT_SECRET` and the TURN variables there. Check `/api/ice-servers` returns `"turn": true`.

See [deployment_guide.md](deployment_guide.md) for a full walkthrough, including a VPS setup with Nginx and PM2.

## Roadmap

- [ ] Move users and meetings from a JSON file to a database (MongoDB or PostgreSQL)
- [ ] Own TURN server configured through environment variables
- [ ] Real AI meeting summaries from captions
- [ ] Automated build checks with GitHub Actions

## License

This project is licensed under the [MIT License](LICENSE).

---

Built by [Sumistha Roy](https://github.com/Sumistha-roy04).
