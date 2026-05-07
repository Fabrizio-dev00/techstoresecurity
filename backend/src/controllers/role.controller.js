const prisma = require('../utils/prisma');

// CREATE: Solo Administrador puede crear roles
const createRole = async (req, res) => {
  try {
    const { nombre, descripcion } = req.body;
    const existingRole = await prisma.role.findUnique({ where: { nombre } });
    if (existingRole) {
      return res.status(400).json({ message: 'El rol ya existe' });
    }

    const role = await prisma.role.create({
      data: { nombre, descripcion }
    });
    res.status(201).json(role);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error creando rol' });
  }
};

// READ: Todos pueden ver roles existentes
const getRoles = async (req, res) => {
  try {
    const roles = await prisma.role.findMany();
    res.json(roles);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error obteniendo roles' });
  }
};

// UPDATE: Solo Administrador puede modificar roles
const updateRole = async (req, res) => {
  try {
    const { id } = req.params;
    const { nombre, descripcion } = req.body;

    const role = await prisma.role.update({
      where: { id: parseInt(id) },
      data: { nombre, descripcion }
    });
    res.json(role);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error actualizando rol' });
  }
};

// DELETE: Solo Administrador (no puede eliminar si tiene usuarios asignados)
const deleteRole = async (req, res) => {
  try {
    const { id } = req.params;

    const usersWithRole = await prisma.userRole.count({
      where: { rol_id: parseInt(id) }
    });

    if (usersWithRole > 0) {
      return res.status(400).json({ message: 'No se puede eliminar el rol porque tiene usuarios asignados' });
    }

    await prisma.role.delete({
      where: { id: parseInt(id) }
    });
    res.json({ message: 'Rol eliminado exitosamente' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error eliminando rol' });
  }
};

module.exports = { createRole, getRoles, updateRole, deleteRole };
