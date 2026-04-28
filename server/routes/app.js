const express = require('express');

const createAppRouter = ({
  requireAuth,
  profileSchema,
  listIntakeRecords,
  listLabResults,
  getProfile,
  upsertProfile,
}) => {
  const router = express.Router();

  router.get('/dashboard', requireAuth, async (req, res, next) => {
    const userId = req.user.id;

    try {
      const [intakes, labs, profile] = await Promise.all([
        listIntakeRecords(userId, 5),
        listLabResults(userId, 5),
        getProfile(userId),
      ]);

      return res.json({
        recentIntakes: intakes,
        recentLabs: labs,
        profile: profile || {},
        healthScore: Math.min(100, Math.max(60, 95 - (intakes.length * 2))),
      });
    } catch (error) {
      return next(error);
    }
  });

  router.get('/profile', requireAuth, async (req, res, next) => {
    try {
      const profile = await getProfile(req.user.id);
      return res.json(profile || {});
    } catch (error) {
      return next(error);
    }
  });

  router.post('/profile', requireAuth, async (req, res, next) => {
    const result = profileSchema.safeParse(req.body);
    if (!result.success) {
      return res.status(400).json({ error: result.error.issues[0].message });
    }

    try {
      await upsertProfile({ userId: req.user.id, ...result.data });
      return res.json({ message: 'Profile updated successfully' });
    } catch (error) {
      return next(error);
    }
  });

  return router;
};

module.exports = { createAppRouter };
