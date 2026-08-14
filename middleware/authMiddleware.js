const jwt = require('jsonwebtoken');

const verifyToken = (req, res, next) => {
      const authHeader = req.headers['authorization'];

      if (!authHeader) {
            return res.status(401).json({ message: 'Access denied. No token provided' });
      }

      const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : authHeader;

      if (!token) {
            return res.status(401).json({ message: 'Access denied. No token provided' });
      }

      try {
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            req.user = decoded;
            next();
      } catch (err) {
            return res.status(403).json({ message: 'Invalid or expired token' });
      }
};

const requireAdmin = (req, res, next) => {
      if (!req.user || req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Admin access required.' });
      }
      next();
};

module.exports = verifyToken;
module.exports.requireAdmin = requireAdmin;