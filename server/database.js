const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    await mongoose.connect('mongodb://127.0.0.1:27017/careai');
    console.log('Connected to MongoDB database');
    
    // Seed UserProfile if needed
    const profile = await UserProfile.findOne({ userId: 1 });
    if (!profile) {
      await UserProfile.create({
        userId: 1,
        bloodType: 'A Positive',
        allergies: 'Penicillin, Peanuts',
        chronic: 'Mild Asthma'
      });
    }
  } catch (error) {
    console.error('MongoDB connection error:', error);
  }
};

const intakeSchema = new mongoose.Schema({
  symptoms: { type: String, required: true },
  tags: { type: String },
  createdAt: { type: Date, default: Date.now }
});

const labResultSchema = new mongoose.Schema({
  fileName: { type: String },
  extractedData: { type: String },
  createdAt: { type: Date, default: Date.now }
});

const userProfileSchema = new mongoose.Schema({
  userId: { type: Number, default: 1 },
  bloodType: { type: String, default: 'A Positive' },
  allergies: { type: String, default: 'Penicillin, Peanuts' },
  chronic: { type: String, default: 'Mild Asthma' }
});

const appointmentSchema = new mongoose.Schema({
  patientName: { type: String, required: true },
  doctorName: { type: String, default: 'Unassigned Doctor' },
  date: { type: String, required: true },
  time: { type: String, default: 'TBD' },
  reason: { type: String, required: true },
  status: { type: String, default: 'Pending' },
  createdAt: { type: Date, default: Date.now }
});

const IntakeRecord = mongoose.model('IntakeRecord', intakeSchema);
const LabResult = mongoose.model('LabResult', labResultSchema);
const UserProfile = mongoose.model('UserProfile', userProfileSchema);
const Appointment = mongoose.model('Appointment', appointmentSchema);

module.exports = { connectDB, IntakeRecord, LabResult, UserProfile, Appointment };
