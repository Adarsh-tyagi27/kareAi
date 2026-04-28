const express = require('express');
const { parsePagination } = require('../utils/pagination');

const createIntakeRouter = ({ requireAuth, listIntakeRecords, createIntakeRecord, runDiagnosis }) => {
  const router = express.Router();

  router.post('/', requireAuth, async (req, res, next) => {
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
        pastDiagnoses,
      );
      const newRecord = await createIntakeRecord({ userId, symptoms, tags, aiResult });

      return res.json({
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

  router.get('/history', requireAuth, async (req, res, next) => {
    const { limit, offset } = parsePagination(req, 20);

    try {
      const records = await listIntakeRecords(req.user.id, limit, offset);
      return res.json(records);
    } catch (error) {
      return next(error);
    }
  });

  return router;
};

module.exports = { createIntakeRouter };
