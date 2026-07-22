# Deploying MeetX to Hostinger and Integrating with WordPress

This guide provides step-by-step instructions to host the **MeetX** video conferencing platform on Hostinger (Shared Hosting or VPS) and integrate it with your existing WordPress website.

---

## Architecture Overview

Since MeetX is a modern full-stack web application:
1. **Frontend (Vite + React)** compiles down to static HTML, CSS, and JS. This can be uploaded to **Hostinger Shared Hosting** or a **Hostinger VPS**.
2. **Backend (Node.js + Socket.io)** is a long-running process that manages real-time WebRTC signaling and database queries. This must be hosted on a **Hostinger VPS** (or a cloud provider like Railway/Render).
3. **WordPress Integration** is achieved either by deploying MeetX on a custom subdomain (recommended) or embedding it inside a WordPress page using an iframe.

---

## Phase 1: Pointing Frontend to Deployed Backend

Before building the frontend production build, you must point the API and Socket calls from `localhost` to your production domain.

1. Create a `.env` file in `/frontend` or modify your API URLs.
2. In [frontend/src/pages/AuthPage.tsx](file:///c:/Users/KIIT/Desktop/4th%20sem/Meeting/frontend/src/pages/AuthPage.tsx) and [frontend/src/pages/MeetingRoom.tsx](file:///c:/Users/KIIT/Desktop/4th%20sem/Meeting/frontend/src/pages/MeetingRoom.tsx), replace:
   - `http://localhost:5000` with `https://api.yourdomain.com` (your deployed backend URL).

Build the frontend static bundle:
```bash
npm run build --prefix frontend
```
This generates a `dist/` folder inside the `frontend/` directory.

---

## Phase 2: Deploying to Hostinger

### Option A: Deployed on Hostinger Shared Hosting (Frontend Only)
You can host the React frontend on a standard Hostinger Shared Hosting plan:
1. Go to your Hostinger hPanel.
2. Navigate to **Websites** -> **Create or Migrate a Website** -> Select your domain/subdomain (e.g., `meet.yourdomain.com`).
3. Open the **File Manager** for that domain.
4. Drag and upload the contents of your `frontend/dist/` folder into the `public_html` directory.
5. Create a `.htaccess` file inside `public_html` to handle React client routing fallback:
   ```apache
   <IfModule mod_rewrite.c>
     RewriteEngine On
     RewriteBase /
     RewriteRule ^index\.html$ - [L]
     RewriteCond %{REQUEST_FILENAME} !-f
     RewriteCond %{REQUEST_FILENAME} !-d
     RewriteRule . /index.html [L]
   </IfModule>
   ```

### Option B: Deployed on Hostinger VPS (Full Stack Backend + Frontend)
If you have a Hostinger VPS (Virtual Private Server), you can host both the frontend and backend on it:
1. SSH into your VPS.
2. Install Node.js, PM2 (process manager), and Nginx:
   ```bash
   sudo apt update
   sudo apt install nodejs npm nginx
   sudo npm install -g pm2
   ```
3. Clone your code repository onto the VPS.
4. Go to `/backend`, create your `.env` with production configurations, and start the backend using PM2:
   ```bash
   npm install
   pm2 start server.js --name "meetx-backend"
   pm2 save
   pm2 startup
   ```
5. Configure Nginx to route requests to your Node app on port 5000, and serve the frontend static files on port 3000 (or directly via Nginx root configurations).

---

## Phase 3: WordPress Integration

There are two primary ways to connect your MeetX platform with a WordPress site:

### Method 1: Subdomain Routing (Recommended)
This gives a professional, seamless SaaS experience. You keep WordPress on the root domain and point a subdomain to MeetX:
- **Root Domain (WordPress)**: `https://yourdomain.com` (Your marketing site, blog, pricing, contact details)
- **Subdomain (MeetX)**: `https://meet.yourdomain.com` (The actual app containing the dashboard and video rooms)

**Steps**:
1. In Hostinger hPanel, go to **Domains** -> **Subdomains** -> Create `meet`.
2. Upload the `frontend/dist` files to the subdirectory created for `meet`.
3. In WordPress, add buttons or menu links (e.g., "Join Meeting", "Client Portal") pointing directly to `https://meet.yourdomain.com`.

### Method 2: Embedding via iframe
If you want users to stay strictly inside the WordPress dashboard/page wrapper, you can embed the platform inside a WordPress page.

**Steps**:
1. In your WordPress admin dashboard, create a new Page (e.g., "Video Portal").
2. Add a **Custom HTML** block.
3. Paste the iframe code, pointing to your hosted MeetX application:
   ```html
   <iframe 
     src="https://meet.yourdomain.com" 
     width="100%" 
     height="800px" 
     style="border:none; border-radius: 12px; box-shadow: 0 4px 20px rgba(0,0,0,0.15);"
     allow="camera; microphone; display-capture; fullscreen;"
   ></iframe>
   ```
> [!IMPORTANT]
> You **must** include `allow="camera; microphone; display-capture;"` in the iframe attributes. Otherwise, WordPress browser security policies will block the browser from accessing user webcams or screen sharing devices!
