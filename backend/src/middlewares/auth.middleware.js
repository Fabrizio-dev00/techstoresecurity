const jwt = require('jsonwebtoken');

const verifyToken = (req, res, next) => {
  const token = req.headers['authorization'];

  if (!token) {
    return res.status(403).json({ message: 'No se proporcionó un token' });
  }

  try {
    const decoded = jwt.verify(token.replace('Bearer ', ''), process.env.JWT_SECRET);
    req.userId = decoded.id;
    req.userRoles = decoded.roles;
    req.mfaVerified = decoded.mfaVerified;
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Token no autorizado o expirado' });
  }
};

const verifyMfaStatus = (req, res, next) => {
  // Para rutas que requieren MFA completado si está habilitado
  // (por ejemplo, después del login inicial)
  if (req.mfaVerified === false) {
    return res.status(403).json({ message: 'Se requiere completar la autenticación MFA' });
  }
  next();
};

module.exports = {
  verifyToken,
  verifyMfaStatus
};
