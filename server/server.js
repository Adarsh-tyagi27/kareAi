const express = require('express');
const cors = require('cors');
const {
  connectDB,
  createUser,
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
  getUserStorageSummary
} = require('./database');

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

connectDB();

const parsePagination = (req, defaultLimit = 20) => {
  const limit = Number(req.query.limit);
  const offset = Number(req.query.offset);

  return {
    limit: Number.isInteger(limit) && limit > 0 ? limit : defaultLimit,
    offset: Number.isInteger(offset) && offset >= 0 ? offset : 0
  };
};

const getAuthToken = (req) => {
  const authHeader = req.headers.authorization || '';

  if (!authHeader.startsWith('Bearer ')) {
    return null;
  }

  return authHeader.slice('Bearer '.length).trim();
};

const requireAuth = async (req, res, next) => {
  const token = getAuthToken(req);

  if (!token) {
    return res.status(401).json({ error: 'Authentication required.' });
  }

  try {
    const user = await getUserBySessionToken(token);

    if (!user) {
      return res.status(401).json({ error: 'Session expired. Please log in again.' });
    }

    req.authToken = token;
    req.user = user;
    return next();
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

const requireAdmin = (req, res, next) => {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required.' });
  }

  return next();
};

app.post('/api/auth/signup', async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email, and password are required.' });
  }

  try {
    const user = await createUser({ name, email, password });
    const session = await createSession(user.id);
    res.status(201).json({ user, token: session.token });
  } catch (error) {
    if (String(error.message).includes('UNIQUE')) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    res.status(500).json({ error: error.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  try {
    const user = await verifyUserLogin({ email, password });

    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const session = await createSession(user.id);
    res.json({ user, token: session.token });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/auth/logout', requireAuth, async (req, res) => {
  try {
    await deleteSession(req.authToken);
    res.json({ message: 'Logged out successfully.' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/users/me', requireAuth, async (req, res) => {
  const userId = req.user.id;

  try {
    const user = await updateUser(userId, req.body || {});

    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }

    res.json(user);
  } catch (error) {
    if (String(error.message).includes('UNIQUE')) {
      return res.status(409).json({ error: 'That email is already in use.' });
    }

    res.status(500).json({ error: error.message });
  }
});

app.post('/api/intake', requireAuth, async (req, res) => {
  const { symptoms, tags } = req.body;
  const userId = req.user.id;

  if (!symptoms) {
    return res.status(400).json({ error: 'Symptoms description is required' });
  }

  try {
    const newRecord = await createIntakeRecord({ userId, symptoms, tags });
    res.json({ id: newRecord.id, message: 'Intake record created successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/intake/history', requireAuth, async (req, res) => {
  const userId = req.user.id;
  const { limit, offset } = parsePagination(req, 20);

  try {
    const records = await listIntakeRecords(userId, limit, offset);
    res.json(records);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/labs', requireAuth, async (req, res) => {
  const { fileName, extractedData, fileMime, fileData } = req.body;
  const userId = req.user.id;

  try {
    const newLab = await createLabResult({ userId, fileName, extractedData, fileMime, fileData });
    res.json({ id: newLab.id, message: 'Lab results saved successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/labs/history', requireAuth, async (req, res) => {
  const userId = req.user.id;
  const { limit, offset } = parsePagination(req, 20);

  try {
    const results = await listLabResults(userId, limit, offset);
    res.json(results);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/labs/:id/download', requireAuth, async (req, res) => {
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
      labResult.extractedData || 'No extracted data available.'
    ].join('\n');

    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="lab-report-${labId}.txt"`);
    return res.send(fallbackContent);
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

app.get('/api/dashboard', requireAuth, async (req, res) => {
  const userId = req.user.id;

  try {
    const intakes = await listIntakeRecords(userId, 5);
    const labs = await listLabResults(userId, 5);
    res.json({
      recentIntakes: intakes,
      recentLabs: labs,
      healthScore: Math.floor(Math.random() * (100 - 70 + 1) + 70)
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/profile', requireAuth, async (req, res) => {
  const userId = req.user.id;

  try {
    const profile = await getProfile(userId);
    res.json(profile || {});
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/profile', requireAuth, async (req, res) => {
  const { bloodType, allergies, chronic, emergencyContact } = req.body;
  const userId = req.user.id;

  try {
    await upsertProfile({ userId, bloodType, allergies, chronic, emergencyContact });
    res.json({ message: 'Profile updated successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/appointments', requireAuth, async (req, res) => {
  const userId = req.user.id;
  const { limit, offset } = parsePagination(req, 100);

  try {
    const appointments = await listAppointments(userId, limit, offset);
    res.json(appointments);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/appointments', requireAuth, async (req, res) => {
  const { patientName, doctorName, date, time, reason, status } = req.body;
  const userId = req.user.id;

  if (!patientName || !date || !reason) {
    return res.status(400).json({ error: 'Patient name, date, and reason are required' });
  }

  try {
    const newAppointment = await createAppointmentRecord({
      userId,
      patientName,
      doctorName,
      date,
      time,
      reason,
      status
    });
    res.json({ id: newAppointment._id, message: 'Appointment saved successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/admin/summary', requireAuth, requireAdmin, async (req, res) => {
  try {
    const summary = await getUserStorageSummary(req.user.id);
    res.json({
      user: req.user,
      ...summary
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`CareAI Backend server is running on http://localhost:${PORT}`);
});
