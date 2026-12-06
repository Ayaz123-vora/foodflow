require('dotenv').config();
const assert = require('assert');
const mongoose = require('mongoose');
const { io } = require('../../client/node_modules/socket.io-client');
const connectDB = require('../config/db');
const Restaurant = require('../models/Restaurant');
const FoodItem = require('../models/FoodItem');
const Order = require('../models/Order');
const Notification = require('../models/Notification');

const SOCKET_URL = `http://127.0.0.1:${process.env.PORT || 5005}`;
const BASE_API = `${SOCKET_URL}/api`;

async function apiReq(path, { method = 'GET', token, body } = {}) {
  const res = await fetch(`${BASE_API}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  return { status: res.status, data };
}

async function runRealtimeTest() {
  await connectDB();

  const custLogin = await apiReq('/auth/login', {
    method: 'POST',
    body: { email: 'customer1@foodflow.in', password: 'Customer@123' },
  });
  const ownerLogin = await apiReq('/auth/login', {
    method: 'POST',
    body: { email: 'owner1@foodflow.in', password: 'Restaurant@123' },
  });

  const custToken = custLogin.data.token;
  const ownerToken = ownerLogin.data.token;

  const rest = await Restaurant.findOne({ owner: ownerLogin.data.user._id });
  const food = await FoodItem.findOne({ restaurant: rest._id, isAvailable: true });
  const initialOrderCount = food.orderCount;

  const custSocket = io(SOCKET_URL, { auth: { token: custToken }, transports: ['websocket'] });
  const ownerSocket = io(SOCKET_URL, { auth: { token: ownerToken }, transports: ['websocket'] });

  await Promise.all([
    new Promise((res, rej) => {
      custSocket.on('connect', res);
      custSocket.on('connect_error', rej);
    }),
    new Promise((res, rej) => {
      ownerSocket.on('connect', res);
      ownerSocket.on('connect_error', rej);
    }),
  ]);

  let testOrderId = null;

  try {
    // Wait for restaurant to receive order:new
    const orderNewPromise = new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(new Error('Timeout waiting for order:new')), 5000);
      ownerSocket.once('order:new', (payload) => {
        clearTimeout(t);
        resolve(payload);
      });
    });

    const createRes = await apiReq('/orders', {
      method: 'POST',
      token: custToken,
      body: {
        restaurantId: rest._id,
        items: [{ foodItem: food._id, quantity: 2 }],
        deliveryAddress: {
          fullName: 'Aarav Mehta',
          phone: '9898011001',
          address: 'Flat 101, Green Park',
          city: 'Ahmedabad',
          state: 'Gujarat',
          postalCode: '380015',
        },
        paymentMethod: 'Cash on Delivery',
      },
    });
    assert.strictEqual(createRes.status, 201);
    testOrderId = createRes.data.data._id;

    const restEvent = await orderNewPromise;
    assert.strictEqual(restEvent.order._id, testOrderId);
    assert(restEvent.notification?.title?.includes('New Order'));
    console.log('PASS: Restaurant received real-time order:new + notification:', restEvent.notification.title);

    // Wait for customer to receive order:statusUpdated upon restaurant approval
    const statusUpdatePromise = new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(new Error('Timeout waiting for order:statusUpdated')), 5000);
      custSocket.once('order:statusUpdated', (payload) => {
        clearTimeout(t);
        resolve(payload);
      });
    });

    const approveRes = await apiReq(`/orders/${testOrderId}/status`, {
      method: 'PATCH',
      token: ownerToken,
      body: { orderStatus: 'Confirmed' },
    });
    assert.strictEqual(approveRes.status, 200);

    const custEvent = await statusUpdatePromise;
    assert.strictEqual(custEvent.order._id, testOrderId);
    assert.strictEqual(custEvent.order.orderStatus, 'Confirmed');
    assert(custEvent.notification?.message?.includes('approved & confirmed'));
    console.log('PASS: Customer received real-time approval notification:', custEvent.notification.message);

    // Verify persisted notification API
    const custNotifs = await apiReq('/notifications', { token: custToken });
    assert.strictEqual(custNotifs.status, 200);
    assert(custNotifs.data.data.some((n) => n.order === testOrderId));
    console.log('PASS: Notification persisted in MongoDB & returned via GET /api/notifications');
  } finally {
    custSocket.disconnect();
    ownerSocket.disconnect();
    if (testOrderId) {
      await Notification.deleteMany({ order: testOrderId });
      await Order.findByIdAndDelete(testOrderId);
      await FoodItem.findByIdAndUpdate(food._id, {
        $set: { orderCount: initialOrderCount },
      });
    }
    await mongoose.connection.close();
  }
}

runRealtimeTest().catch((err) => {
  console.error('Realtime test FAILED:', err);
  process.exit(1);
});
