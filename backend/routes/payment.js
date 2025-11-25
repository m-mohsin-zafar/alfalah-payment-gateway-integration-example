const express = require('express');
const router = express.Router();
const { validateConfig } = require('../middleware/validateConfig');
const { initPayment, getOrderStatus, handleListener } = require('../controllers/paymentController');

// Apply config validation to all payment routes
router.use(validateConfig);

// Payment routes
router.post('/init', initPayment);
router.get('/order-status', getOrderStatus);
router.post('/listener', handleListener);

module.exports = router;
