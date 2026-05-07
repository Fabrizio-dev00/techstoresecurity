const express = require('express');
const router = express.Router();
const productController = require('../controllers/product.controller');
const { verifyToken, verifyMfaStatus } = require('../middlewares/auth.middleware');
const { checkProductPolicy } = require('../middlewares/abac.middleware');

router.use(verifyToken);
router.use(verifyMfaStatus);

router.get('/', productController.getProducts);

// Specific READ for a single product to check policy if needed
// router.get('/:id', checkProductPolicy('READ'), productController.getProduct);

router.post('/', checkProductPolicy('CREATE'), productController.createProduct);
router.put('/:id', checkProductPolicy('UPDATE'), productController.updateProduct);
router.delete('/:id', checkProductPolicy('DELETE'), productController.deleteProduct);

module.exports = router;
