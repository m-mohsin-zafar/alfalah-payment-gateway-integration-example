// Simple in-memory order store for demo (CommonJS version)
const orders = new Map();

function saveOrder(orderId, orderData) {
  orders.set(String(orderId), {
    ...orderData,
    createdAt: new Date().toISOString()
  });
}

function getOrder(orderId) {
  return orders.get(String(orderId)) || null;
}

function deleteOrder(orderId) {
  orders.delete(String(orderId));
}

module.exports = { saveOrder, getOrder, deleteOrder };
