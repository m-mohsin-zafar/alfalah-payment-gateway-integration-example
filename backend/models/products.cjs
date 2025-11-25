// Sample product catalog
const products = [
  {
    id: 'prod_001',
    name: 'Wireless Bluetooth Headphones',
    description: 'Premium noise-cancelling headphones with 30-hour battery life',
    price: 8999,
    currency: 'PKR',
    image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400',
    category: 'Electronics',
    inStock: true
  },
  {
    id: 'prod_002',
    name: 'Smart Watch Series 5',
    description: 'Fitness tracker with heart rate monitor and GPS',
    price: 15999,
    currency: 'PKR',
    image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400',
    category: 'Electronics',
    inStock: true
  },
  {
    id: 'prod_003',
    name: 'Leather Messenger Bag',
    description: 'Handcrafted genuine leather bag for professionals',
    price: 6499,
    currency: 'PKR',
    image: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=400',
    category: 'Fashion',
    inStock: true
  },
  {
    id: 'prod_004',
    name: 'Portable Power Bank 20000mAh',
    description: 'Fast charging power bank with dual USB ports',
    price: 3999,
    currency: 'PKR',
    image: 'https://images.unsplash.com/photo-1609091839311-d5365f9ff1c5?w=400',
    category: 'Electronics',
    inStock: true
  }
];

function getAllProducts() {
  return products.filter(p => p.inStock);
}

function getProductById(id) {
  return products.find(p => p.id === id && p.inStock);
}

module.exports = {
  getAllProducts,
  getProductById
};
