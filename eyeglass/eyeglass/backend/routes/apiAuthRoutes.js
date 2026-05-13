const express = require('express');
const { apiLogin, apiRegister, apiGetProfile, loginValidators, registerValidators } = require('../controllers/authController');
const handleValidation = require('../middleware/validate');
const { apiRequireAuth } = require('../middleware/auth');

const router = express.Router();

router.post('/register', registerValidators, handleValidation, apiRegister);
router.post('/login', loginValidators, handleValidation, apiLogin);
router.get('/me', apiRequireAuth, apiGetProfile);

module.exports = router;
