const express = require('express');
const upload = require('../middleware/upload');
const { apiRequireAuth, apiRequireRole } = require('../middleware/auth');
const {
  apiAdminProducts,
  apiAdminOrders,
  apiAdminUsers,
  apiCreateProduct,
  apiUpdateProduct,
  apiDeleteProduct,
  apiGetCategories,
  apiCreateCategory,
  apiDeleteCategory,
  apiUpdateOrderStatus,
  apiGetDashboardStats,
} = require('../controllers/adminController');

const router = express.Router();

router.get('/dashboard', apiRequireAuth, apiRequireRole('admin'), apiGetDashboardStats);
router.get('/products', apiRequireAuth, apiRequireRole('admin'), apiAdminProducts);
router.post('/products', apiRequireAuth, apiRequireRole('admin'), upload.single('image'), apiCreateProduct);
router.put('/products/:id', apiRequireAuth, apiRequireRole('admin'), upload.single('image'), apiUpdateProduct);
router.delete('/products/:id', apiRequireAuth, apiRequireRole('admin'), apiDeleteProduct);

router.get('/categories', apiRequireAuth, apiRequireRole('admin'), apiGetCategories);
router.post('/categories', apiRequireAuth, apiRequireRole('admin'), apiCreateCategory);
router.delete('/categories/:id', apiRequireAuth, apiRequireRole('admin'), apiDeleteCategory);

router.get('/orders', apiRequireAuth, apiRequireRole('admin'), apiAdminOrders);
router.patch('/orders/:id/status', apiRequireAuth, apiRequireRole('admin'), apiUpdateOrderStatus);

router.get('/users', apiRequireAuth, apiRequireRole('admin'), apiAdminUsers);

module.exports = router;
