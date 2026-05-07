const checkRole = (requiredRoles) => {
  return (req, res, next) => {
    if (!req.userRoles) {
      return res.status(403).json({ message: 'No se encontraron roles para el usuario' });
    }

    const hasRole = req.userRoles.some(role => requiredRoles.includes(role));

    if (!hasRole) {
      // Mensaje específico requerido en el caso de prueba 2
      if (requiredRoles.includes('Admin')) {
        return res.status(403).json({ message: 'No tienes permisos de Administrador' });
      }
      return res.status(403).json({ message: 'No tienes permisos suficientes para realizar esta acción' });
    }

    next();
  };
};

module.exports = { checkRole };
