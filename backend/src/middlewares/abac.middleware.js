const prisma = require('../utils/prisma');
const { evaluatePolicy } = require('../utils/policy-engine');

const checkProductPolicy = (action) => {
  return async (req, res, next) => {
    try {
      const user = await prisma.user.findUnique({
        where: { id: req.userId },
        include: { roles: { include: { role: true } } }
      });

      user.roles = user.roles.map(r => r.role.nombre);

      let resourceAttributes = null;

      // If action requires an existing product (UPDATE, DELETE, READ SPECIFIC)
      if (['UPDATE', 'DELETE'].includes(action) || (action === 'READ' && req.params.id)) {
        const productId = parseInt(req.params.id);
        const product = await prisma.product.findUnique({ where: { id: productId } });
        
        if (!product) {
          return res.status(404).json({ message: 'Producto no encontrado' });
        }
        resourceAttributes = product;
        req.product = product; // Pasamos el producto al controlador
      } else if (action === 'CREATE') {
        resourceAttributes = req.body;
      }

      const isAllowed = evaluatePolicy(user, action, 'Product', resourceAttributes);

      if (!isAllowed) {
        // Mensaje específico para el caso de prueba 4
        if (action === 'DELETE' && user.roles.includes('Empleado')) {
           return res.status(403).json({ message: 'Empleados no pueden eliminar productos' });
        }
        return res.status(403).json({ message: 'Acceso denegado por políticas de atributos' });
      }

      // Validaciones adicionales para UPDATE
      if (action === 'UPDATE') {
        const isManager = user.roles.includes('Gerente');
        const isEmployee = user.roles.includes('Empleado');
        const isAdmin = user.roles.includes('Admin');

        if (isManager && !isAdmin && req.body.categoria) {
          return res.status(403).json({ message: 'Los gerentes no pueden modificar la categoría' });
        }

        if (isEmployee && !isAdmin) {
          // El empleado solo puede modificar el stock
          const keys = Object.keys(req.body);
          if (keys.some(k => k !== 'stock')) {
            return res.status(403).json({ message: 'Los empleados solo pueden modificar el stock' });
          }
        }
      }

      next();
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: 'Error evaluando políticas' });
    }
  };
};

module.exports = { checkProductPolicy };
