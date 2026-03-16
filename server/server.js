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
  getUserStorageSummary,
  createOtp,
  verifyOtpCode,
  getUserById
} = require('./database');

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

connectDB();

app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

app.use((err, req, res, next) => {
  console.error('Express global error handler caught:', err);
  res.status(err.status || 500).json({ error: err.message || 'Internal Server Error' });
});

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

app.post('/api/auth/send-otp', async (req, res) => {
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({ error: 'Email is required.' });
  }

  try {
    const code = await createOtp(email);
    // In a real app, you would send this via email/SMS.
    // For now, we print it to the console.
    console.log(`\n=============================\nOTP for ${email}: ${code}\n=============================\n`);
    res.json({ message: 'OTP sent successfully.' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/auth/verify-otp', async (req, res) => {
  const { email, code, name } = req.body;

  if (!email || !code) {
    return res.status(400).json({ error: 'Email and code are required.' });
  }

  try {
    const isValid = await verifyOtpCode(email, code);

    if (!isValid) {
      return res.status(401).json({ error: 'Invalid or expired OTP.' });
    }

    // Check if user exists
    let user;
    try {
      // Small cheat here to fetch user directly without auth token
      const db = require('./database');
      const row = await db.getUserById(email); // Actually we need a function to get user by email, let's use a raw query or add it
      user = await getSql(`SELECT * FROM users WHERE email = ?`, [email.toLowerCase()]);
    } catch (e) {
      user = null;
    }

    if (!user) {
      if (!name) {
        return res.status(400).json({ error: 'Account not found. Please provide a name to sign up.' });
      }
      user = await createUser({ name, email });
    }

    const session = await createSession(user.id);
    
    // Convert to safe user format before sending
    const safeUser = { ...user };
    delete safeUser.password;

    res.json({ user: safeUser, token: session.token });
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
    // Attempt to extract GEMINI key securely from top-level .env or process.env
    let apiKey = process.env.VITE_GEMINI_API_KEY || process.env.GEMINI_API_KEY;
    if (!apiKey) {
      try {
        const fs = require('fs');
        const path = require('path');
        const envPath = path.resolve(__dirname, '../.env');
        if (fs.existsSync(envPath)) {
          const envContent = fs.readFileSync(envPath, 'utf8');
          const match = envContent.match(/VITE_GEMINI_API_KEY=(.*)/);
          if (match) apiKey = match[1].trim();
        }
      } catch (e) {}
    }

    let aiResult = null;
    if (apiKey) {
      const prompt = `You are an expert medical AI. A patient has described these symptoms: "${symptoms}". Based on these symptoms, predict the most likely disease or condition. Respond with pure JSON (no markdown formatting covering the JSON, no code blocks) containing exactly these 4 keys:
      "predicted_disease" (string - name of the condition),
      "description" (string - strictly maximum 3 or 4 lines total. Start with a brief empathetic 1-sentence response, followed by exactly \\n\\n and a very short bulleted list of 2 or 3 brief points),
      "recommended_medication" (string - ONLY the medicine names as a comma-separated list, absolutely no extra conversational text or instructions),
      "recommended_specialist" (string - ONLY the medical specialty name, e.g., "Cardiology", "Neurology", "ENT", "General Medicine", etc.).`;

      const geminiRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: "application/json" }
        })
      });

      if (geminiRes.ok) {
        const data = await geminiRes.json();
        let rawText = data.candidates[0].content.parts[0].text;
        rawText = rawText.replace(/```json/g, '').replace(/```/g, '').trim();
        try {
          aiResult = JSON.parse(rawText);
        } catch (e) {
          console.error("Failed to parse Gemini input:", rawText);
          throw new Error("AI returned malformed JSON");
        }
      } else {
        console.error('Gemini API Error details:', await geminiRes.text());
        aiResult = {
          predicted_disease: "API Error (Backend)",
          description: "There was an error connecting to the Gemini API during analysis.",
          recommended_medication: "Please try again later or consult a physician."
        };
      }
    } else {
      // Graceful fallback if no API key is set
      aiResult = {
        predicted_disease: "Viral Infection (Simulated backend fallback)",
        description: "Your symptoms align natively with a common viral illness. This is a simulated backend response because your VITE_GEMINI_API_KEY is not configured.",
        recommended_medication: "Rest, Hydration, and OTC pain relievers (e.g. Acetaminophen or Ibuprofen)."
      };
    }

    // Save Intake Record
    const newRecord = await createIntakeRecord({ userId, symptoms, tags, aiResult });

    // Send AI data back cleanly to the frontend wrapper
    res.json({ id: newRecord.id, message: 'Intake record created successfully', aiResult });
  } catch (error) {
    console.error(error);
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

app.post('/api/labs/analyze', requireAuth, async (req, res) => {
  const { fileData, fileMime } = req.body;
  if (!fileData || !fileMime) {
    return res.status(400).json({ error: 'File data and mime type are required' });
  }

  try {
    let apiKey = process.env.VITE_GEMINI_API_KEY || process.env.GEMINI_API_KEY;
    if (!apiKey) {
      try {
        const fs = require('fs');
        const path = require('path');
        const envPath = path.resolve(__dirname, '../.env');
        if (fs.existsSync(envPath)) {
          const envContent = fs.readFileSync(envPath, 'utf8');
          const match = envContent.match(/VITE_GEMINI_API_KEY=(.*)/);
          if (match) apiKey = match[1].trim();
        }
      } catch (e) {}
    }

    if (!apiKey) {
      return res.status(400).json({ error: 'VITE_GEMINI_API_KEY is not configured.' });
    }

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

    const geminiRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{
          parts: [
            { text: prompt },
            {
              inlineData: {
                mimeType: fileMime,
                data: fileData
              }
            }
          ]
        }],
        generationConfig: { responseMimeType: "application/json" }
      })
    });

    if (!geminiRes.ok) {
      console.error('Gemini API Error details:', await geminiRes.text());
      return res.status(500).json({ error: 'Error analyzing document with AI.' });
    }

    const data = await geminiRes.json();
    let rawText = data.candidates[0].content.parts[0].text;
    rawText = rawText.replace(/```json/g, '').replace(/```/g, '').trim();
    let aiResult;
    try {
      aiResult = JSON.parse(rawText);
    } catch (e) {
      console.error("Failed to parse Gemini input for lab analysis:", rawText);
      return res.status(500).json({ error: 'AI returned malformed JSON.' });
    }

    res.json(aiResult);
  } catch (error) {
    console.error(error);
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
    const profile = await getProfile(userId);
    res.json({
      recentIntakes: intakes,
      recentLabs: labs,
      profile: profile || {},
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
  const { bloodType, allergies, chronic, emergencyContact, vitalsBp, vitalsHr, vitalsSpo2, medicationName, medicationTime, medicationTaken, sosName, sosPhone, sosRelationship } = req.body;
  const userId = req.user.id;

  try {
    await upsertProfile({ userId, bloodType, allergies, chronic, emergencyContact, vitalsBp, vitalsHr, vitalsSpo2, medicationName, medicationTime, medicationTaken, sosName, sosPhone, sosRelationship });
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

// Bind to 0.0.0.0 so the server is reachable from localhost (127.0.0.1)
// and other interfaces. This avoids situations where Node binds only to
// the IPv6 loopback (::1) and tools using IPv4 (127.0.0.1) cannot connect.
app.listen(PORT, '0.0.0.0', () => {
  console.log(`CareAI Backend server is running on http://0.0.0.0:${PORT}`);
});
