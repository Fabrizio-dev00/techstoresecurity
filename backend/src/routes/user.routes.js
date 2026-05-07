const express = require('express');
const router = express.Router();
const userController = require('../controllers/user.controller');
const { verifyToken, verifyMfaStatus } = require('../middlewares/auth.middleware');
const { checkRole } = require('../middlewares/rbac.middleware');

router.use(verifyToken);
router.use(verifyMfaStatus);

// All roles can view users, or maybe just Admin/Gerente. Requirement doesn't strictly say, let's allow all for now.
router.get('/', userController.getUsers);

// Only Admin can assign/revoke roles
router.post('/roles', checkRole(['Admin']), userController.assignRole);
router.delete('/:userId/roles/:roleId', checkRole(['Admin']), userController.revokeRole);

module.exports = router;
