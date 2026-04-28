const express = require('express');
const { parsePagination } = require('../utils/pagination');

const createAppointmentsRouter = ({ requireAuth, appointmentSchema, listAppointments, createAppointmentRecord }) => {
  const router = express.Router();

  router.get('/', requireAuth, async (req, res, next) => {
    const { limit, offset } = parsePagination(req, 100);

    try {
      const appointments = await listAppointments(req.user.id, limit, offset);
      return res.json(appointments);
    } catch (error) {
      return next(error);
    }
  });

  router.post('/', requireAuth, async (req, res, next) => {
    const result = appointmentSchema.safeParse(req.body);
    if (!result.success) {
      return res.status(400).json({ error: result.error.issues[0].message });
    }

    try {
      const newAppointment = await createAppointmentRecord({
        userId: req.user.id,
        ...result.data,
      });

      return res.json({ id: newAppointment._id, message: 'Appointment saved successfully' });
    } catch (error) {
      return next(error);
    }
  });

  return router;
};

module.exports = { createAppointmentsRouter };
