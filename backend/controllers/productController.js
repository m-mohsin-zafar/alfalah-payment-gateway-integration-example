const { getAllProducts, getProductById } = require('../models/products.cjs');

/**
 * Get all products
 * GET /api/products
 */
function getProducts(req, res) {
  try {
    const products = getAllProducts();
    res.json(products);
  } catch (err) {
    console.error('Get products error:', err?.message || err);
    res.status(500).json({ error: 'Failed to fetch products' });
  }
}

/**
 * Get single product by ID
 * GET /api/products/:id
 */
function getProduct(req, res) {
  try {
    const product = getProductById(req.params.id);
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }
    res.json(product);
  } catch (err) {
    console.error('Get product error:', err?.message || err);
    res.status(500).json({ error: 'Failed to fetch product' });
  }
}

module.exports = {
  getProducts,
  getProduct
};
