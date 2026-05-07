const prisma = require('../utils/prisma');

const getUsers = async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      include: {
        roles: {
          include: { role: true }
        }
      }
    });
    // Remove sensitive data
    const safeUsers = users.map(user => {
      const { password, mfa_secret, ...rest } = user;
      return rest;
    });
    res.json(safeUsers);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error obteniendo usuarios' });
  }
};

const assignRole = async (req, res) => {
  try {
    const { userId, roleId } = req.body;
    
    // Assign role
    const userRole = await prisma.userRole.create({
      data: {
        user_id: parseInt(userId),
        rol_id: parseInt(roleId),
        asignado_por: req.userId
      }
    });

    res.status(201).json({ message: 'Rol asignado exitosamente', userRole });
  } catch (error) {
    console.error(error);
    // Prisma unique constraint failure code is P2002
    if (error.code === 'P2002') {
      return res.status(400).json({ message: 'El usuario ya tiene este rol asignado' });
    }
    res.status(500).json({ message: 'Error asignando rol' });
  }
};

const revokeRole = async (req, res) => {
  try {
    const { userId, roleId } = req.params;

    await prisma.userRole.deleteMany({
      where: {
        user_id: parseInt(userId),
        rol_id: parseInt(roleId)
      }
    });

    res.json({ message: 'Rol revocado exitosamente' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error revocando rol' });
  }
};

module.exports = { getUsers, assignRole, revokeRole };
