const express = require('express');

const createUsersRouter = ({ requireAuth, updateUserSchema, updateUser, createAuditLog }) => {
  const router = express.Router();

  router.put('/me', requireAuth, async (req, res, next) => {
    const result = updateUserSchema.safeParse(req.body);
    if (!result.success) {
      return res.status(400).json({ error: result.error.issues[0].message });
    }

    try {
      const user = await updateUser(req.user.id, result.data || {});
      if (!user) {
        return res.status(404).json({ error: 'User not found.' });
      }

      await createAuditLog({
        userId: req.user.id,
        action: 'PROFILE_UPDATE',
        resource: `users:${req.user.id}`,
        ip: req.ip,
        userAgent: req.headers['user-agent'],
      });

      return res.json(user);
    } catch (error) {
      if (String(error.message).includes('UNIQUE')) {
        return res.status(409).json({ error: 'That email is already in use.' });
      }

      return next(error);
    }
  });

  return router;
};

module.exports = { createUsersRouter };
