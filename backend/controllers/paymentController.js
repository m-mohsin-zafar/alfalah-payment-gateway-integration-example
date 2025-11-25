const axios = require('axios');
const cfg = require('../config.cjs');
const { encryptMapString } = require('../utils/encrypt.cjs');
const { saveOrder, getOrder } = require('../store.cjs');
const { getProductById } = require('../models/products.cjs');

/**
 * Initialize payment - handles handshake with bank and returns SSO form fields
 * POST /api/apg/init
 * body: { productId, transactionTypeId?, customer: { name, email, phone } }
 */
async function initPayment(req, res) {
  try {
    const { productId, transactionTypeId, customer } = req.body;
    
    // Validate required fields
    if (!productId) {
      return res.status(400).json({ error: 'Missing productId' });
    }
    if (!customer || !customer.name || !customer.email || !customer.phone) {
      return res.status(400).json({ error: 'Missing customer information (name, email, phone required)' });
    }

    // Get product and calculate amount
    const product = getProductById(productId);
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const amount = product.price;
    const txnRef = String(Date.now()) + String(Math.floor(Math.random() * 1000));
    
    // Save complete order details
    saveOrder(txnRef, {
      amount,
      product: {
        id: product.id,
        name: product.name,
        price: product.price
      },
      customer: {
        name: customer.name,
        email: customer.email,
        phone: customer.phone
      }
    });

    // Use transactionTypeId from request, default to 3 (Card)
    const TransactionTypeId = transactionTypeId || 3;

    // Step 1: Build handshake request
    const HS_ChannelId = cfg.CHANNEL_ID;
    const HS_IsRedirectionRequest = cfg.IS_REDIRECTION_REQUEST;
    const HS_ReturnURL = cfg.RETURN_URL;

    const mapString =
      `HS_ChannelId=${HS_ChannelId}` +
      `&HS_IsRedirectionRequest=${HS_IsRedirectionRequest}` +
      `&HS_MerchantId=${cfg.MERCHANT_ID}` +
      `&HS_StoreId=${cfg.STORE_ID}` +
      `&HS_ReturnURL=${HS_ReturnURL}` +
      `&HS_MerchantHash=${cfg.MERCHANT_HASH}` +
      `&HS_MerchantUsername=${cfg.MERCHANT_USERNAME}` +
      `&HS_MerchantPassword=${cfg.MERCHANT_PASSWORD}` +
      `&HS_TransactionReferenceNumber=${txnRef}`;

    const HS_RequestHash = encryptMapString(mapString);

    const hsFields = {
      HS_ChannelId,
      HS_IsRedirectionRequest,
      HS_ReturnURL,
      HS_MerchantId: cfg.MERCHANT_ID,
      HS_StoreId: cfg.STORE_ID,
      HS_MerchantHash: cfg.MERCHANT_HASH,
      HS_MerchantUsername: cfg.MERCHANT_USERNAME,
      HS_MerchantPassword: cfg.MERCHANT_PASSWORD,
      HS_TransactionReferenceNumber: txnRef,
      HS_RequestHash
    };

    console.log('Sending handshake to bank:', cfg.HS_URL);

    // Step 2: POST handshake to bank and get AuthToken
    const hsResp = await axios.post(cfg.HS_URL, new URLSearchParams(hsFields).toString(), {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Accept': 'application/json, text/plain, */*'
      },
      timeout: 15000
    });

    console.log('Handshake response:', hsResp.data);

    // Extract AuthToken from response
    let AuthToken = null;
    if (typeof hsResp.data === 'string') {
      try {
        const parsed = JSON.parse(hsResp.data);
        AuthToken = parsed.AuthToken || parsed.auth_token;
      } catch (e) {
        // Response may not be JSON
      }
    } else if (hsResp.data && hsResp.data.AuthToken) {
      AuthToken = hsResp.data.AuthToken;
    }

    if (!AuthToken) {
      console.error('No AuthToken received from handshake');
      return res.status(502).json({ 
        error: 'Handshake failed - no AuthToken', 
        response: hsResp.data 
      });
    }

    console.log('AuthToken received:', AuthToken.substring(0, 20) + '...');

    // Step 3: Build SSO request with AuthToken
    const RequestHashPlaceholder = '';
    const Currency = cfg.CURRENCY;
    const IsBIN = 0;

    const mapStringSSO =
      `AuthToken=${AuthToken}` +
      `&RequestHash=${RequestHashPlaceholder}` +
      `&ChannelId=${HS_ChannelId}` +
      `&Currency=${Currency}` +
      `&IsBIN=${IsBIN}` +
      `&ReturnURL=${HS_ReturnURL}` +
      `&MerchantId=${cfg.MERCHANT_ID}` +
      `&StoreId=${cfg.STORE_ID}` +
      `&MerchantHash=${cfg.MERCHANT_HASH}` +
      `&MerchantUsername=${cfg.MERCHANT_USERNAME}` +
      `&MerchantPassword=${cfg.MERCHANT_PASSWORD}` +
      `&TransactionTypeId=${TransactionTypeId}` +
      `&TransactionReferenceNumber=${txnRef}` +
      `&TransactionAmount=${amount}`;

    const RequestHash = encryptMapString(mapStringSSO);

    const ssoFields = {
      AuthToken,
      RequestHash,
      ChannelId: HS_ChannelId,
      Currency,
      IsBIN,
      ReturnURL: HS_ReturnURL,
      MerchantId: cfg.MERCHANT_ID,
      StoreId: cfg.STORE_ID,
      MerchantHash: cfg.MERCHANT_HASH,
      MerchantUsername: cfg.MERCHANT_USERNAME,
      MerchantPassword: cfg.MERCHANT_PASSWORD,
      TransactionTypeId,
      TransactionReferenceNumber: txnRef,
      TransactionAmount: amount
    };

    // Return SSO URL and fields for frontend to submit
    return res.json({ apgUrl: cfg.SSO_URL, fields: ssoFields });
    
  } catch (err) {
    console.error('Payment init error:', err?.message || err);
    if (err.response) {
      console.error('Bank response:', err.response.data);
    }
    return res.status(500).json({ 
      error: err.message || 'server error', 
      details: err.response?.data 
    });
  }
}

/**
 * Get order payment status from bank
 * GET /api/apg/order-status?orderId=xxx
 */
async function getOrderStatus(req, res) {
  try {
    const orderId = req.query.orderId;
    
    if (!orderId) {
      return res.status(400).json({ error: 'Missing orderId' });
    }

    const url = `${cfg.ORDER_STATUS_BASE}/${cfg.MERCHANT_ID}/${cfg.STORE_ID}/${orderId}`;
    console.log('Fetching order status from:', url);
    
    const response = await axios.get(url, { 
      timeout: 10000,
      headers: {
        'Accept': 'application/json'
      }
    });
    
    console.log('Order status response:', response.data);
    return res.json(JSON.parse(response.data));
    
  } catch (err) {
    console.error('Order status error:', err?.message || err);
    if (err.response) {
      console.error('Bank response:', err.response.data);
    }
    const status = err?.response?.status || 500;
    return res.status(status).json({ 
      error: err?.message || 'Failed to fetch order status', 
      details: err?.response?.data 
    });
  }
}

/**
 * Listener endpoint for IPN callbacks from bank
 * POST /api/apg/listener
 */
function handleListener(req, res) {
  try {
    const payload = {
      headers: req.headers,
      query: req.query,
      body: req.body,
      receivedAt: new Date().toISOString()
    };
    
    console.log('APG listener received payload:', JSON.stringify(payload, null, 2));
    
    res.status(200).json({ ok: true });
  } catch (err) {
    console.error('Listener error:', err?.message || err);
    res.status(500).json({ ok: false });
  }
}

module.exports = {
  initPayment,
  getOrderStatus,
  handleListener
};
