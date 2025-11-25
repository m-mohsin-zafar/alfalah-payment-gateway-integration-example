const cfg = require('../config.cjs');

function validateConfig(req, res, next) {
  const missing = [];
  if (!cfg.MERCHANT_ID) missing.push('MERCHANT_ID');
  if (!cfg.STORE_ID) missing.push('STORE_ID');
  if (!cfg.MERCHANT_HASH) missing.push('MERCHANT_HASH');
  if (!cfg.KEY1) missing.push('KEY1');
  if (!cfg.KEY2) missing.push('KEY2');
  
  if (missing.length) {
    return res.status(500).json({ 
      error: 'Server configuration error', 
      missing: missing 
    });
  }
  
  next();
}

module.exports = { validateConfig };
