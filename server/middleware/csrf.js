const crypto = require('crypto');

const createCsrfProtection = ({ secret, skipPaths = [] }) => {
  const generateCsrfToken = (req, res) => {
    const token = crypto.randomBytes(32).toString('hex');
    const sig = crypto.createHmac('sha256', secret).update(token).digest('hex');
    const signed = `${token}.${sig}`;

    res.cookie('careai.csrf', signed, {
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      httpOnly: false,
    });

    return token;
  };

  const doubleCsrfProtection = (req, res, next) => {
    const cookieVal = req.cookies['careai.csrf'];
    const headerVal = req.headers['x-csrf-token'];

    if (!cookieVal || !headerVal) {
      return res.status(403).json({ error: 'CSRF validation failed.' });
    }

    const [token, sig] = cookieVal.split('.');
    const expectedSig = crypto.createHmac('sha256', secret).update(token).digest('hex');

    if (sig !== expectedSig || token !== headerVal) {
      return res.status(403).json({ error: 'CSRF validation failed.' });
    }

    return next();
  };

  const csrfMiddleware = (req, res, next) => {
    if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
      return next();
    }

    if (req.path === '/csrf-token') {
      return next();
    }

    if (skipPaths.some((path) => req.path === path)) {
      return next();
    }

    return doubleCsrfProtection(req, res, next);
  };

  return {
    generateCsrfToken,
    doubleCsrfProtection,
    csrfMiddleware,
  };
};

module.exports = { createCsrfProtection };
