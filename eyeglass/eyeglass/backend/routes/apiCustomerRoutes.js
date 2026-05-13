const express = require('express');
const { apiRequireAuth } = require('../middleware/auth');
const {
  apiGetCart,
  apiAddToCart,
  apiUpdateCartItem,
  apiRemoveCartItem,
  apiWishlist,
  apiToggleWishlist,
  apiPlaceOrder,
  apiMyOrders,
} = require('../controllers/customerController');

const router = express.Router();

router.get('/cart', apiRequireAuth, apiGetCart);
router.post('/cart', apiRequireAuth, apiAddToCart);
router.put('/cart', apiRequireAuth, apiUpdateCartItem);
router.delete('/cart/:productId', apiRequireAuth, apiRemoveCartItem);
router.get('/wishlist', apiRequireAuth, apiWishlist);
router.post('/wishlist/toggle', apiRequireAuth, apiToggleWishlist);
router.post('/orders/place', apiRequireAuth, apiPlaceOrder);
router.get('/orders', apiRequireAuth, apiMyOrders);

module.exports = router;
