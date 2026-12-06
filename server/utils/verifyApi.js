require('dotenv').config();
const http = require('http');
const assert = require('assert');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const app = require('../app');
const Restaurant = require('../models/Restaurant');
const FoodItem = require('../models/FoodItem');
const Order = require('../models/Order');
const Review = require('../models/Review');

let baseUrl = '';

async function request(path, { method = 'GET', token, body } = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

async function runVerification() {
  await connectDB();

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}/api`;

  let createdOrderId = null;
  let createdReviewId = null;

  try {
    console.log('1. Health & Public Endpoints...');
    const health = await request('/health');
    assert.strictEqual(health.status, 200);
    assert.strictEqual(health.data.success, true);

    const restList = await request('/restaurants?search=Pizza&page=1&limit=5');
    assert.strictEqual(restList.status, 200);
    assert(restList.data.data.length >= 1, 'Expected pizza restaurants');
    assert(restList.data.totalPages >= 1);

    const foodsList = await request('/foods?vegetarian=true&availableOnly=true');
    assert.strictEqual(foodsList.status, 200);
    assert(foodsList.data.data.length >= 1);

    console.log('2. Authentication & Password Hash Non-Exposure...');
    const custLogin = await request('/auth/login', {
      method: 'POST',
      body: { email: 'customer1@foodflow.in', password: 'Customer@123' },
    });
    assert.strictEqual(custLogin.status, 200);
    assert(custLogin.data.token);
    assert.strictEqual(custLogin.data.user.password, undefined);
    const custToken = custLogin.data.token;

    const cust2Login = await request('/auth/login', {
      method: 'POST',
      body: { email: 'customer2@foodflow.in', password: 'Customer@123' },
    });
    const cust2Token = cust2Login.data.token;

    const owner1Login = await request('/auth/login', {
      method: 'POST',
      body: { email: 'owner1@foodflow.in', password: 'Restaurant@123' },
    });
    const owner1Token = owner1Login.data.token;

    const owner2Login = await request('/auth/login', {
      method: 'POST',
      body: { email: 'owner2@foodflow.in', password: 'Restaurant@123' },
    });
    const owner2Token = owner2Login.data.token;

    const adminLogin = await request('/auth/login', {
      method: 'POST',
      body: { email: 'admin@foodflow.in', password: 'Admin@123' },
    });
    const adminToken = adminLogin.data.token;

    console.log('3. Unauthenticated & Role-Based Security Tests...');
    assert.strictEqual((await request('/auth/me')).status, 401);
    assert.strictEqual((await request('/orders/my')).status, 401);
    assert.strictEqual((await request('/dashboard/admin', { token: custToken })).status, 403);
    assert.strictEqual((await request('/dashboard/admin', { token: owner1Token })).status, 403);
    assert.strictEqual(
      (
        await request('/restaurants', {
          method: 'POST',
          token: custToken,
          body: { name: 'Fake Rest' },
        })
      ).status,
      403
    );

    console.log('4. Ownership Authorization Tests...');
    const myRest1 = await Restaurant.findOne({ owner: owner1Login.data.user._id });
    const myRest2 = await Restaurant.findOne({ owner: owner2Login.data.user._id });
    const foodRest2 = await FoodItem.findOne({ restaurant: myRest2._id, isAvailable: true });

    const hijackRest = await request(`/restaurants/${myRest2._id}`, {
      method: 'PATCH',
      token: owner1Token,
      body: { name: 'Hacked Name' },
    });
    assert.strictEqual(hijackRest.status, 403);

    const hijackFood = await request(`/foods/${foodRest2._id}`, {
      method: 'PATCH',
      token: owner1Token,
      body: { price: 1 },
    });
    assert.strictEqual(hijackFood.status, 403);

    console.log('5. Order Business Rules & Backend Price Verification...');
    const closedRest = await Restaurant.findOne({ isOpen: false });
    const closedFood = await FoodItem.findOne({ restaurant: closedRest._id, isAvailable: true });
    const closedOrderAttempt = await request('/orders', {
      method: 'POST',
      token: custToken,
      body: {
        restaurantId: closedRest._id,
        items: [{ foodItem: closedFood._id, quantity: 2 }],
        deliveryAddress: {
          fullName: 'Aarav',
          phone: '9898011001',
          address: '101 Park',
          city: 'Delhi',
          state: 'Delhi',
          postalCode: '110001',
        },
      },
    });
    assert.strictEqual(closedOrderAttempt.status, 400);

    const unavailFood = await FoodItem.findOne({ restaurant: myRest1._id, isAvailable: false });
    const unavailAttempt = await request('/orders', {
      method: 'POST',
      token: custToken,
      body: {
        restaurantId: myRest1._id,
        items: [{ foodItem: unavailFood._id, quantity: 1 }],
        deliveryAddress: {
          fullName: 'Aarav',
          phone: '9898011001',
          address: '101 Park',
          city: 'Ahmedabad',
          state: 'Gujarat',
          postalCode: '380015',
        },
      },
    });
    assert.strictEqual(unavailAttempt.status, 400);

    // Price tampering + customization + coupon check on Bella Napoli (myRest2)
    const customPizza = await FoodItem.findOne({
      restaurant: myRest2._id,
      'customizations.0': { $exists: true },
    });

    const validOrderRes = await request('/orders', {
      method: 'POST',
      token: custToken,
      body: {
        restaurantId: myRest2._id,
        items: [
          {
            foodItem: customPizza._id,
            price: 1, // Attempted price tampering from frontend!
            quantity: 1,
            selectedCustomizations: [
              { groupName: 'Size', optionName: 'Medium (10")', extraPrice: 0 },
            ],
          },
        ],
        deliveryAddress: {
          fullName: 'Aarav Mehta',
          phone: '9898011001',
          address: 'Flat 101, Green Park',
          city: 'Mumbai',
          state: 'Maharashtra',
          postalCode: '400001',
        },
        paymentMethod: 'Demo Card',
        couponCode: 'FOODFLOW50',
      },
    });
    assert.strictEqual(validOrderRes.status, 201);
    const createdOrder = validOrderRes.data.data;
    createdOrderId = createdOrder._id;

    // Verify backend computed authoritative price (320 + 100 = 420, + 35 fee - 50 coupon = 405)
    assert.strictEqual(createdOrder.subtotal, customPizza.price + 100);
    assert.strictEqual(createdOrder.discount, 50);
    assert.strictEqual(
      createdOrder.totalAmount,
      customPizza.price + 100 + myRest2.deliveryFee - 50
    );

    // Another customer cannot view this order
    const otherCustOrder = await request(`/orders/${createdOrderId}`, {
      token: cust2Token,
    });
    assert.strictEqual(otherCustOrder.status, 403);

    // Owner 1 cannot update Owner 2's order
    const otherOwnerUpdate = await request(`/orders/${createdOrderId}/status`, {
      method: 'PATCH',
      token: owner1Token,
      body: { orderStatus: 'Confirmed' },
    });
    assert.strictEqual(otherOwnerUpdate.status, 403);

    console.log('6. Order Status Workflow & Invalid Transition Prevention...');
    for (const next of ['Confirmed', 'Preparing', 'Ready', 'Out for Delivery', 'Delivered']) {
      const stepRes = await request(`/orders/${createdOrderId}/status`, {
        method: 'PATCH',
        token: owner2Token,
        body: { orderStatus: next },
      });
      assert.strictEqual(stepRes.status, 200);
      assert.strictEqual(stepRes.data.data.orderStatus, next);
    }

    const invalidTransition = await request(`/orders/${createdOrderId}/status`, {
      method: 'PATCH',
      token: owner2Token,
      body: { orderStatus: 'Preparing' },
    });
    assert.strictEqual(invalidTransition.status, 400);

    console.log('7. Review & Dashboard Aggregations...');
    const reviewRes = await request('/reviews', {
      method: 'POST',
      token: custToken,
      body: {
        orderId: createdOrderId,
        rating: 5,
        comment: 'Verification test review - amazing pizza!',
      },
    });
    assert.strictEqual(reviewRes.status, 201);
    createdReviewId = reviewRes.data.data._id;

    const restDash = await request('/dashboard/restaurant', { token: owner1Token });
    assert.strictEqual(restDash.status, 200);
    assert(restDash.data.data.totalOrders > 0);

    const adminDash = await request('/dashboard/admin', { token: adminToken });
    assert.strictEqual(adminDash.status, 200);
    assert(adminDash.data.data.totalCustomers >= 30);
    assert(adminDash.data.data.totalRestaurants >= 8);
    assert(adminDash.data.data.totalOrders >= 50);

    console.log('ALL API & SECURITY VERIFICATION CHECKS PASSED!');
  } finally {
    if (createdReviewId) await Review.findByIdAndDelete(createdReviewId);
    if (createdOrderId) await Order.findByIdAndDelete(createdOrderId);
    server.close();
    await mongoose.connection.close();
  }
}

runVerification().catch((err) => {
  console.error('Verification FAILED:', err);
  process.exit(1);
});
