const express = require('express');
const router = express.Router();
const roleController = require('../controllers/role.controller');
const { verifyToken, verifyMfaStatus } = require('../middlewares/auth.middleware');
const { checkRole } = require('../middlewares/rbac.middleware');

router.use(verifyToken);
router.use(verifyMfaStatus);

router.get('/', roleController.getRoles);
router.post('/', checkRole(['Admin']), roleController.createRole);
router.put('/:id', checkRole(['Admin']), roleController.updateRole);
router.delete('/:id', checkRole(['Admin']), roleController.deleteRole);

module.exports = router;
