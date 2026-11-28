// Login, password hashing and sessions for the admin panel.
// Passwords: PBKDF2-SHA256, 100 000 iterations (the maximum Cloudflare Workers allow).
// Sessions: random token in an HttpOnly cookie; only its SHA-256 hash is stored in D1.

import { nowIso } from './http.js';

export const SESSION_COOKIE = 'cb_admin';
const SESSION_DAYS = 7;
const PBKDF2_ITERATIONS = 100000;

const encoder = new TextEncoder();

function toBase64(bytes) {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function fromBase64(text) {
  return Uint8Array.from(atob(text), (char) => char.charCodeAt(0));
}

function toHex(buffer) {
  return [...new Uint8Array(buffer)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

function timingSafeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a[i] ^ b[i];
  return diff === 0;
}

async function pbkdf2(password, salt, iterations) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, 256);
  return new Uint8Array(bits);
}

export async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await pbkdf2(password, salt, PBKDF2_ITERATIONS);
  return `pbkdf2$${PBKDF2_ITERATIONS}$${toBase64(salt)}$${toBase64(hash)}`;
}

export async function verifyPassword(password, stored) {
  const [scheme, iterations, saltB64, hashB64] = String(stored || '').split('$');
  if (scheme !== 'pbkdf2' || !iterations || !saltB64 || !hashB64) return false;
  const actual = await pbkdf2(password, fromBase64(saltB64), Number(iterations));
  return timingSafeEqual(actual, fromBase64(hashB64));
}

export function passwordProblem(password) {
  if (typeof password !== 'string' || password.length < 10) return 'Le mot de passe doit contenir au moins 10 caractères.';
  if (password.length > 200) return 'Le mot de passe est trop long.';
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) return 'Le mot de passe doit contenir des lettres et des chiffres.';
  return null;
}

export async function sha256Hex(text) {
  return toHex(await crypto.subtle.digest('SHA-256', encoder.encode(text)));
}

function readCookie(request, name) {
  const header = request.headers.get('Cookie') || '';
  for (const part of header.split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key === name) return rest.join('=');
  }
  return null;
}

export function sessionCookie(token, maxAgeSeconds) {
  return `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAgeSeconds}`;
}

export async function createSession(db, userId) {
  const token = toHex(crypto.getRandomValues(new Uint8Array(32)));
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 3600 * 1000).toISOString();
  await db
    .prepare('INSERT INTO admin_sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)')
    .bind(await sha256Hex(token), userId, expires, nowIso())
    .run();
  // Remove expired sessions from time to time.
  await db.prepare('DELETE FROM admin_sessions WHERE expires_at < ?').bind(nowIso()).run();
  return { cookie: sessionCookie(token, SESSION_DAYS * 24 * 3600) };
}

export async function getSessionUser(request, db) {
  const token = readCookie(request, SESSION_COOKIE);
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  const tokenHash = await sha256Hex(token);
  const row = await db
    .prepare(
      'SELECT u.id, u.email, u.name, s.token_hash FROM admin_sessions s JOIN admin_users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ?'
    )
    .bind(tokenHash, nowIso())
    .first();
  return row || null;
}

export async function destroySession(request, db) {
  const token = readCookie(request, SESSION_COOKIE);
  if (token) await db.prepare('DELETE FROM admin_sessions WHERE token_hash = ?').bind(await sha256Hex(token)).run();
  return sessionCookie('', 0);
}
