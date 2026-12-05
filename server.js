const express = require('express');
const path = require('path');

try {
  if (typeof process.loadEnvFile === 'function') {
    process.loadEnvFile(path.join(__dirname, '.env'));
  }
} catch (_) {}

const signupHandler = require('./api/auth/signup');
const loginHandler = require('./api/auth/login');
const meHandler = require('./api/auth/me');
const aiChatHandler = require('./api/ai/chat');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

// API Auth Routes
app.all('/api/auth/signup', (req, res) => signupHandler(req, res));
app.all('/api/auth/login', (req, res) => loginHandler(req, res));
app.all('/api/auth/me', (req, res) => meHandler(req, res));

// AI Companion Route
app.all('/api/ai/chat', (req, res) => aiChatHandler(req, res));

// Serve static assets from public/
app.use(express.static(path.join(__dirname, 'public')));

// Fallback to index.html for SPA room routes
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start local server if not running inside serverless runtime
if (!process.env.VERCEL) {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`\n🔒 Milan (मिलन) Video Calling App is LIVE at: http://localhost:${PORT}`);
    console.log(`👉 Open http://localhost:${PORT} in your browser to start your call.\n`);
  });
}

module.exports = app;
