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

const toSafeUser = (userRecord) => {
  if (!userRecord) {
    return null;
  }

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
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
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
    CREATE TABLE IF NOT EXISTS otp_codes (
      email TEXT PRIMARY KEY,
      code TEXT NOT NULL,
      expires_at INTEGER NOT NULL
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

  await runSql("UPDATE users SET role = 'user' WHERE role IS NULL OR TRIM(role) = ''");

  const adminCountRow = await getSql("SELECT COUNT(*) AS count FROM users WHERE role = 'admin'");
  if ((adminCountRow?.count || 0) === 0) {
    await runSql("UPDATE users SET role = 'admin' WHERE id = (SELECT id FROM users ORDER BY id ASC LIMIT 1)");
  }

  await runSql('DELETE FROM user_sessions WHERE expires_at <= ?', [Date.now()]);
};

const createUser = async ({ name, email, password = '' }) => {
  const normalizedEmail = email.trim().toLowerCase();
  const normalizedName = name.trim();
  const passwordHash = password ? await bcrypt.hash(password, SALT_ROUNDS) : '';
  const adminEmail = (process.env.CAREAI_ADMIN_EMAIL || '').trim().toLowerCase();
  const usersCountRow = await getSql('SELECT COUNT(*) AS count FROM users');
  const isFirstUser = (usersCountRow?.count || 0) === 0;
  const role = normalizedEmail === adminEmail || isFirstUser ? 'admin' : 'user';

  const result = await runSql(
    `INSERT INTO users (name, email, password, role, patient_id, member_since, avatar_initials)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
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
    `SELECT id, name, email, password, role, phone, emergency_contact AS emergencyContact, address, plan, patient_id AS patientId, member_since AS memberSince, avatar_initials AS avatarInitials
     FROM users
     WHERE email = ?`,
    [email.trim().toLowerCase()]
  );

  return row;
};

const getUserById = async (id) => {
  const row = await getSql(
    `SELECT id, name, email, role, phone, emergency_contact AS emergencyContact, address, plan, patient_id AS patientId, member_since AS memberSince, avatar_initials AS avatarInitials
     FROM users
     WHERE id = ?`,
    [id]
  );

  return row;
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

const createSession = async (userId) => {
  const token = createSessionToken();
  const expiresAt = Date.now() + 1000 * 60 * 60 * 24 * 30;

  await runSql(
    `INSERT INTO user_sessions (token, user_id, expires_at)
     VALUES (?, ?, ?)`,
    [token, userId, expiresAt]
  );

  return {
    token,
    expiresAt
  };
};

const createOtp = async (email) => {
  const normalizedEmail = email.trim().toLowerCase();
  // Generate a random 6-digit OTP
  const code = Math.floor(100000 + Math.random() * 900000).toString();
  // Valid for 10 minutes
  const expiresAt = Date.now() + 1000 * 60 * 10;

  await runSql(
    `INSERT INTO otp_codes (email, code, expires_at)
     VALUES (?, ?, ?)
     ON CONFLICT(email) DO UPDATE SET code = excluded.code, expires_at = excluded.expires_at`,
    [normalizedEmail, code, expiresAt]
  );

  return code;
};

const verifyOtpCode = async (email, code) => {
  const normalizedEmail = email.trim().toLowerCase();

  const record = await getSql(
    `SELECT code, expires_at FROM otp_codes WHERE email = ?`,
    [normalizedEmail]
  );

  if (!record) {
    return false;
  }

  if (record.expires_at < Date.now()) {
    return false; // OTP Expired
  }

  if (record.code === code.trim()) {
    // Valid OTP - clean it up
    await runSql('DELETE FROM otp_codes WHERE email = ?', [normalizedEmail]);
    return true;
  }

  return false;
};

const getUserBySessionToken = async (token) => {
  const session = await getSql(
    `SELECT user_id AS userId
     FROM user_sessions
     WHERE token = ? AND expires_at > ?`,
    [token, Date.now()]
  );

  if (!session) {
    return null;
  }

  return getUserById(session.userId);
};

const deleteSession = async (token) => {
  await runSql('DELETE FROM user_sessions WHERE token = ?', [token]);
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
      status || 'Pending'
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
    status: status || 'Pending',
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
  updateUser,
  verifyUserLogin,
  createSession,
  getUserBySessionToken,
  deleteSession,
  getProfile,
  upsertProfile,
  createIntakeRecord,
  listIntakeRecords,
  createLabResult,
  listLabResults,
  getLabResultById,
  listAppointments,
  createAppointmentRecord,
  getUserStorageSummary,
  createOtp,
  verifyOtpCode
};
