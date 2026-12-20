# 🔒 Milan (मिलन) — 1-on-1 Private P2P Video Calling App

> **Pure Peer-to-Peer WebRTC Video, Audio & Chat — Zero Video Recording, Zero Tracking.**

Built for instant 1-on-1 video, voice, and disappearing text chat across desktop and mobile browsers, featuring WebRTC peer matching and **Panic / Camouflage Mode**.

---

## ✨ Key Features

- **📹 1-Click Instant Video, Audio & Text Match**
  - WebRTC PeerJS + MQTT signaling for direct Peer-to-Peer encrypted video and audio streams.
  - Zero server video recording or chat persistence.
- **🛡️ Panic / Camouflage Mode (`ESC` Key)**
  - Instantly mutes your mic, hides both video feeds, and switches the screen to neutral study notes; resume cleanly when ready.
- **🔄 Mobile & Desktop Friendly**
  - Responsive dual-card layout, front/back camera switching, live photo sharing over WebRTC DataChannel, and custom secret room links (`?room=your-code`).
- **🔐 Zero Login Required:** Direct anonymous calling (auth endpoints commented out by default).

---

## 🗂️ Project Structure

```text
private_video_call/
├── server.js              # Express server & auth/static routing
├── package.json           # Node.js dependencies
├── vercel.json            # Vercel deployment config
├── .env.example           # Environment variable template
├── api/
│   └── auth/              # signup.js, login.js, me.js
├── lib/
│   └── db.js              # PostgreSQL pool + in-memory fallback + JWT helpers
└── public/
    ├── index.html         # WebRTC stage, UI & P2P matchmaking engine
    └── js/                # Local cached PeerJS, MQTT, QR libraries
```

---

## 🚀 Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment (Optional)
```bash
cp .env.example .env
# Add optional DATABASE_URL / JWT_SECRET in .env
```

### 3. Run Locally
```bash
node server.js
```
Open **[http://localhost:3000](http://localhost:3000)** in your browser.
