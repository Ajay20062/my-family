import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import express from 'express';
import { HttpError, text } from './validate.js';

export const publicUser = (u) => ({ id: u._id, name: u.name, email: u.email });

export function verifyToken(token, secret) {
  return jwt.verify(token, secret, { algorithms: ['HS256'] }).sub;
}

export function requireAuth(db, secret) {
  return async (req, res, next) => {
    let userId;
    try {
      userId = verifyToken((req.headers.authorization || '').replace(/^Bearer /, ''), secret);
    } catch {
      throw new HttpError(401, 'Please log in');
    }
    req.user = await db.users.findOne({ _id: userId });
    if (!req.user) throw new HttpError(401, 'Please log in');
    next();
  };
}

// Allows 10 failed logins per email + IP address in 15 minutes.
function loginLimiter() {
  const failures = new Map();
  const WINDOW = 15 * 60 * 1000;
  return {
    check(key) {
      const f = failures.get(key);
      if (f && Date.now() - f.since > WINDOW) failures.delete(key);
      else if (f && f.count >= 10) throw new HttpError(429, 'Too many attempts. Try again in 15 minutes.');
    },
    fail(key) {
      const f = failures.get(key) || { count: 0, since: Date.now() };
      f.count += 1;
      failures.set(key, f);
    },
    clear: (key) => failures.delete(key),
  };
}

export function authRoutes(db, secret) {
  const router = express.Router();
  const limiter = loginLimiter();
  const session = (user) => ({
    token: jwt.sign({ sub: user._id }, secret, { expiresIn: '7d' }),
    user: publicUser(user),
  });

  router.post('/register', async (req, res) => {
    const name = text(req.body.name, 'Name', { max: 40 });
    const email = text(req.body.email, 'Email', { max: 120 }).toLowerCase();
    const password = req.body.password;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, 'Enter a valid email');
    if (typeof password !== 'string' || password.length < 8 || password.length > 72)
      throw new HttpError(400, 'Password must be 8 to 72 characters');
    if (await db.users.findOne({ email })) throw new HttpError(409, 'That email is already registered');
    const user = await db.users.insert({
      name,
      email,
      passwordHash: await bcrypt.hash(password, 10),
      familyId: null,
    });
    res.status(201).json(session(user));
  });

  router.post('/login', async (req, res) => {
    const email = text(req.body.email, 'Email', { max: 120 }).toLowerCase();
    const password = text(req.body.password, 'Password', { max: 200 }) && req.body.password;
    const key = `${req.ip}|${email}`;
    limiter.check(key);
    const user = await db.users.findOne({ email });
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      limiter.fail(key);
      throw new HttpError(401, 'Wrong email or password');
    }
    limiter.clear(key);
    res.json(session(user));
  });

  return router;
}
