const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '.env.local') });
dotenv.config({ path: path.resolve(__dirname, '.env') });

const cfg = {
  HS_URL: process.env.BAF_SANDBOX_HS_URL || process.env.BAF_HS_ENDPOINT || 'https://sandbox.bankalfalah.com/HS/HS/HS',
  SSO_URL: process.env.BAF_SANDBOX_SSO_URL || process.env.BAF_SSO_ENDPOINT || 'https://sandbox.bankalfalah.com/SSO/SSO/SSO',
  ORDER_STATUS_BASE: process.env.BAF_SANDBOX_ORDERSTATUS || process.env.BAF_ORDERSTATUS_ENDPOINT || 'https://sandbox.bankalfalah.com/HS/api/IPN/OrderStatus',

  MERCHANT_ID: process.env.BAF_MERCHANT_ID || process.env.BAF_MERCHANTID || '',
  STORE_ID: process.env.BAF_STORE_ID || process.env.BAF_STOREID || '',
  MERCHANT_HASH: process.env.BAF_MERCHANT_HASH || '',
  MERCHANT_USERNAME: process.env.BAF_MERCHANT_USERNAME || '',
  MERCHANT_PASSWORD: process.env.BAF_MERCHANT_PASSWORD || '',

  KEY1: process.env.BAF_KEY1 || '',
  KEY2: process.env.BAF_KEY2 || '',
  KEY_ENCODING: (process.env.BAF_KEY_ENCODING || 'utf8').toLowerCase(),

  RETURN_URL: process.env.BAF_RETURN_URL || 'http://localhost:3000/apg/payment-return',
  CHANNEL_ID: process.env.BAF_CHANNEL_ID || '1001',
  CURRENCY: process.env.BAF_CURRENCY || 'PKR',
  IS_REDIRECTION_REQUEST: process.env.BAF_IS_REDIRECTION_REQUEST ?? '1',
  TRANSACTION_TYPE_ID: process.env.BAF_TRANSACTION_TYPE_ID || '3'
};

module.exports = cfg;
