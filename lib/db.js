const { Pool } = require('pg');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'milan_super_secret_jwt_key_2026';
const rawDbUrl = process.env.DATABASE_URL || process.env.POSTGRES_URL || '';

let pool = null;
let isPostgresReady = false;

// In-memory persistent user fallback (ensures production never crashes if DB URL is missing or local IP unreachable)
const memoryUsers = new Map();

// Seed initial demo user for instant testing
const demoPasswordHash = bcrypt.hashSync('demo123', 8);
memoryUsers.set('demo@milan.com', {
  id: 'usr_demo',
  name: 'Demo User',
  email: 'demo@milan.com',
  username: 'demouser',
  password_hash: demoPasswordHash,
  created_at: new Date()
});

if (rawDbUrl) {
  try {
    let connectionString = rawDbUrl;
    // Normalize postgresql+psycopg2 to postgresql
    if (connectionString.startsWith('postgresql+psycopg2://')) {
      connectionString = connectionString.replace('postgresql+psycopg2://', 'postgresql://');
    }

    pool = new Pool({
      connectionString,
      ssl: connectionString.includes('localhost') || connectionString.includes('127.0.0.1')
        ? false
        : { rejectUnauthorized: false },
      connectionTimeoutMillis: 4000,
      idleTimeoutMillis: 10000,
      max: 10
    });

    // Test connection & initialize schema
    pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        name VARCHAR(120) NOT NULL,
        username VARCHAR(100) UNIQUE,
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        last_login TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `).then(() => {
      console.log('✅ PostgreSQL "users" table initialized and ready!');
      isPostgresReady = true;
    }).catch(err => {
      console.warn('⚠️ PostgreSQL connection failed, running with resilient in-memory fallback:', err.message);
      isPostgresReady = false;
    });
  } catch (err) {
    console.warn('⚠️ Error initializing PostgreSQL pool:', err.message);
  }
} else {
  console.log('ℹ️ No DATABASE_URL set. Running in resilient memory mode. Add DATABASE_URL to Vercel env for persistent PostgreSQL.');
}

async function findUserByEmail(email) {
  const cleanEmail = email.trim().toLowerCase();
  if (isPostgresReady && pool) {
    try {
      const res = await pool.query('SELECT * FROM users WHERE LOWER(email) = $1 OR LOWER(username) = $1 LIMIT 1', [cleanEmail]);
      if (res.rows.length > 0) return res.rows[0];
    } catch (e) {
      console.warn('Postgres query error, falling back to memory:', e.message);
    }
  }
  return memoryUsers.get(cleanEmail) || null;
}

async function createUser({ name, email, password }) {
  const cleanEmail = email.trim().toLowerCase();
  const cleanName = name.trim();
  const username = cleanEmail.split('@')[0].replace(/[^a-z0-9_]/g, '') + '_' + Math.floor(Math.random() * 1000);
  const passwordHash = await bcrypt.hash(password, 10);

  if (isPostgresReady && pool) {
    try {
      const res = await pool.query(
        'INSERT INTO users (name, username, email, password_hash) VALUES ($1, $2, $3, $4) RETURNING id, name, username, email, created_at',
        [cleanName, username, cleanEmail, passwordHash]
      );
      const user = res.rows[0];
      // Keep memory in sync
      memoryUsers.set(cleanEmail, { ...user, password_hash: passwordHash });
      return user;
    } catch (e) {
      console.warn('Postgres insert error, falling back to memory:', e.message);
    }
  }

  // Memory Fallback
  const newUser = {
    id: 'usr_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 6),
    name: cleanName,
    username,
    email: cleanEmail,
    password_hash: passwordHash,
    created_at: new Date()
  };
  memoryUsers.set(cleanEmail, newUser);
  return { id: newUser.id, name: newUser.name, username: newUser.username, email: newUser.email, created_at: newUser.created_at };
}

async function verifyPassword(plainPassword, hash) {
  return bcrypt.compare(plainPassword, hash);
}

function generateToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, name: user.name },
    JWT_SECRET,
    { expiresIn: '30d' }
  );
}

function verifyToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (e) {
    return null;
  }
}

module.exports = {
  findUserByEmail,
  createUser,
  verifyPassword,
  generateToken,
  verifyToken,
  isPostgresReady: () => isPostgresReady
};

