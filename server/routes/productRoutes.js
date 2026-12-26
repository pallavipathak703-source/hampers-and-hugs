const express = require('express');
const router = express.Router();
const {
  getProducts,
  getProductByIdOrSlug,
  getBuilderCatalog,
  createProduct,
  updateProduct,
  deleteProduct,
} = require('../controllers/productController');
const { protectAdmin } = require('../middleware/authMiddleware');

router.get('/', getProducts);
router.get('/builder/catalog', getBuilderCatalog);
router.get('/:identifier', getProductByIdOrSlug);

// Admin-only endpoints
router.post('/', protectAdmin, createProduct);
router.put('/:id', protectAdmin, updateProduct);
router.delete('/:id', protectAdmin, deleteProduct);

module.exports = router;
