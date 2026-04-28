const express = require('express');

const createAccountRouter = ({
  requireAuth,
  getUserByEmail,
  deleteUser,
  exportUserData,
  createAuditLog,
}) => {
  const router = express.Router();

  router.delete('/delete', requireAuth, async (req, res, next) => {
    const { password } = req.body;
    if (!password) {
      return res.status(400).json({ error: 'Password is required to delete your account.' });
    }

    try {
      const user = await getUserByEmail(req.user.email);
      const bcrypt = require('bcryptjs');
      const valid = await bcrypt.compare(password, user.password || '');

      if (!valid) {
        return res.status(401).json({ error: 'Incorrect password.' });
      }

      await createAuditLog({
        userId: req.user.id,
        action: 'ACCOUNT_DELETED',
        resource: `users:${req.user.id}`,
        ip: req.ip,
        userAgent: req.headers['user-agent'],
      });
      await deleteUser(req.user.id);
      res.clearCookie('careai_session');

      return res.json({ message: 'Account permanently deleted.' });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/export', requireAuth, async (req, res, next) => {
    try {
      const data = await exportUserData(req.user.id);
      await createAuditLog({
        userId: req.user.id,
        action: 'DATA_EXPORT',
        resource: `users:${req.user.id}`,
        ip: req.ip,
        userAgent: req.headers['user-agent'],
      });
      res.setHeader('Content-Disposition', 'attachment; filename="careai-data-export.json"');
      res.setHeader('Content-Type', 'application/json');

      return res.json(data);
    } catch (err) {
      return next(err);
    }
  });

  return router;
};

module.exports = { createAccountRouter };
