const express = require('express');

const createAdminRouter = ({
  requireAuth,
  requireAdmin,
  getAllUsersSummary,
  getAuditLogs,
  createAuditLog,
}) => {
  const router = express.Router();

  router.get('/summary', requireAuth, requireAdmin, async (req, res, next) => {
    try {
      const stats = await getAllUsersSummary();
      await createAuditLog({
        userId: req.user.id,
        action: 'ADMIN_SUMMARY_VIEW',
        resource: 'admin',
        ip: req.ip,
        userAgent: req.headers['user-agent'],
      });

      return res.json(stats);
    } catch (error) {
      return next(error);
    }
  });

  router.get('/audit-logs', requireAuth, requireAdmin, async (req, res, next) => {
    try {
      const result = await getAuditLogs({
        page: req.query.page,
        limit: req.query.limit,
        userId: req.query.userId,
        action: req.query.action,
        from: req.query.from,
        to: req.query.to,
      });

      return res.json(result);
    } catch (err) {
      return next(err);
    }
  });

  return router;
};

module.exports = { createAdminRouter };
