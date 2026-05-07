const evaluatePolicy = (user, action, resource, resourceAttributes) => {
  const roles = user.roles || [];
  const isAdmin = roles.includes('Admin');
  const isManager = roles.includes('Gerente');
  const isEmployee = roles.includes('Empleado');
  const isAuditor = roles.includes('Auditor');

  if (resource === 'Product') {
    switch (action) {
      case 'READ':
        if (isAdmin || isAuditor) return true;
        if (isManager || isEmployee) {
          return !resourceAttributes || user.tienda_id === resourceAttributes.tienda_id;
        }
        break;

      case 'CREATE':
        if (isAdmin) return true;
        if (isManager) {
          return user.tienda_id === resourceAttributes.tienda_id;
        }
        if (isEmployee) {
          return user.tienda_id === resourceAttributes.tienda_id && !resourceAttributes.es_premium;
        }
        break;

      case 'UPDATE':
        if (isAdmin) return true;
        if (isManager) {
          // No puede actualizar categoría (manejado en el controlador/middleware)
          // Solo puede en su tienda
          return user.tienda_id === resourceAttributes.tienda_id;
        }
        if (isEmployee) {
          // Solo campo stock (manejado en controlador/middleware)
          return user.tienda_id === resourceAttributes.tienda_id;
        }
        break;

      case 'DELETE':
        if (isAdmin) return true;
        if (isManager) {
          return user.tienda_id === resourceAttributes.tienda_id && !resourceAttributes.es_premium;
        }
        if (isEmployee || isAuditor) {
          return false;
        }
        break;
    }
  }

  return false;
};

module.exports = { evaluatePolicy };
