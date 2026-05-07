const prisma = require('../utils/prisma');

// Helper to audit actions
const logAction = async (userId, action, resource, details) => {
  await prisma.auditLog.create({
    data: {
      user_id: userId,
      action,
      resource,
      details: JSON.stringify(details)
    }
  });
};

const getProducts = async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      include: { roles: { include: { role: true } } }
    });
    
    const roles = user.roles.map(r => r.role.nombre);
    const isAdminOrAuditor = roles.includes('Admin') || roles.includes('Auditor');

    let products;
    if (isAdminOrAuditor) {
      products = await prisma.product.findMany();
    } else {
      products = await prisma.product.findMany({
        where: { tienda_id: user.tienda_id }
      });
    }

    await logAction(req.userId, 'READ', 'Product', { count: products.length });
    res.json(products);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error obteniendo productos' });
  }
};

const createProduct = async (req, res) => {
  try {
    const { nombre, descripcion, precio, stock, categoria, tienda_id, es_premium } = req.body;
    
    const product = await prisma.product.create({
      data: {
        nombre,
        descripcion,
        precio: parseFloat(precio),
        stock: parseInt(stock),
        categoria,
        tienda_id: parseInt(tienda_id),
        es_premium: es_premium || false,
        creado_por: req.userId
      }
    });

    await logAction(req.userId, 'CREATE', 'Product', { productId: product.id });
    res.status(201).json(product);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error creando producto' });
  }
};

const updateProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    // Convert fields if present
    if (updates.precio) updates.precio = parseFloat(updates.precio);
    if (updates.stock !== undefined) updates.stock = parseInt(updates.stock);
    if (updates.tienda_id) updates.tienda_id = parseInt(updates.tienda_id);

    const product = await prisma.product.update({
      where: { id: parseInt(id) },
      data: updates
    });

    await logAction(req.userId, 'UPDATE', 'Product', { productId: product.id, updates });
    res.json(product);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error actualizando producto' });
  }
};

const deleteProduct = async (req, res) => {
  try {
    const { id } = req.params;

    await prisma.product.delete({
      where: { id: parseInt(id) }
    });

    await logAction(req.userId, 'DELETE', 'Product', { productId: parseInt(id) });
    res.json({ message: 'Producto eliminado exitosamente' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error eliminando producto' });
  }
};

module.exports = { getProducts, createProduct, updateProduct, deleteProduct };
