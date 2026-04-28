const express = require('express');

const createHealthRouter = ({ getProfile, listIntakeRecords, runDiagnosis, geminiModels }) => {
  const router = express.Router();

  router.get('/', async (req, res) => {
    const geminiConfigured = Boolean(process.env.GEMINI_API_KEY);
    const envReady = Boolean(process.env.SESSION_SECRET && process.env.FIELD_ENCRYPTION_KEY);

    return res.json({
      ok: envReady,
      service: 'careai-server',
      timestamp: new Date().toISOString(),
      checks: {
        envReady,
        geminiConfigured,
        port: process.env.PORT || '3001',
      },
    });
  });

  router.get('/ai', async (req, res) => {
    const geminiConfigured = Boolean(process.env.GEMINI_API_KEY);
    const models = Array.isArray(geminiModels) ? geminiModels : [];

    try {
      const smokeResult = await runDiagnosis('mild cough and sore throat for one day', ['Cough'], []);
      return res.json({
        ok: true,
        service: 'careai-ai',
        timestamp: new Date().toISOString(),
        checks: {
          geminiConfigured,
          fallbackMode: !geminiConfigured,
          models,
          diagnosisReady: Boolean(smokeResult?.aiResult?.predicted_disease),
          ragReady: Array.isArray(smokeResult?.ragSources),
          followUpReady: smokeResult?.followUp !== undefined,
        },
        sample: {
          predictedDisease: smokeResult?.aiResult?.predicted_disease || null,
          specialist: smokeResult?.aiResult?.recommended_specialist || null,
          ragSourcesCount: Array.isArray(smokeResult?.ragSources) ? smokeResult.ragSources.length : 0,
          escalationLevel: smokeResult?.escalation?.level || null,
        },
      });
    } catch (error) {
      return res.status(500).json({
        ok: false,
        service: 'careai-ai',
        timestamp: new Date().toISOString(),
        checks: {
          geminiConfigured,
          models,
        },
        error: error.message || 'AI health check failed.',
      });
    }
  });

  router.get('/app', async (req, res, next) => {
    try {
      const [profile, intakeHistory] = await Promise.all([
        getProfile(1).catch(() => ({})),
        listIntakeRecords(1, 1, 0).catch(() => []),
      ]);

      return res.json({
        ok: true,
        service: 'careai-app',
        timestamp: new Date().toISOString(),
        checks: {
          profileStorageReachable: profile !== undefined,
          intakeStorageReachable: Array.isArray(intakeHistory),
        },
      });
    } catch (error) {
      return next(error);
    }
  });

  return router;
};

module.exports = { createHealthRouter };
