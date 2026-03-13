const express = require('express');
const cors = require('cors');
const { connectDB, IntakeRecord, LabResult, UserProfile, Appointment } = require('./database');

const app = express();
const PORT = 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Connect to MongoDB
connectDB();

// --- ROUTES ---

// 1. Intake API - Save symptom descriptions
app.post('/api/intake', async (req, res) => {
  const { symptoms, tags } = req.body;
  if (!symptoms) {
    return res.status(400).json({ error: "Symptoms description is required" });
  }

  const tagsStr = Array.isArray(tags) ? tags.join(',') : tags;

  try {
    const newRecord = await IntakeRecord.create({ symptoms, tags: tagsStr });
    res.json({ id: newRecord._id, message: "Intake record created successfully" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 2. Labs API - Save lab results
app.post('/api/labs', async (req, res) => {
  const { fileName, extractedData } = req.body;
  const dataStr = typeof extractedData === 'object' ? JSON.stringify(extractedData) : extractedData;

  try {
    const newLab = await LabResult.create({ fileName, extractedData: dataStr });
    res.json({ id: newLab._id, message: "Lab results saved successfully" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 3. Dashboard API - Get recent activity
app.get('/api/dashboard', async (req, res) => {
  try {
    const intakes = await IntakeRecord.find().sort({ createdAt: -1 }).limit(5);
    const labs = await LabResult.find().sort({ createdAt: -1 }).limit(5);
    res.json({
      recentIntakes: intakes,
      recentLabs: labs,
      healthScore: Math.floor(Math.random() * (100 - 70 + 1) + 70) // Mock dynamic score
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 4. Profile API - Get and Update User Profile
app.get('/api/profile', async (req, res) => {
  try {
    const profile = await UserProfile.findOne({ userId: 1 });
    res.json(profile || {});
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/profile', async (req, res) => {
  const { bloodType, allergies, chronic } = req.body;
  try {
    await UserProfile.findOneAndUpdate(
      { userId: 1 },
      { bloodType, allergies, chronic },
      { upsert: true, new: true }
    );
    res.json({ message: "Profile updated successfully" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 5. Appointments API
app.get('/api/appointments', async (req, res) => {
  try {
    const appointments = await Appointment.find().sort({ createdAt: -1 });
    res.json(appointments);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/appointments', async (req, res) => {
  const { patientName, doctorName, date, time, reason, status } = req.body;
  try {
    const newAppointment = await Appointment.create({ patientName, doctorName, date, time, reason, status });
    res.json({ id: newAppointment._id, message: "Appointment saved successfully" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`CareAI Backend server is running on http://localhost:${PORT}`);
});
