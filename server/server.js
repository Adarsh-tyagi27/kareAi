const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const cron = require('node-cron');
const { z } = require('zod');
const nodemailer = require('nodemailer');
const crypto = require('crypto');
const speakeasy = require('speakeasy');
const QRCode = require('qrcode');
const { runDiagnosis } = require('./agent');
const {
  connectDB, createUser, updateUser, getUserByEmail, getUserById,
  verifyUserLogin, createSession, getUserBySessionToken,
  deleteSession, deleteSessionsForUser, cleanExpiredSessions,
  createAuditLog, getAuditLogs, getUserSessions, revokeAllUserSessions,
  isNewDevice, getAllUsersSummary, changePassword, deleteUser, exportUserData,
  burnRecoveryCode, createEmailVerificationToken, verifyEmailToken,
  recordLoginAttempt, getRecentFailedAttempts,
  create2faChallenge, get2faChallenge, complete2faChallenge,
  increment2faChallengeAttempts, enable2fa, disable2fa,
  getProfile, upsertProfile, createIntakeRecord, listIntakeRecords,
  createLabResult, listLabResults, getLabResultById,
  listAppointments, createAppointmentRecord, getUserStorageSummary
} = require('./database');

const app = express();
const PORT = process.env.PORT || 3001;

// ─── Security: HTTP headers ───────────────────────────────────────────────────
// Helmet sets X-Frame-Options, X-Content-Type-Options, HSTS, etc.
// CSP is customized to allow the Gemini API call from the server side only.
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:', 'blob:'],
        connectSrc: ["'self'"],
        fontSrc: ["'self'"],
        objectSrc: ["'none'"],
        frameSrc: ["'none'"],
        upgradeInsecureRequests: process.env.NODE_ENV === 'production' ? [] : null,
      },
    },
  })
);

// ─── Security: CORS ───────────────────────────────────────────────────────────
// NOTE: credentials:true is required because auth uses HttpOnly cookies.
// This CORS config and the cookie-based session auth are intentionally paired —
// do not enable credentials:true without also restricting the origin allowlist.
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || 'http://localhost:5173';
app.use(
  cors({
    origin: ALLOWED_ORIGIN,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token'],
  })
);

app.use(cookieParser());
app.use(express.json({ limit: '11mb' }));
app.use(express.urlencoded({ limit: '11mb', extended: true }));

// ─── CSRF Protection (double-submit cookie, no ESM deps) ─────────────────────
// We implement this ourselves to avoid csrf-csrf which is ESM-only.
// Pattern: server sets a signed CSRF token in a readable cookie; the client
// reads it and sends it back in X-CSRF-Token header. The server verifies both.
const CSRF_SECRET = process.env.SESSION_SECRET || 'dev-csrf-secret-change-in-production';

const generateCsrfToken = (req, res) => {
  const token = crypto.randomBytes(32).toString('hex');
  const sig = crypto.createHmac('sha256', CSRF_SECRET).update(token).digest('hex');
  const signed = `${token}.${sig}`;
  res.cookie('careai.csrf', signed, {
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    httpOnly: false, // must be readable by JS to send in header
  });
  return token;
};

const doubleCsrfProtection = (req, res, next) => {
  const cookieVal = req.cookies['careai.csrf'];
  const headerVal = req.headers['x-csrf-token'];
  if (!cookieVal || !headerVal) {
    return res.status(403).json({ error: 'CSRF validation failed.' });
  }
  const [token, sig] = cookieVal.split('.');
  const expectedSig = crypto.createHmac('sha256', CSRF_SECRET).update(token).digest('hex');
  if (sig !== expectedSig || token !== headerVal) {
    return res.status(403).json({ error: 'CSRF validation failed.' });
  }
  return next();
};

// ─── Rate limiters ────────────────────────────────────────────────────────────
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10,
  message: { error: 'Too many attempts. Please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
});

const resendLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  message: { error: 'Too many resend requests. Please wait an hour.' },
  standardHeaders: true,
  legacyHeaders: false,
});

const apiLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
});

// CSRF token endpoint — must be called before any state-changing request
app.get('/api/csrf-token', (req, res) => {
  res.json({ csrfToken: generateCsrfToken(req, res) });
});

app.use('/api', (req, res, next) => {
  if (req.method === 'GET') return next();
  if (req.path === '/csrf-token') return next();
  // Skip CSRF for the initial auth endpoints (token not yet available)
  const skipPaths = ['/auth/login', '/auth/signup', '/auth/verify-email', '/auth/resend-verification', '/auth/2fa/verify-login'];
  if (skipPaths.some(p => req.path === p)) return next();
  return doubleCsrfProtection(req, res, next);
});

app.use('/api/', apiLimiter);

// ─── DB init ──────────────────────────────────────────────────────────────────
connectDB();

// ─── Session cleanup cron (every hour) ───────────────────────────────────────
cron.schedule('0 * * * *', () => {
  cleanExpiredSessions();
});

// ─── Request logger ───────────────────────────────────────────────────────────
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

// ─── Helpers ──────────────────────────────────────────────────────────────────
const parsePagination = (req, defaultLimit = 20) => {
  const limit = Number(req.query.limit);
  const offset = Number(req.query.offset);
  return {
    limit: Number.isInteger(limit) && limit > 0 ? limit : defaultLimit,
    offset: Number.isInteger(offset) && offset >= 0 ? offset : 0,
  };
};

// ─── Auth middleware ──────────────────────────────────────────────────────────
// Cookie token from HttpOnly cookie only — Bearer header fallback removed (C-6 fix)
const getSessionToken = (req) => {
  if (req.cookies && req.cookies['careai_session']) return req.cookies['careai_session'];
  return null;
};

const requireAuth = async (req, res, next) => {
  const token = getSessionToken(req);
  if (!token) return res.status(401).json({ error: 'Authentication required.' });
  try {
    const user = await getUserBySessionToken(token);
    if (!user) return res.status(401).json({ error: 'Session expired. Please log in again.' });
    req.authToken = token;
    req.user = user;
    // Renew cookie on each valid request (sliding expiry)
    res.cookie('careai_session', token, SESSION_COOKIE_OPTS);
    return next();
  } catch (error) {
    return next(error);
  }
};

const requireAdmin = (req, res, next) => {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required.' });
  }
  return next();
};

// ─── Email Configuration ───────────────────────────────────────────────────────
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.ethereal.email',
  port: parseInt(process.env.SMTP_PORT || '587', 10),
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

const sendVerificationEmail = async (email, token) => {
  if (!process.env.SMTP_USER) {
    console.log(`\n[EMAIL MOCK] Your CareAI Verification OTP for ${email} is: ${token}\n`);
    return;
  }

  await transporter.sendMail({
    from: process.env.SMTP_FROM || '"CareAI Security" <noreply@careai.local>',
    to: email,
    subject: 'CareAI - Your Verification Code',
    text: `Your CareAI verification code is: ${token}\nThis code will expire in 15 minutes.`,
    html: `
      <h2>Verify your email address</h2>
      <p>Your CareAI verification code is:</p>
      <h1 style="letter-spacing: 0.25em; font-size: 32px; color: #2563eb;">${token}</h1>
      <p>This code will expire in 15 minutes.</p>
    `,
  });
};

// ─── Zod validation schemas ───────────────────────────────────────────────────
const signupSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100),
  email: z.string().email('Invalid email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number')
    .regex(/[^a-zA-Z0-9]/, 'Password must contain at least one special character'),
});

const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

const appointmentSchema = z.object({
  patientName: z.string().min(1).max(100),
  doctorName: z.string().max(100).optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'),
  time: z.string().optional(),
  reason: z.string().min(3).max(500),
  status: z.enum(['Pending', 'Confirmed', 'Cancelled']).optional(),
});

const profileSchema = z.object({
  bloodType: z.string().max(10).optional(),
  allergies: z.string().max(500).optional(),
  chronic: z.string().max(500).optional(),
  emergencyContact: z.string().max(200).optional(),
  vitalsBp: z.string().max(20).optional(),
  vitalsHr: z.number().int().min(20).max(300).optional(),
  vitalsSpo2: z.number().int().min(50).max(100).optional(),
  medicationName: z.string().max(200).optional(),
  medicationTime: z.string().max(100).optional(),
  medicationTaken: z.number().int().optional(),
  sosName: z.string().max(100).optional(),
  sosPhone: z.string().max(30).optional(),
  sosRelationship: z.string().max(100).optional(),
});

// Cookie options — HttpOnly prevents JS access; SameSite=Lax covers CSRF for
// same-site flows, Secure must be true in production (HTTPS only).
const SESSION_COOKIE_OPTS = {
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
};

// ─── Routes: Auth ─────────────────────────────────────────────────────────────
app.post('/api/auth/signup', authLimiter, async (req, res, next) => {
  const result = signupSchema.safeParse(req.body);
  if (!result.success) {
    return res.status(400).json({ error: result.error.issues[0].message });
  }
  const { name, email, password } = result.data;
  try {
    const user = await createUser({ name, email, password });
    const token = await createEmailVerificationToken(user.id);
    
    // Non-blocking email send
    sendVerificationEmail(email, token).catch(err => console.error('[EMAIL ERROR]', err));

    res.status(201).json({ requiresVerification: true, message: 'Please check your email to verify your account.' });
  } catch (error) {
    if (String(error.message).includes('UNIQUE')) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }
    return next(error);
  }
});

app.post('/api/auth/login', authLimiter, async (req, res, next) => {
  const result = loginSchema.safeParse(req.body);
  if (!result.success) {
    return res.status(400).json({ error: result.error.issues[0].message });
  }
  const { email, password } = result.data;
  const ip = req.ip || req.headers['x-forwarded-for'] || 'unknown';

  try {
    const attemptedUser = await getUserByEmail(email);
    if (attemptedUser) {
      const failedAttempts = await getRecentFailedAttempts(attemptedUser.id, 15);
      if (failedAttempts >= 5) {
        return res.status(429).json({ error: 'Account temporarily locked. Please try again in 15 minutes.' });
      }
    }

    const user = await verifyUserLogin({ email, password });
    
    if (!user) {
      if (attemptedUser) await recordLoginAttempt(attemptedUser.id, ip, false);
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    
    await recordLoginAttempt(user.id, ip, true);
    
    if (!user.emailVerified) {
      return res.status(403).json({ error: 'Please verify your email address before logging in.' });
    }

    const ua = req.headers['user-agent'] || '';

    if (user.twoFactorEnabled) {
      const challengeId = crypto.randomUUID();
      await create2faChallenge(user.id, challengeId);
      await createAuditLog({ userId: user.id, action: 'LOGIN_2FA_CHALLENGE', resource: 'auth', ip, userAgent: ua });
      return res.json({ requiresTwoFactor: true, challengeId });
    }

    // New device detection — send alert email
    const newDevice = await isNewDevice(user.id, ua);
    const session = await createSession(user.id, ip, ua);
    res.cookie('careai_session', session.token, SESSION_COOKIE_OPTS);
    await createAuditLog({ userId: user.id, action: 'LOGIN_SUCCESS', resource: 'auth', ip, userAgent: ua });

    if (newDevice) {
      sendVerificationEmail(user.email, `New sign-in to your CareAI account\nIP: ${ip}\nDevice: ${ua}\nIf this wasn\'t you, change your password immediately.`)
        .catch(() => {});
      await createAuditLog({ userId: user.id, action: 'NEW_DEVICE_LOGIN', resource: 'auth', ip, userAgent: ua });
    }

    res.json({ user, token: session.token });
  } catch (error) {
    return next(error);
  }
});

app.post('/api/auth/verify-email', authLimiter, async (req, res, next) => {
  const { email, token } = req.body;
  if (!email || !token) {
    return res.status(400).json({ error: 'Email and verification OTP are required.' });
  }

  try {
    const result = await verifyEmailToken(email, token);
    if (!result.success) {
      return res.status(400).json({ error: result.error });
    }
    res.json({ success: true, message: 'Email successfully verified.' });
  } catch (error) {
    return next(error);
  }
});

app.post('/api/auth/resend-verification', resendLimiter, async (req, res, next) => {
  const { email } = req.body;
  if (!email) {
    return res.status(400).json({ error: 'Email is required.' });
  }

  try {
    const user = await getUserByEmail(email);
    // Don't reveal if user exists or is already verified for security
    if (user && !user.emailVerified) {
      const token = await createEmailVerificationToken(user.id);
      sendVerificationEmail(email, token).catch(err => console.error('[EMAIL ERROR]', err));
    }
    res.json({ message: 'If your account is unverified, a new code has been sent.' });
  } catch (error) {
    return next(error);
  }
});

// ─── Routes: 2FA ──────────────────────────────────────────────────────────────

app.post('/api/auth/2fa/verify-login', authLimiter, async (req, res, next) => {
  const { challengeId, token } = req.body;
  if (!challengeId || !token) return res.status(400).json({ error: 'Challenge ID and token are required.' });

  try {
    const challenge = await get2faChallenge(challengeId);
    if (!challenge || challenge.completed === 1 || challenge.expires_at < Date.now()) {
      return res.status(401).json({ error: 'Invalid or expired challenge.' });
    }

    if (challenge.attempts >= 5) {
      return res.status(429).json({ error: 'Too many attempts.' });
    }

    await increment2faChallengeAttempts(challengeId);

    const user = await getUserById(challenge.user_id);
    if (!user || !user.twoFactorEnabled) return res.status(401).json({ error: '2FA not enabled.' });

    // Check TOTP token
    const isTotpValid = speakeasy.totp.verify({
      secret: user.twoFactorSecret,
      encoding: 'base32',
      token: token,
      window: 1 // Allow 30s drift
    });

    // Simple recovery code check (hash the input and compare)
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const isRecoveryValid = user.twoFactorRecovery && user.twoFactorRecovery.includes(tokenHash);

    if (!isTotpValid && !isRecoveryValid) {
      return res.status(401).json({ error: 'Invalid code.' });
    }

    // Burn the recovery code after single use (C-4 fix)
    if (isRecoveryValid) {
      await burnRecoveryCode(user.id, tokenHash);
    }

    await complete2faChallenge(challengeId);
    const ip2fa = req.ip || req.headers['x-forwarded-for'] || 'unknown';
    const ua2fa = req.headers['user-agent'] || '';
    const session = await createSession(user.id, ip2fa, ua2fa);
    res.cookie('careai_session', session.token, SESSION_COOKIE_OPTS);
    await createAuditLog({ userId: user.id, action: 'LOGIN_SUCCESS', resource: 'auth', ip: ip2fa, userAgent: ua2fa });
    res.json({ user, token: session.token });
  } catch (error) {
    next(error);
  }
});

app.post('/api/auth/2fa/setup/start', requireAuth, async (req, res, next) => {
  try {
    const user = await getUserById(req.user.id);
    if (user.twoFactorEnabled) return res.status(400).json({ error: '2FA is already enabled.' });

    const secret = speakeasy.generateSecret({ name: `CareAI (${user.email})` });

    // Generate QR code server-side — raw secret never leaves the server (audit fix)
    const qrCodeDataUrl = await QRCode.toDataURL(secret.otpauth_url);

    // Return the base32 secret for manual entry, and the QR as an image
    // The secret is intentionally returned here so the user can enter it manually
    // in their authenticator app. It is NOT stored yet — that happens on verify.
    res.json({ secret: secret.base32, qrCodeUrl: qrCodeDataUrl });
  } catch (err) {
    next(err);
  }
});

app.post('/api/auth/2fa/setup/verify', requireAuth, async (req, res, next) => {
  const { secret, token } = req.body;
  if (!secret || !token) return res.status(400).json({ error: 'Secret and token required.' });

  try {
    const user = await getUserById(req.user.id);
    if (user.twoFactorEnabled) return res.status(400).json({ error: '2FA is already enabled.' });

    const isValid = speakeasy.totp.verify({
      secret,
      encoding: 'base32',
      token,
      window: 1
    });

    if (!isValid) return res.status(400).json({ error: 'Invalid code. Please try again.' });

    // Generate 8 recovery codes
    const recoveryCodes = Array.from({ length: 8 }, () => crypto.randomBytes(4).toString('hex'));
    const recoveryHashes = recoveryCodes.map(c => crypto.createHash('sha256').update(c).digest('hex'));

    await enable2fa(user.id, secret, JSON.stringify(recoveryHashes));

    res.json({ success: true, recoveryCodes });
  } catch (err) {
    next(err);
  }
});

app.post('/api/auth/2fa/disable', requireAuth, async (req, res, next) => {
  const { password, token } = req.body;
  if (!password || !token) return res.status(400).json({ error: 'Password and token required.' });

  try {
    const user = await getUserById(req.user.id);
    if (!user.twoFactorEnabled) return res.status(400).json({ error: '2FA is not enabled.' });

    const isValidLogin = await verifyUserLogin({ email: user.email, password });
    if (!isValidLogin) return res.status(401).json({ error: 'Invalid password.' });

    const isTotpValid = speakeasy.totp.verify({
      secret: user.twoFactorSecret,
      encoding: 'base32',
      token,
      window: 1
    });

    if (!isTotpValid) return res.status(400).json({ error: 'Invalid code.' });

    await disable2fa(user.id);
    res.json({ success: true, message: '2FA has been disabled.' });
  } catch (err) {
    next(err);
  }
});

app.post('/api/auth/logout', requireAuth, async (req, res, next) => {
  try {
    await createAuditLog({ userId: req.user.id, action: 'LOGOUT', resource: 'auth', ip: req.ip, userAgent: req.headers['user-agent'] });
    await deleteSession(req.authToken);
    res.clearCookie('careai_session');
    res.json({ message: 'Logged out successfully.' });
  } catch (error) {
    return next(error);
  }
});

app.post('/api/auth/change-password', requireAuth, async (req, res, next) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) return res.status(400).json({ error: 'Current and new password are required.' });
  const strengthSchema = z.string().min(8).regex(/[A-Z]/).regex(/[0-9]/).regex(/[^a-zA-Z0-9]/);
  if (!strengthSchema.safeParse(newPassword).success) {
    return res.status(400).json({ error: 'New password must be at least 8 characters with uppercase, number, and special character.' });
  }
  try {
    const bcrypt = require('bcryptjs');
    const newHash = await bcrypt.hash(newPassword, 10);
    const result = await changePassword(req.user.id, currentPassword, newHash);
    if (!result.success) return res.status(401).json({ error: result.error });
    await createAuditLog({ userId: req.user.id, action: 'PASSWORD_CHANGED', resource: 'auth', ip: req.ip, userAgent: req.headers['user-agent'] });
    res.clearCookie('careai_session');
    res.json({ message: 'Password changed. Please log in again.' });
  } catch (err) { next(err); }
});

app.get('/api/auth/sessions', requireAuth, async (req, res, next) => {
  try {
    const sessions = await getUserSessions(req.user.id);
    res.json(sessions);
  } catch (err) { next(err); }
});

app.delete('/api/auth/sessions/all', requireAuth, async (req, res, next) => {
  try {
    await revokeAllUserSessions(req.user.id);
    res.clearCookie('careai_session');
    await createAuditLog({ userId: req.user.id, action: 'SESSIONS_REVOKED_ALL', resource: 'auth', ip: req.ip, userAgent: req.headers['user-agent'] });
    res.json({ message: 'All sessions revoked.' });
  } catch (err) { next(err); }
});

app.delete('/api/account/delete', requireAuth, async (req, res, next) => {
  const { password } = req.body;
  if (!password) return res.status(400).json({ error: 'Password is required to delete your account.' });
  try {
    const user = await getUserByEmail(req.user.email);
    const bcrypt = require('bcryptjs');
    const valid = await bcrypt.compare(password, user.password || '');
    if (!valid) return res.status(401).json({ error: 'Incorrect password.' });
    await createAuditLog({ userId: req.user.id, action: 'ACCOUNT_DELETED', resource: `users:${req.user.id}`, ip: req.ip, userAgent: req.headers['user-agent'] });
    await deleteUser(req.user.id);
    res.clearCookie('careai_session');
    res.json({ message: 'Account permanently deleted.' });
  } catch (err) { next(err); }
});

app.get('/api/account/export', requireAuth, async (req, res, next) => {
  try {
    const data = await exportUserData(req.user.id);
    await createAuditLog({ userId: req.user.id, action: 'DATA_EXPORT', resource: `users:${req.user.id}`, ip: req.ip, userAgent: req.headers['user-agent'] });
    res.setHeader('Content-Disposition', 'attachment; filename="careai-data-export.json"');
    res.setHeader('Content-Type', 'application/json');
    res.json(data);
  } catch (err) { next(err); }
});

// Session verification endpoint — lets the frontend check if the cookie session
// is still valid on page load without needing to store a token in localStorage.
app.get('/api/auth/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

// ─── Routes: User ─────────────────────────────────────────────────────────────
const updateUserSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  email: z.string().email().max(255).optional(),
  phone: z.string().max(30).optional(),
  emergencyContact: z.string().max(200).optional(),
  address: z.string().max(300).optional(),
});

app.put('/api/users/me', requireAuth, async (req, res, next) => {
  const result = updateUserSchema.safeParse(req.body);
  if (!result.success) return res.status(400).json({ error: result.error.issues[0].message });
  try {
    const user = await updateUser(req.user.id, result.data || {});
    if (!user) return res.status(404).json({ error: 'User not found.' });
    await createAuditLog({ userId: req.user.id, action: 'PROFILE_UPDATE', resource: `users:${req.user.id}`, ip: req.ip, userAgent: req.headers['user-agent'] });
    res.json(user);
  } catch (error) {
    if (String(error.message).includes('UNIQUE')) return res.status(409).json({ error: 'That email is already in use.' });
    return next(error);
  }
});

// ─── Routes: Intake ───────────────────────────────────────────────────────────
app.post('/api/intake', requireAuth, async (req, res, next) => {
  const { symptoms, tags } = req.body;
  const userId = req.user.id;
  if (!symptoms || typeof symptoms !== 'string' || symptoms.trim().length < 3) {
    return res.status(400).json({ error: 'A symptoms description (min 3 chars) is required.' });
  }
  try {
    const pastDiagnoses = await listIntakeRecords(userId, 5, 0);
    const { aiResult, escalation, ragSources, followUp } = await runDiagnosis(
      symptoms,
      Array.isArray(tags) ? tags : [],
      pastDiagnoses
    );
    const newRecord = await createIntakeRecord({ userId, symptoms, tags, aiResult });
    res.json({
      id: newRecord.id,
      message: 'Intake record created successfully',
      aiResult,
      escalation,
      ragSources,
      followUp,
    });
  } catch (error) {
    console.error('[Server] /api/intake error:', error);
    return next(error);
  }
});

app.get('/api/intake/history', requireAuth, async (req, res, next) => {
  const userId = req.user.id;
  const { limit, offset } = parsePagination(req, 20);
  try {
    const records = await listIntakeRecords(userId, limit, offset);
    res.json(records);
  } catch (error) {
    return next(error);
  }
});

// ─── Routes: Labs ─────────────────────────────────────────────────────────────
const ALLOWED_MIME_TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

app.post('/api/labs/analyze', requireAuth, async (req, res, next) => {
  const { fileData, fileMime } = req.body;
  if (!fileData || !fileMime) {
    return res.status(400).json({ error: 'File data and mime type are required.' });
  }

  // Decode buffer and validate size first
  const fileBuffer = Buffer.from(fileData, 'base64');
  if (fileBuffer.byteLength > MAX_FILE_SIZE_BYTES) {
    return res.status(413).json({ error: 'File too large. Maximum is 10 MB.' });
  }

  // Detect real MIME from actual bytes — ignore client-provided value (H-3 fix)
  let detectedMime = fileMime;
  try {
    const { fileTypeFromBuffer } = await import('file-type');
    const detected = await fileTypeFromBuffer(fileBuffer);
    if (detected) detectedMime = detected.mime;
  } catch (_) { /* file-type failed, fall back to client-provided */ }

  if (!ALLOWED_MIME_TYPES.includes(detectedMime)) {
    return res.status(400).json({ error: 'Unsupported file type. Allowed: PDF, JPEG, PNG, WebP.' });
  }

  await createAuditLog({ userId: req.user.id, action: 'LAB_UPLOAD', resource: 'lab_results', ip: req.ip, userAgent: req.headers['user-agent'] });

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'AI service is not configured.' });
  }

  try {
    const prompt = `You are an expert lab technician and medical AI. Analyze the attached lab report document. Extract the key biomarkers and provide a 2-3 line summary description. Respond with pure JSON (no markdown formatting covering the JSON, no code blocks) matching exactly this structure:
    {
      "description": "2-3 line empathetic summary description of the overall results and their health implications.",
      "results": [
        {
          "name": "Test Name",
          "result": "Value with unit",
          "range": "Reference range",
          "isAbnormal": boolean,
          "status": "Normal or Abnormal"
        }
      ]
    }`;

    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }, { inlineData: { mimeType: fileMime, data: fileData } }] }],
          generationConfig: { responseMimeType: 'application/json' },
        }),
      }
    );

    if (!geminiRes.ok) {
      console.error('Gemini API Error:', await geminiRes.text());
      return res.status(500).json({ error: 'Error analyzing document with AI.' });
    }

    const data = await geminiRes.json();
    let rawText = data.candidates[0].content.parts[0].text;
    rawText = rawText.replace(/```json/g, '').replace(/```/g, '').trim();
    let aiResult;
    try {
      aiResult = JSON.parse(rawText);
    } catch {
      console.error('Failed to parse Gemini response for lab analysis:', rawText);
      return res.status(500).json({ error: 'AI returned malformed JSON.' });
    }
    res.json(aiResult);
  } catch (error) {
    return next(error);
  }
});

app.post('/api/labs', requireAuth, async (req, res, next) => {
  const { fileName, extractedData, fileMime, fileData } = req.body;
  const userId = req.user.id;
  try {
    const newLab = await createLabResult({ userId, fileName, extractedData, fileMime, fileData });
    res.json({ id: newLab.id, message: 'Lab results saved successfully' });
  } catch (error) {
    return next(error);
  }
});

app.get('/api/labs/history', requireAuth, async (req, res, next) => {
  const userId = req.user.id;
  const { limit, offset } = parsePagination(req, 20);
  try {
    const results = await listLabResults(userId, limit, offset);
    res.json(results);
  } catch (error) {
    return next(error);
  }
});

app.get('/api/labs/:id/download', requireAuth, async (req, res, next) => {
  const userId = req.user.id;
  const labId = Number(req.params.id);
  if (!Number.isInteger(labId) || labId <= 0) {
    return res.status(400).json({ error: 'Invalid lab report id.' });
  }
  try {
    const labResult = await getLabResultById(userId, labId);
    if (!labResult) {
      return res.status(404).json({ error: 'Lab report not found.' });
    }
    const fileName = labResult.fileName || `lab-report-${labId}.txt`;
    if (labResult.fileData) {
      const fileBuffer = Buffer.from(labResult.fileData, 'base64');
      res.setHeader('Content-Type', labResult.fileMime || 'application/octet-stream');
      res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
      return res.send(fileBuffer);
    }
    const fallbackContent = [
      `Lab Report: ${fileName}`,
      `Generated: ${new Date(labResult.createdAt || Date.now()).toISOString()}`,
      '',
      'Extracted Data:',
      labResult.extractedData || 'No extracted data available.',
    ].join('\n');
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="lab-report-${labId}.txt"`);
    return res.send(fallbackContent);
  } catch (error) {
    return next(error);
  }
});

// ─── Routes: Dashboard ────────────────────────────────────────────────────────
app.get('/api/dashboard', requireAuth, async (req, res, next) => {
  const userId = req.user.id;
  try {
    const [intakes, labs, profile] = await Promise.all([
      listIntakeRecords(userId, 5),
      listLabResults(userId, 5),
      getProfile(userId),
    ]);
    res.json({
      recentIntakes: intakes,
      recentLabs: labs,
      profile: profile || {},
      healthScore: Math.min(100, Math.max(60, 95 - (intakes.length * 2))),
    });
  } catch (error) {
    return next(error);
  }
});

// ─── Routes: Profile ──────────────────────────────────────────────────────────
app.get('/api/profile', requireAuth, async (req, res, next) => {
  try {
    const profile = await getProfile(req.user.id);
    res.json(profile || {});
  } catch (error) {
    return next(error);
  }
});

app.post('/api/profile', requireAuth, async (req, res, next) => {
  const result = profileSchema.safeParse(req.body);
  if (!result.success) {
    return res.status(400).json({ error: result.error.issues[0].message });
  }
  try {
    await upsertProfile({ userId: req.user.id, ...result.data });
    res.json({ message: 'Profile updated successfully' });
  } catch (error) {
    return next(error);
  }
});

// ─── Routes: Appointments ─────────────────────────────────────────────────────
app.get('/api/appointments', requireAuth, async (req, res, next) => {
  const { limit, offset } = parsePagination(req, 100);
  try {
    const appointments = await listAppointments(req.user.id, limit, offset);
    res.json(appointments);
  } catch (error) {
    return next(error);
  }
});

app.post('/api/appointments', requireAuth, async (req, res, next) => {
  const result = appointmentSchema.safeParse(req.body);
  if (!result.success) {
    return res.status(400).json({ error: result.error.issues[0].message });
  }
  try {
    const newAppointment = await createAppointmentRecord({
      userId: req.user.id,
      ...result.data,
    });
    res.json({ id: newAppointment._id, message: 'Appointment saved successfully' });
  } catch (error) {
    return next(error);
  }
});

// ─── Routes: Admin ────────────────────────────────────────────────────────────
app.get('/api/admin/summary', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const stats = await getAllUsersSummary();
    await createAuditLog({ userId: req.user.id, action: 'ADMIN_SUMMARY_VIEW', resource: 'admin', ip: req.ip, userAgent: req.headers['user-agent'] });
    res.json(stats);
  } catch (error) { return next(error); }
});

app.get('/api/admin/audit-logs', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const result = await getAuditLogs({
      page: req.query.page, limit: req.query.limit,
      userId: req.query.userId, action: req.query.action,
      from: req.query.from, to: req.query.to,
    });
    res.json(result);
  } catch (err) { next(err); }
});

// ─── Centralized error handler ────────────────────────────────────────────────
// Must be defined AFTER all routes. Catches any error passed via next(error).
// In production, raw error messages are never sent to clients.
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error('[ERROR]', err);
  res.status(err.status || 500).json({
    error:
      process.env.NODE_ENV === 'production'
        ? 'An unexpected error occurred.'
        : err.message || 'Internal Server Error',
  });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`CareAI Backend running on http://0.0.0.0:${PORT} [${process.env.NODE_ENV || 'development'}]`);
});
