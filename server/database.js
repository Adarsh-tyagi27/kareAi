const path = require('path');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const sqlite3 = require('sqlite3').verbose();

const sqliteDb = new sqlite3.Database(path.join(__dirname, 'careai.db'));

const runSql = (sql, params = []) =>
  new Promise((resolve, reject) => {
    sqliteDb.run(sql, params, function onRun(error) {
      if (error) {
        reject(error);
        return;
      }

      resolve({ lastID: this.lastID, changes: this.changes });
    });
  });

const getSql = (sql, params = []) =>
  new Promise((resolve, reject) => {
    sqliteDb.get(sql, params, (error, row) => {
      if (error) {
        reject(error);
        return;
      }

      resolve(row || null);
    });
  });

const allSql = (sql, params = []) =>
  new Promise((resolve, reject) => {
    sqliteDb.all(sql, params, (error, rows) => {
      if (error) {
        reject(error);
        return;
      }

      resolve(rows || []);
    });
  });

const hasColumn = async (tableName, columnName) => {
  const columns = await allSql(`PRAGMA table_info(${tableName})`);
  return columns.some((column) => column.name === columnName);
};

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;
const SALT_ROUNDS = 10;

const clampLimit = (limit) => {
  const parsed = Number(limit);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    return DEFAULT_LIMIT;
  }

  return Math.min(parsed, MAX_LIMIT);
};

const normalizeOffset = (offset) => {
  const parsed = Number(offset);
  if (!Number.isInteger(parsed) || parsed < 0) {
    return 0;
  }

  return parsed;
};

const getInitials = (name) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('') || 'CA';

const buildPatientId = () => `CA-${Math.floor(10000 + Math.random() * 90000)}`;

const formatMemberSince = (date) =>
  date.toLocaleDateString('en-US', {
    month: 'short',
    year: 'numeric'
  });

const createSessionToken = () => crypto.randomBytes(48).toString('hex');

// ─── Crypto Helpers ───────────────────────────────────────────────────────────
const hashToken = (token) => crypto.createHash('sha256').update(String(token)).digest('hex');

const ENCRYPTION_KEY = (() => {
  const keyHex = process.env.FIELD_ENCRYPTION_KEY;
  if (keyHex && /^[0-9a-f]{64}$/i.test(keyHex)) return Buffer.from(keyHex, 'hex');
  if (process.env.NODE_ENV === 'production') {
    console.error('[CRITICAL] FIELD_ENCRYPTION_KEY not set — TOTP secrets are unencrypted!');
  }
  return crypto.randomBytes(32); // ephemeral dev key — not persistent!
})();

const encryptField = (plaintext) => {
  if (!plaintext) return null;
  try {
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv('aes-256-gcm', ENCRYPTION_KEY, iv);
    const enc = Buffer.concat([cipher.update(String(plaintext), 'utf8'), cipher.final()]);
    return `${iv.toString('hex')}:${cipher.getAuthTag().toString('hex')}:${enc.toString('hex')}`;
  } catch (err) {
    console.error('[CRYPTO] encryptField failed:', err.message);
    return plaintext;
  }
};

const decryptField = (ciphertext) => {
  if (!ciphertext) return null;
  if (!String(ciphertext).includes(':')) return ciphertext; // legacy unencrypted value
  try {
    const [ivHex, tagHex, dataHex] = String(ciphertext).split(':');
    const decipher = crypto.createDecipheriv('aes-256-gcm', ENCRYPTION_KEY, Buffer.from(ivHex, 'hex'));
    decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
    return Buffer.concat([decipher.update(Buffer.from(dataHex, 'hex')), decipher.final()]).toString('utf8');
  } catch { return ciphertext; }
};

const toSafeUser = (userRecord) => {
  if (!userRecord) return null;
  const safeUser = { ...userRecord };
  delete safeUser.password;
  return safeUser;
};

const ensureUserProfile = async (userId) => {
  const existingProfile = await getSql('SELECT user_id FROM user_profiles WHERE user_id = ?', [userId]);

  if (existingProfile) {
    return;
  }

  await runSql(
    `INSERT INTO user_profiles (user_id, blood_type, allergies, chronic, emergency_contact)
     VALUES (?, ?, ?, ?, ?)`,
    [userId, 'Not set', 'Not set', 'Not set', 'Not set']
  );
};

const connectDB = async () => {
  await runSql('PRAGMA foreign_keys = ON');

  await runSql(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'user',
      phone TEXT NOT NULL DEFAULT '',
      emergency_contact TEXT NOT NULL DEFAULT '',
      address TEXT NOT NULL DEFAULT '',
      plan TEXT NOT NULL DEFAULT 'Premium Member',
      patient_id TEXT NOT NULL,
      member_since TEXT NOT NULL,
      avatar_initials TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await runSql(`
    CREATE TABLE IF NOT EXISTS user_sessions (
      token TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      expires_at INTEGER NOT NULL,
      ip_address TEXT,
      user_agent TEXT,
      last_active_at INTEGER,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  try {
    await runSql('ALTER TABLE user_sessions ADD COLUMN ip_address TEXT');
    await runSql('ALTER TABLE user_sessions ADD COLUMN user_agent TEXT');
    await runSql('ALTER TABLE user_sessions ADD COLUMN last_active_at INTEGER');
  } catch (_) {}

  await runSql(`
    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      action TEXT NOT NULL,
      resource TEXT,
      ip_address TEXT,
      user_agent TEXT,
      metadata TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await runSql(`
    CREATE TABLE IF NOT EXISTS email_verification_tokens (
      token TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      expires_at INTEGER NOT NULL,
      attempts INTEGER DEFAULT 0,
      max_attempts INTEGER DEFAULT 5,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  try {
    await runSql('ALTER TABLE email_verification_tokens ADD COLUMN attempts INTEGER DEFAULT 0');
    await runSql('ALTER TABLE email_verification_tokens ADD COLUMN max_attempts INTEGER DEFAULT 5');
  } catch (_) { /* columns already exist */ }

  await runSql(`
    CREATE TABLE IF NOT EXISTS login_attempts (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id    INTEGER,
      ip_address TEXT,
      attempted_at TEXT DEFAULT CURRENT_TIMESTAMP,
      success    INTEGER DEFAULT 0
    )
  `);

  await runSql(`
    CREATE TABLE IF NOT EXISTS login_2fa_challenges (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      challenge_id TEXT UNIQUE NOT NULL,
      user_id      INTEGER NOT NULL,
      created_at   TEXT DEFAULT CURRENT_TIMESTAMP,
      expires_at   INTEGER NOT NULL,
      attempts     INTEGER DEFAULT 0,
      completed    INTEGER DEFAULT 0
    )
  `);

  await runSql(`
    CREATE TABLE IF NOT EXISTS user_profiles (
      user_id INTEGER PRIMARY KEY,
      blood_type TEXT NOT NULL DEFAULT 'Not set',
      allergies TEXT NOT NULL DEFAULT 'Not set',
      chronic TEXT NOT NULL DEFAULT 'Not set',
      emergency_contact TEXT NOT NULL DEFAULT 'Not set',
      vitals_bp TEXT DEFAULT '120/80',
      vitals_hr INTEGER DEFAULT 72,
      vitals_spo2 INTEGER DEFAULT 98,
      medication_name TEXT DEFAULT '',
      medication_time TEXT DEFAULT '',
      medication_taken INTEGER DEFAULT 0,
      sos_name TEXT DEFAULT '',
      sos_phone TEXT DEFAULT '',
      sos_relationship TEXT DEFAULT '',
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  // Add SOS columns if they don't exist yet (for existing databases)
  const sosColumns = [
    { col: 'sos_name', def: "TEXT DEFAULT ''" },
    { col: 'sos_phone', def: "TEXT DEFAULT ''" },
    { col: 'sos_relationship', def: "TEXT DEFAULT ''" },
  ];
  for (const { col, def } of sosColumns) {
    try {
      await runSql(`ALTER TABLE user_profiles ADD COLUMN ${col} ${def}`);
    } catch (_) { /* column already exists */ }
  }

  await runSql(`
    CREATE TABLE IF NOT EXISTS intake_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      symptoms TEXT NOT NULL,
      tags TEXT,
      ai_result TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  await runSql(`
    CREATE TABLE IF NOT EXISTS lab_results (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      file_name TEXT,
      file_mime TEXT,
      file_data TEXT,
      extracted_data TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  await runSql(`
    CREATE TABLE IF NOT EXISTS appointments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      patient_name TEXT NOT NULL,
      doctor_name TEXT NOT NULL,
      date TEXT NOT NULL,
      time TEXT NOT NULL,
      reason TEXT NOT NULL,
      status TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  const appointmentsHasUserId = await hasColumn('appointments', 'user_id');
  if (!appointmentsHasUserId) {
    await runSql('ALTER TABLE appointments ADD COLUMN user_id INTEGER NOT NULL DEFAULT 1');
  }

  const intakeRecordsHasAiResult = await hasColumn('intake_records', 'ai_result');
  if (!intakeRecordsHasAiResult) {
    await runSql('ALTER TABLE intake_records ADD COLUMN ai_result TEXT');
  }

  const labResultsHasFileMime = await hasColumn('lab_results', 'file_mime');
  if (!labResultsHasFileMime) {
    await runSql('ALTER TABLE lab_results ADD COLUMN file_mime TEXT');
  }

  const labResultsHasFileData = await hasColumn('lab_results', 'file_data');
  if (!labResultsHasFileData) {
    await runSql('ALTER TABLE lab_results ADD COLUMN file_data TEXT');
  }

  const usersHasRole = await hasColumn('users', 'role');
  if (!usersHasRole) {
    await runSql("ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT 'user'");
  }

  const usersHasEmergencyContact = await hasColumn('users', 'emergency_contact');
  if (!usersHasEmergencyContact) {
    await runSql("ALTER TABLE users ADD COLUMN emergency_contact TEXT NOT NULL DEFAULT ''");
  }

  const profilesHasEmergencyContact = await hasColumn('user_profiles', 'emergency_contact');
  if (!profilesHasEmergencyContact) {
    await runSql("ALTER TABLE user_profiles ADD COLUMN emergency_contact TEXT NOT NULL DEFAULT 'Not set'");
  }

  const profilesHasVitalsBp = await hasColumn('user_profiles', 'vitals_bp');
  if (!profilesHasVitalsBp) {
    await runSql("ALTER TABLE user_profiles ADD COLUMN vitals_bp TEXT DEFAULT '120/80'");
  }

  const profilesHasVitalsHr = await hasColumn('user_profiles', 'vitals_hr');
  if (!profilesHasVitalsHr) {
    await runSql("ALTER TABLE user_profiles ADD COLUMN vitals_hr INTEGER DEFAULT 72");
  }

  const profilesHasVitalsSpo2 = await hasColumn('user_profiles', 'vitals_spo2');
  if (!profilesHasVitalsSpo2) {
    await runSql("ALTER TABLE user_profiles ADD COLUMN vitals_spo2 INTEGER DEFAULT 98");
  }

  const profilesHasMedicationName = await hasColumn('user_profiles', 'medication_name');
  if (!profilesHasMedicationName) {
    await runSql("ALTER TABLE user_profiles ADD COLUMN medication_name TEXT DEFAULT ''");
  }

  const profilesHasMedicationTime = await hasColumn('user_profiles', 'medication_time');
  if (!profilesHasMedicationTime) {
    await runSql("ALTER TABLE user_profiles ADD COLUMN medication_time TEXT DEFAULT ''");
  }

  const profilesHasMedicationTaken = await hasColumn('user_profiles', 'medication_taken');
  if (!profilesHasMedicationTaken) {
    await runSql("ALTER TABLE user_profiles ADD COLUMN medication_taken INTEGER DEFAULT 0");
  }

  const usersHasEmailVerified = await hasColumn('users', 'email_verified');
  if (!usersHasEmailVerified) {
    await runSql("ALTER TABLE users ADD COLUMN email_verified BOOLEAN DEFAULT 0");
  }

  try {
    await runSql('ALTER TABLE users ADD COLUMN two_factor_enabled INTEGER DEFAULT 0');
    await runSql('ALTER TABLE users ADD COLUMN two_factor_secret_encrypted TEXT');
    await runSql('ALTER TABLE users ADD COLUMN two_factor_recovery_codes_hash TEXT');
  } catch (_) {}

  await runSql("UPDATE users SET role = 'user' WHERE role IS NULL OR TRIM(role) = ''");

  // NOTE: Admin promotion is intentionally NOT done here on every boot.
  // The only way to create an admin account is via CAREAI_ADMIN_EMAIL in the
  // server .env file — matched at signup time only (see createUser).

  // Clean up any expired sessions left over from a previous run.
  await runSql('DELETE FROM user_sessions WHERE expires_at <= ?', [Date.now()]);
};

const createUser = async ({ name, email, password = '' }) => {
  const normalizedEmail = email.trim().toLowerCase();
  const normalizedName = name.trim();
  const passwordHash = password ? await bcrypt.hash(password, SALT_ROUNDS) : '';
  const adminEmail = (process.env.CAREAI_ADMIN_EMAIL || '').trim().toLowerCase();
  // Admin is ONLY granted when the signing-up email matches CAREAI_ADMIN_EMAIL.
  // The isFirstUser shortcut is intentionally removed — it is a production risk.
  const role = adminEmail && normalizedEmail === adminEmail ? 'admin' : 'user';

  const result = await runSql(
    `INSERT INTO users (name, email, password, role, patient_id, member_since, avatar_initials, email_verified)
     VALUES (?, ?, ?, ?, ?, ?, ?, 0)`,
    [
      normalizedName,
      normalizedEmail,
      passwordHash,
      role,
      buildPatientId(),
      formatMemberSince(new Date()),
      getInitials(normalizedName)
    ]
  );

  await ensureUserProfile(result.lastID);

  return getUserById(result.lastID);
};

const getUserByEmail = async (email) => {
  const row = await getSql(
    `SELECT id, name, email, password, role, phone, emergency_contact AS emergencyContact, address, plan, patient_id AS patientId, member_since AS memberSince, avatar_initials AS avatarInitials, email_verified AS emailVerified, two_factor_enabled AS twoFactorEnabled, two_factor_secret_encrypted AS twoFactorSecret, two_factor_recovery_codes_hash AS twoFactorRecovery
     FROM users
     WHERE email = ?`,
    [email.trim().toLowerCase()]
  );
  if (!row) return null;
  return { ...row, twoFactorSecret: decryptField(row.twoFactorSecret) };
};

const getUserById = async (id) => {
  const row = await getSql(
    `SELECT id, name, email, role, phone, emergency_contact AS emergencyContact, address, plan, patient_id AS patientId, member_since AS memberSince, avatar_initials AS avatarInitials, email_verified AS emailVerified, two_factor_enabled AS twoFactorEnabled, two_factor_secret_encrypted AS twoFactorSecret, two_factor_recovery_codes_hash AS twoFactorRecovery
     FROM users
     WHERE id = ?`,
    [id]
  );
  if (!row) return null;
  return { ...row, twoFactorSecret: decryptField(row.twoFactorSecret) };
};

const updateUser = async (id, { name, email, phone, emergencyContact, address }) => {
  const currentUser = await getUserById(id);

  if (!currentUser) {
    return null;
  }

  const nextName = (name ?? currentUser.name).trim();
  const nextEmail = (email ?? currentUser.email).trim().toLowerCase();
  const nextPhone = phone ?? currentUser.phone ?? '';
  const nextEmergencyContact = emergencyContact ?? currentUser.emergencyContact ?? '';
  const nextAddress = address ?? currentUser.address ?? '';

  await runSql(
    `UPDATE users
     SET name = ?, email = ?, phone = ?, emergency_contact = ?, address = ?, avatar_initials = ?
     WHERE id = ?`,
    [nextName, nextEmail, nextPhone, nextEmergencyContact, nextAddress, getInitials(nextName), id]
  );

  return getUserById(id);
};

const verifyUserLogin = async ({ email, password }) => {
  const user = await getUserByEmail(email);

  if (!user) {
    return null;
  }

  const passwordLooksHashed = typeof user.password === 'string' && user.password.startsWith('$2');
  let isMatch = false;

  if (passwordLooksHashed) {
    isMatch = await bcrypt.compare(password, user.password);
  } else {
    isMatch = user.password === password;

    if (isMatch) {
      const upgradedHash = await bcrypt.hash(password, SALT_ROUNDS);
      await runSql('UPDATE users SET password = ? WHERE id = ?', [upgradedHash, user.id]);
    }
  }

  if (!isMatch) {
    return null;
  }

  return toSafeUser(user);
};

const INACTIVITY_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes

const createSession = async (userId, ipAddress = null, userAgent = null) => {
  const token = createSessionToken();
  const expiresAt = Date.now() + 1000 * 60 * 60 * 24 * 7;
  const now = Date.now();

  // Store the hash, not the raw token — DB leak cannot be replayed
  await runSql(
    `INSERT INTO user_sessions (token, user_id, expires_at, ip_address, user_agent, last_active_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [hashToken(token), userId, expiresAt, ipAddress, userAgent, now]
  );

  return { token, expiresAt };
};

// Invalidate all sessions for a user — call on password change or account lock.
const deleteSessionsForUser = async (userId) => {
  await runSql('DELETE FROM user_sessions WHERE user_id = ?', [userId]);
};

// Remove all expired sessions — called by the hourly cron job in server.js.
const cleanExpiredSessions = async () => {
  try {
    await runSql('DELETE FROM user_sessions WHERE expires_at <= ?', [Date.now()]);
  } catch (err) {
    console.error('[DB] cleanExpiredSessions error:', err);
  }
};

const getUserBySessionToken = async (token) => {
  const tokenHash = hashToken(token);
  const session = await getSql(
    `SELECT user_id AS userId, last_active_at AS lastActiveAt
     FROM user_sessions
     WHERE token = ? AND expires_at > ?`,
    [tokenHash, Date.now()]
  );

  if (!session) return null;

  // Inactivity timeout: 30 minutes of no activity invalidates the session
  if (session.lastActiveAt && (Date.now() - session.lastActiveAt > INACTIVITY_TIMEOUT_MS)) {
    await runSql('DELETE FROM user_sessions WHERE token = ?', [tokenHash]);
    return null;
  }

  // Sliding expiry — update last_active_at on each valid request
  await runSql('UPDATE user_sessions SET last_active_at = ? WHERE token = ?', [Date.now(), tokenHash]);

  return getUserById(session.userId);
};

const createEmailVerificationToken = async (userId) => {
  await runSql('DELETE FROM email_verification_tokens WHERE user_id = ?', [userId]);

  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  const expiresAt = Date.now() + 1000 * 60 * 15; // 15 minutes

  // Store the hash — plaintext OTP is only ever sent via email, never stored
  await runSql(
    `INSERT INTO email_verification_tokens (token, user_id, expires_at)
     VALUES (?, ?, ?)`,
    [hashToken(otp), userId, expiresAt]
  );

  return otp; // Plaintext returned to caller for emailing
};

const verifyEmailToken = async (email, otp) => {
  const user = await getUserByEmail(email);
  if (!user) return { success: false, error: 'Invalid or expired OTP code.' };

  const record = await getSql(
    `SELECT token, attempts, max_attempts FROM email_verification_tokens WHERE user_id = ? AND expires_at > ?`,
    [user.id, Date.now()]
  );

  if (!record) return { success: false, error: 'Invalid or expired OTP code.' };

  if (record.attempts >= record.max_attempts) {
    return { success: false, error: 'Too many failed attempts. Please request a new code.' };
  }

  // Compare hashes — OTP is never stored plaintext
  if (record.token !== hashToken(otp)) {
    await runSql(`UPDATE email_verification_tokens SET attempts = attempts + 1 WHERE user_id = ?`, [user.id]);
    return { success: false, error: 'Invalid or expired OTP code.' };
  }

  await runSql(`UPDATE users SET email_verified = 1 WHERE id = ?`, [user.id]);
  await runSql(`DELETE FROM email_verification_tokens WHERE user_id = ?`, [user.id]);
  return { success: true };
};

const recordLoginAttempt = async (userId, ipAddress, success) => {
  await runSql(
    `INSERT INTO login_attempts (user_id, ip_address, success) VALUES (?, ?, ?)`,
    [userId, ipAddress, success ? 1 : 0]
  );
};

const getRecentFailedAttempts = async (userId, windowMinutes = 15) => {
  const windowTimeMs = Date.now() - (windowMinutes * 60 * 1000);
  const dateStr = new Date(windowTimeMs).toISOString().replace('T', ' ').substring(0, 19);

  const row = await getSql(
    `SELECT COUNT(*) as count FROM login_attempts WHERE user_id = ? AND success = 0 AND attempted_at > ?`,
    [userId, dateStr]
  );
  return row ? row.count : 0;
};

const create2faChallenge = async (userId, challengeId) => {
  const expiresAt = Date.now() + 5 * 60 * 1000; // 5 minutes
  await runSql(
    `INSERT INTO login_2fa_challenges (challenge_id, user_id, expires_at) VALUES (?, ?, ?)`,
    [challengeId, userId, expiresAt]
  );
};

const get2faChallenge = async (challengeId) => {
  return getSql(`SELECT * FROM login_2fa_challenges WHERE challenge_id = ?`, [challengeId]);
};

const complete2faChallenge = async (challengeId) => {
  await runSql(`UPDATE login_2fa_challenges SET completed = 1 WHERE challenge_id = ?`, [challengeId]);
};

const increment2faChallengeAttempts = async (challengeId) => {
  await runSql(`UPDATE login_2fa_challenges SET attempts = attempts + 1 WHERE challenge_id = ?`, [challengeId]);
};

const enable2fa = async (userId, secret, recoveryCodesHash) => {
  // Encrypt the TOTP secret before storing — DB leak cannot defeat 2FA
  await runSql(
    `UPDATE users SET two_factor_enabled = 1, two_factor_secret_encrypted = ?, two_factor_recovery_codes_hash = ? WHERE id = ?`,
    [encryptField(secret), recoveryCodesHash, userId]
  );
};

const burnRecoveryCode = async (userId, usedHash) => {
  const user = await getSql('SELECT two_factor_recovery_codes_hash FROM users WHERE id = ?', [userId]);
  if (!user?.two_factor_recovery_codes_hash) return;
  try {
    const codes = JSON.parse(user.two_factor_recovery_codes_hash);
    const remaining = codes.filter(h => h !== usedHash);
    await runSql('UPDATE users SET two_factor_recovery_codes_hash = ? WHERE id = ?', [JSON.stringify(remaining), userId]);
  } catch (_) {}
};

const disable2fa = async (userId) => {
  await runSql(
    `UPDATE users SET two_factor_enabled = 0, two_factor_secret_encrypted = NULL, two_factor_recovery_codes_hash = NULL WHERE id = ?`,
    [userId]
  );
};

const deleteSession = async (token) => {
  await runSql('DELETE FROM user_sessions WHERE token = ?', [hashToken(token)]);
};

const createAuditLog = async ({ userId, action, resource, ip, userAgent, metadata }) => {
  try {
    await runSql(
      `INSERT INTO audit_logs (user_id, action, resource, ip_address, user_agent, metadata) VALUES (?, ?, ?, ?, ?, ?)`,
      [userId || null, action, resource || null, ip || null, userAgent || null, metadata ? JSON.stringify(metadata) : null]
    );
  } catch (err) {
    console.error('[AUDIT] Failed to write audit log:', err.message);
  }
};

const getAuditLogs = async ({ page = 1, limit = 50, userId, action, from, to } = {}) => {
  const maxLimit = Math.min(Number(limit) || 50, 200);
  const offset = (Math.max(Number(page) || 1, 1) - 1) * maxLimit;
  const where = []; const params = [];
  if (userId) { where.push('user_id = ?'); params.push(userId); }
  if (action) { where.push('action = ?'); params.push(action); }
  if (from) { where.push('created_at >= ?'); params.push(from); }
  if (to) { where.push('created_at <= ?'); params.push(to); }
  const whereStr = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const [logs, countRow] = await Promise.all([
    allSql(`SELECT * FROM audit_logs ${whereStr} ORDER BY created_at DESC LIMIT ? OFFSET ?`, [...params, maxLimit, offset]),
    getSql(`SELECT COUNT(*) as total FROM audit_logs ${whereStr}`, params)
  ]);
  return { logs, total: countRow?.total || 0, page: Math.max(Number(page) || 1, 1), totalPages: Math.ceil((countRow?.total || 0) / maxLimit) };
};

const getUserSessions = async (userId) => {
  return allSql(
    `SELECT token, ip_address AS ipAddress, user_agent AS userAgent, created_at AS createdAt, last_active_at AS lastActiveAt, expires_at AS expiresAt FROM user_sessions WHERE user_id = ? AND expires_at > ? ORDER BY last_active_at DESC`,
    [userId, Date.now()]
  );
};

const revokeAllUserSessions = async (userId) => {
  await runSql('DELETE FROM user_sessions WHERE user_id = ?', [userId]);
};

const isNewDevice = async (userId, userAgent) => {
  if (!userAgent) return false;
  const existing = await getSql(`SELECT token FROM user_sessions WHERE user_id = ? AND user_agent = ? LIMIT 1`, [userId, userAgent]);
  return !existing;
};

const getAllUsersSummary = async () => {
  const [users, verified, twoFa, intakes, labs, appointments] = await Promise.all([
    getSql('SELECT COUNT(*) AS count FROM users'),
    getSql('SELECT COUNT(*) AS count FROM users WHERE email_verified = 1'),
    getSql('SELECT COUNT(*) AS count FROM users WHERE two_factor_enabled = 1'),
    getSql('SELECT COUNT(*) AS count FROM intake_records'),
    getSql('SELECT COUNT(*) AS count FROM lab_results'),
    getSql('SELECT COUNT(*) AS count FROM appointments'),
  ]);
  return { totalUsers: users?.count || 0, verifiedUsers: verified?.count || 0, twoFactorUsers: twoFa?.count || 0, totalIntakes: intakes?.count || 0, totalLabResults: labs?.count || 0, totalAppointments: appointments?.count || 0 };
};

const changePassword = async (userId, currentPassword, newPasswordHash) => {
  const user = await getSql('SELECT id, password FROM users WHERE id = ?', [userId]);
  if (!user) return { success: false, error: 'User not found.' };
  const isMatch = await bcrypt.compare(currentPassword, user.password);
  if (!isMatch) return { success: false, error: 'Current password is incorrect.' };
  await runSql('UPDATE users SET password = ? WHERE id = ?', [newPasswordHash, userId]);
  await revokeAllUserSessions(userId); // Invalidate all other sessions
  return { success: true };
};

const deleteUser = async (userId) => {
  await runSql('DELETE FROM users WHERE id = ?', [userId]);
};

const exportUserData = async (userId) => {
  const [user, profile, intakes, labs, appointments] = await Promise.all([
    getSql('SELECT id, name, email, role, patient_id, member_since, created_at FROM users WHERE id = ?', [userId]),
    getSql('SELECT * FROM user_profiles WHERE user_id = ?', [userId]),
    allSql('SELECT symptoms, tags, ai_result, created_at FROM intake_records WHERE user_id = ?', [userId]),
    allSql('SELECT file_name, file_mime, extracted_data, created_at FROM lab_results WHERE user_id = ?', [userId]),
    allSql('SELECT patient_name, doctor_name, date, time, reason, status, created_at FROM appointments WHERE user_id = ?', [userId]),
  ]);
  return { exportedAt: new Date().toISOString(), user, profile, intakes, labs, appointments };
};

const getProfile = async (userId) => {
  if (!userId) {
    return {};
  }

  await ensureUserProfile(userId);

  const row = await getSql(
    `SELECT blood_type AS bloodType, allergies, chronic, emergency_contact AS emergencyContact,
            vitals_bp AS vitalsBp, vitals_hr AS vitalsHr, vitals_spo2 AS vitalsSpo2,
            medication_name AS medicationName, medication_time AS medicationTime, medication_taken AS medicationTaken,
            sos_name AS sosName, sos_phone AS sosPhone, sos_relationship AS sosRelationship
     FROM user_profiles
     WHERE user_id = ?`,
    [userId]
  );

  return row || {};
};

const upsertProfile = async ({ userId, bloodType, allergies, chronic, emergencyContact, vitalsBp, vitalsHr, vitalsSpo2, medicationName, medicationTime, medicationTaken, sosName, sosPhone, sosRelationship }) => {
  await ensureUserProfile(userId);

  const currentProfile = await getProfile(userId);

  await runSql(
    `UPDATE user_profiles
     SET blood_type = ?, allergies = ?, chronic = ?, emergency_contact = ?,
         vitals_bp = ?, vitals_hr = ?, vitals_spo2 = ?,
         medication_name = ?, medication_time = ?, medication_taken = ?,
         sos_name = ?, sos_phone = ?, sos_relationship = ?,
         updated_at = CURRENT_TIMESTAMP
     WHERE user_id = ?`,
    [
      bloodType !== undefined ? bloodType : currentProfile.bloodType || 'Not set',
      allergies !== undefined ? allergies : currentProfile.allergies || 'Not set',
      chronic !== undefined ? chronic : currentProfile.chronic || 'Not set',
      emergencyContact !== undefined ? emergencyContact : currentProfile.emergencyContact || 'Not set',
      vitalsBp !== undefined ? vitalsBp : currentProfile.vitalsBp || '120/80',
      vitalsHr !== undefined ? vitalsHr : currentProfile.vitalsHr || 72,
      vitalsSpo2 !== undefined ? vitalsSpo2 : currentProfile.vitalsSpo2 || 98,
      medicationName !== undefined ? medicationName : currentProfile.medicationName || '',
      medicationTime !== undefined ? medicationTime : currentProfile.medicationTime || '',
      medicationTaken !== undefined ? medicationTaken : currentProfile.medicationTaken || 0,
      sosName !== undefined ? sosName : currentProfile.sosName || '',
      sosPhone !== undefined ? sosPhone : currentProfile.sosPhone || '',
      sosRelationship !== undefined ? sosRelationship : currentProfile.sosRelationship || '',
      userId
    ]
  );

  return getProfile(userId);
};

const createIntakeRecord = async ({ userId, symptoms, tags, aiResult }) => {
  const tagsStr = Array.isArray(tags) ? tags.join(',') : tags || '';
  const aiResultStr = typeof aiResult === 'string' ? aiResult : JSON.stringify(aiResult || null);
  const result = await runSql(
    `INSERT INTO intake_records (user_id, symptoms, tags, ai_result)
     VALUES (?, ?, ?, ?)`,
    [userId, symptoms, tagsStr, aiResultStr]
  );

  return {
    id: result.lastID,
    symptoms,
    tags: tagsStr,
    aiResult: aiResultStr,
    createdAt: new Date().toISOString()
  };
};

const listIntakeRecords = async (userId, limit = 5, offset = 0) => {
  const boundedLimit = clampLimit(limit);
  const boundedOffset = normalizeOffset(offset);

  return allSql(
    `SELECT id AS _id, symptoms, tags, ai_result AS aiResult, created_at AS createdAt
     FROM intake_records
     WHERE user_id = ?
     ORDER BY datetime(created_at) DESC, id DESC
     LIMIT ?
     OFFSET ?`,
    [userId, boundedLimit, boundedOffset]
  );
};

const createLabResult = async ({ userId, fileName, extractedData, fileMime, fileData }) => {
  const payload = typeof extractedData === 'string' ? extractedData : JSON.stringify(extractedData);
  const result = await runSql(
    `INSERT INTO lab_results (user_id, file_name, file_mime, file_data, extracted_data)
     VALUES (?, ?, ?, ?, ?)`,
    [userId, fileName || '', fileMime || '', fileData || '', payload]
  );

  return {
    id: result.lastID,
    fileName,
    extractedData: payload,
    createdAt: new Date().toISOString()
  };
};

const listLabResults = async (userId, limit = 5, offset = 0) => {
  const boundedLimit = clampLimit(limit);
  const boundedOffset = normalizeOffset(offset);

  return allSql(
    `SELECT id AS _id, file_name AS fileName, file_mime AS fileMime, extracted_data AS extractedData, created_at AS createdAt
     FROM lab_results
     WHERE user_id = ?
     ORDER BY datetime(created_at) DESC, id DESC
     LIMIT ?
     OFFSET ?`,
    [userId, boundedLimit, boundedOffset]
  );
};

const getLabResultById = async (userId, labId) => {
  return getSql(
    `SELECT
      id AS _id,
      user_id AS userId,
      file_name AS fileName,
      file_mime AS fileMime,
      file_data AS fileData,
      extracted_data AS extractedData,
      created_at AS createdAt
    FROM lab_results
    WHERE user_id = ? AND id = ?`,
    [userId, labId]
  );
};

const listAppointments = async (userId, limit = 100, offset = 0) => {
  const boundedLimit = clampLimit(limit);
  const boundedOffset = normalizeOffset(offset);

  return allSql(
    `SELECT
      id AS _id,
      user_id AS userId,
      patient_name AS patientName,
      doctor_name AS doctorName,
      date,
      time,
      reason,
      status,
      created_at AS createdAt
    FROM appointments
    WHERE user_id = ?
    ORDER BY datetime(created_at) DESC, id DESC
    LIMIT ?
    OFFSET ?`,
    [userId, boundedLimit, boundedOffset]
  );
};

const createAppointmentRecord = async ({ userId, patientName, doctorName, date, time, reason, status }) => {
  const normalizedStatus = status || 'Scheduled';
  const result = await runSql(
    `INSERT INTO appointments (user_id, patient_name, doctor_name, date, time, reason, status)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      userId,
      patientName,
        doctorName || 'Unassigned Doctor',
        date,
        time || 'TBD',
        reason,
        normalizedStatus
      ]
    );
  
  return {
    _id: result.lastID,
    userId,
    patientName,
      doctorName: doctorName || 'Unassigned Doctor',
      date,
      time: time || 'TBD',
      reason,
      status: normalizedStatus,
      createdAt: new Date().toISOString()
    };
  };

const getUserStorageSummary = async (userId) => {
  const [intakes, labs, appointments] = await Promise.all([
    getSql('SELECT COUNT(*) AS count FROM intake_records WHERE user_id = ?', [userId]),
    getSql('SELECT COUNT(*) AS count FROM lab_results WHERE user_id = ?', [userId]),
    getSql('SELECT COUNT(*) AS count FROM appointments WHERE user_id = ?', [userId])
  ]);

  return {
    intakeCount: intakes?.count || 0,
    labsCount: labs?.count || 0,
    appointmentsCount: appointments?.count || 0
  };
};

module.exports = {
  connectDB,
  createUser,
  getUserById,
  getUserByEmail,
  updateUser,
  verifyUserLogin,
  createSession,
  getUserBySessionToken,
  deleteSession,
  deleteSessionsForUser,
  cleanExpiredSessions,
  createAuditLog,
  getAuditLogs,
  getUserSessions,
  revokeAllUserSessions,
  isNewDevice,
  getAllUsersSummary,
  changePassword,
  deleteUser,
  exportUserData,
  burnRecoveryCode,
  createEmailVerificationToken,
  verifyEmailToken,
  recordLoginAttempt,
  getRecentFailedAttempts,
  create2faChallenge,
  get2faChallenge,
  complete2faChallenge,
  increment2faChallengeAttempts,
  enable2fa,
  disable2fa,
  getProfile,
  upsertProfile,
  createIntakeRecord,
  listIntakeRecords,
  createLabResult,
  listLabResults,
  getLabResultById,
  listAppointments,
  createAppointmentRecord,
  getUserStorageSummary
};
