# 🔒 Milan (मिलन) — 1-on-1 Instant Video Call & AI Companion

> **End-to-End P2P WebRTC Video Calling + Instant AI Companion Fallback (Local Ollama Qwen / Llama + Gemini Cloud Fallback)**

Built for instant 1-on-1 video, audio, and disappearing text chat across desktop and mobile browsers, featuring WebRTC peer matching, voice interaction, and **Panic / Camouflage Mode**.

---

## ✨ Key Features

- **📹 1-Click Instant Video, Audio & Text Match**
  - WebRTC PeerJS + MQTT signaling for direct Peer-to-Peer encrypted video/audio streams.
  - Zero server video recording.
- **🌸 Smart AI Companion Fallback (`POST /api/ai/chat`)**
  - Seamless matchmaking fallback if no human stranger matches within ~3.5s.
  - **Hybrid AI Router:** Uses **local Ollama** (`Qwen2.5` / `Qwen3` / `Llama3.2`) first with automatic **Google Gemini Flash** cloud fallback.
  - Interactive **Browser TTS Female Voice** (`SpeechSynthesis`), live subtitles, and hands-free **Speech Recognition** mic input.
  - GPU-composited avatar rendering (`0%` main-thread canvas reflow overhead).
- **🛡️ Panic / Camouflage Mode (`ESC` Key)**
  - Instantly mutes mic, hides video feeds, and switches screen to neutral study notes; resume cleanly when ready.
- **🔐 Authentication (`api/auth/*`)**
  - JWT + bcrypt signup/login backed by PostgreSQL (`DATABASE_URL`) with resilient in-memory demo fallback.

---

## 🗂️ Project Structure

```text
private_video_call/
├── server.js              # Express app & static/API router
├── package.json           # Node.js dependencies
├── vercel.json            # Vercel deployment config
├── .env.example           # Environment variable template
├── api/
│   ├── ai/chat.js         # Hybrid Ollama + Gemini AI companion endpoint
│   └── auth/              # signup.js, login.js, me.js
├── lib/
│   └── db.js              # PostgreSQL pool + in-memory fallback + JWT helpers
└── public/
    ├── index.html         # WebRTC stage, UI & voice engine
    ├── images/            # Companion visuals
    └── js/                # Local cached PeerJS, MQTT, QR libraries
```

---

## 🚀 Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment
```bash
cp .env.example .env
# Add GEMINI_API_KEY (and optional DATABASE_URL / JWT_SECRET) in .env
```

*(Optional)* For **100% free local AI**, install [Ollama](https://ollama.com) and pull Qwen:
```bash
ollama pull qwen2.5:3b
```

### 3. Run Locally
```bash
node server.js
```
Open **[http://localhost:3000](http://localhost:3000)** in your browser.

---

## ☁️ Deploy to Vercel

```bash
npx vercel
```
Set `GEMINI_API_KEY` (and optional `DATABASE_URL`, `JWT_SECRET`) in your Vercel project environment variables.
