const express = require('express');
const { apiGetProducts, apiGetProduct, apiGetProductFilters, apiGetCategories } = require('../controllers/productController');

const router = express.Router();

router.get('/filters', apiGetProductFilters);
router.get('/categories', apiGetCategories);
router.get('/', apiGetProducts);
router.get('/:id', apiGetProduct);

module.exports = router;
