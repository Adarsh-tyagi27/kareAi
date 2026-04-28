const { z } = require('zod');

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
  status: z.enum(['Pending', 'Scheduled', 'Confirmed', 'Cancelled']).optional(),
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

const updateUserSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  email: z.string().email().max(255).optional(),
  phone: z.string().max(30).optional(),
  emergencyContact: z.string().max(200).optional(),
  address: z.string().max(300).optional(),
});

module.exports = {
  signupSchema,
  loginSchema,
  appointmentSchema,
  profileSchema,
  updateUserSchema,
};
