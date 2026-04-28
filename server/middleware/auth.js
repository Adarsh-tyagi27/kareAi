const createAuthMiddleware = ({ getUserBySessionToken, sessionCookieOptions }) => {
  const getSessionToken = (req) => {
    if (req.cookies && req.cookies.careai_session) {
      return req.cookies.careai_session;
    }

    return null;
  };

  const requireAuth = async (req, res, next) => {
    const token = getSessionToken(req);
    if (!token) {
      return res.status(401).json({ error: 'Authentication required.' });
    }

    try {
      const user = await getUserBySessionToken(token);
      if (!user) {
        return res.status(401).json({ error: 'Session expired. Please log in again.' });
      }

      req.authToken = token;
      req.user = user;
      res.cookie('careai_session', token, sessionCookieOptions);
      return next();
    } catch (error) {
      return next(error);
    }
  };

  const requireAdmin = (req, res, next) => {
    if (req.user?.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required.' });
    }

    return next();
  };

  return {
    getSessionToken,
    requireAuth,
    requireAdmin,
  };
};

module.exports = { createAuthMiddleware };
