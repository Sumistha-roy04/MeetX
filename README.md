# MeetX - Premium Video Conferencing Platform

MeetX is a secure, AI-powered video conferencing platform built with React, Vite, Node, and WebRTC. It delivers a modern, minimal, and professional SaaS theme featuring blue-to-purple gradient branding, glassmorphism, and responsive styling.

## Features

- **Waiting Room Screen**: Configure camera and mic before joining.
- **HD Video Call**: High-definition video with full media control.
- **Collaborative Whiteboard**: Synchronized drawing canvas with shape tools and PNG download.
- **In-Call Chat**: Message thread with search filter and pinned messages.
- **AI Meeting Assistant**: Simulated live speech-to-text transcriptions, action item tracking, and chat queries.
- **Dashboard**: Personal room access, meeting history logs, and scheduled sessions.
- **Pricing & Admin Console**: Subscription tiers and server health monitoring tools.

## Setup Instructions

### Prerequisites
- Node.js (v18+)
- npm

### 1. Installation
Install dependencies for both projects from the root workspace folder:
```bash
npm run install-all
```

### 2. Run Local Development Servers
Run the Express backend (port 5000) and Vite frontend (port 3000) concurrently:
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### 3. Running with Docker Compose
If you prefer running inside Docker containers:
```bash
docker-compose up --build
```
- Frontend: [http://localhost:3000](http://localhost:3000)
- Backend: [http://localhost:5000](http://localhost:5000)
