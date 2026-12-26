const assert = require('assert');

const BASE_URL = 'http://localhost:5050/api';

async function runQASuite() {
  console.log('====================================================');
  console.log('🧪 HAMPERS & HUGS - AUTOMATED QA TEST SUITE');
  console.log('====================================================\n');

  let passed = 0;
  let failed = 0;

  async function test(name, fn) {
    try {
      await fn();
      console.log(`✅ [PASS] ${name}`);
      passed++;
    } catch (err) {
      console.error(`❌ [FAIL] ${name}`);
      console.error(`   Error: ${err.message}`);
      failed++;
    }
  }

  // 1. Health & Server Connectivity
  await test('1. Health check endpoint returns 200 and online status', async () => {
    const res = await fetch(`${BASE_URL}/health`);
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.status, 'online');
    assert.strictEqual(data.service, 'Hampers & Hugs API');
  });

  // 2. Settings & Payment Config
  let storeSettings;
  await test('2. Store settings endpoint returns configured thresholds & packaging', async () => {
    const res = await fetch(`${BASE_URL}/settings`);
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.success, true);
    assert.ok(data.settings.packagingOptions.length > 0);
    assert.ok(data.settings.ribbonOptions.length > 0);
    assert.strictEqual(data.settings.freeShippingThreshold, 1499);
    storeSettings = data.settings;
  });

  await test('3. Payment configuration endpoint reports Razorpay disabled when keys are unset', async () => {
    const res = await fetch(`${BASE_URL}/payment/config`);
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.success, true);
    assert.strictEqual(data.razorpay.enabled, false);
    assert.strictEqual(data.cod.enabled, false);
    assert.strictEqual(data.whatsapp.enabled, true);
  });

  // 3. Products & Builder Catalog
  let sampleReadyMade;
  let sampleBuilderItem;
  await test('4. Get Ready-Made Hampers returns active hampers', async () => {
    const res = await fetch(`${BASE_URL}/products?type=ready_made&limit=10`);
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.success, true);
    assert.ok(data.products.length > 0);
    sampleReadyMade = data.products[0];
    assert.strictEqual(sampleReadyMade.isReadyMadeHamper, true);
  });

  await test('5. Get Single Product by Slug returns valid product details', async () => {
    assert.ok(sampleReadyMade, 'Sample ready-made product must exist');
    const res = await fetch(`${BASE_URL}/products/${sampleReadyMade.slug}`);
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.success, true);
    assert.strictEqual(data.product.name, sampleReadyMade.name);
  });

  await test('6. Get Builder Catalog returns only in-stock builder eligible items', async () => {
    const res = await fetch(`${BASE_URL}/products/builder/catalog`);
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.success, true);
    assert.ok(data.items.length > 0);
    sampleBuilderItem = data.items[0];
    // Verify all items have isBuilderItem = true and stock > 0
    for (const item of data.items) {
      assert.strictEqual(item.isBuilderItem, true);
      assert.ok(item.stock > 0);
    }
  });

  // 4. Admin Security & Authentication
  let adminToken;
  await test('7. Admin login with incorrect credentials returns 401 Unauthorized', async () => {
    const res = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'WrongPassword999!' }),
    });
    assert.strictEqual(res.status, 401);
    const data = await res.json();
    assert.strictEqual(data.success, false);
  });

  await test('8. Accessing protected admin stats without token returns 401', async () => {
    const res = await fetch(`${BASE_URL}/orders/stats/summary`);
    assert.strictEqual(res.status, 401);
  });

  await test('9. Accessing protected admin stats with invalid token returns 401', async () => {
    const res = await fetch(`${BASE_URL}/orders/stats/summary`, {
      headers: { Authorization: 'Bearer invalid_fake_token_123' },
    });
    assert.strictEqual(res.status, 401);
  });

  await test('10. Admin login with correct credentials returns 200 and JWT token', async () => {
    const res = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: process.env.ADMIN_USERNAME || 'admin', password: process.env.ADMIN_PASSWORD }),
    });
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.success, true);
    assert.ok(data.token);
    assert.strictEqual(data.admin.username, 'admin');
    adminToken = data.token;
  });

  await test('11. Protected admin stats summary returns 200 with valid token', async () => {
    assert.ok(adminToken, 'Admin token is required');
    const res = await fetch(`${BASE_URL}/orders/stats/summary`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.success, true);
    assert.ok('totalOrders' in data.stats);
  });

  // 5. Order Creation & Server-side Price / Stock Validation
  await test('12. Order creation fails if customer name/phone is missing (400)', async () => {
    const res = await fetch(`${BASE_URL}/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customer: { name: '', phone: '' },
        shippingAddress: { street: '123 St', city: 'Delhi', state: 'Delhi', pincode: '110001' },
        items: [{ itemType: 'ready_made', productId: sampleReadyMade._id, quantity: 1 }],
      }),
    });
    assert.strictEqual(res.status, 400);
  });

  await test('13. Order creation fails if items list is empty (400)', async () => {
    const res = await fetch(`${BASE_URL}/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customer: { name: 'Rohan', phone: '9876543210' },
        shippingAddress: { street: '123 St', city: 'Delhi', state: 'Delhi', pincode: '110001' },
        items: [],
      }),
    });
    assert.strictEqual(res.status, 400);
  });

  await test('14. Order creation fails if COD is requested while disabled in settings (400)', async () => {
    const res = await fetch(`${BASE_URL}/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customer: { name: 'Rohan', phone: '9876543210' },
        shippingAddress: { street: '123 St', city: 'Delhi', state: 'Delhi', pincode: '110001' },
        items: [{ itemType: 'ready_made', productId: sampleReadyMade._id, price: sampleReadyMade.price, quantity: 1 }],
        paymentMethod: 'cod',
      }),
    });
    assert.strictEqual(res.status, 400);
    const data = await res.json();
    assert.strictEqual(data.success, false);
    assert.ok(data.message.toLowerCase().includes('disabled'));
  });

  await test('15. Order creation calculates accurate server-side price even if client price is tampered', async () => {
    // Client sends price = 1 for a product that costs 999 or more
    const tamperedPrice = 1;
    const res = await fetch(`${BASE_URL}/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customer: { name: 'Priya Mehra', phone: '9988776655', email: 'priya@test.com' },
        shippingAddress: { street: '45 Rose Villa, Park Street', city: 'Kolkata', state: 'West Bengal', pincode: '700016' },
        items: [{
          itemType: 'ready_made',
          productId: sampleReadyMade._id,
          name: sampleReadyMade.name,
          price: tamperedPrice, // Attempted price tampering
          quantity: 1,
        }],
        paymentMethod: 'whatsapp',
      }),
    });
    assert.strictEqual(res.status, 201);
    const data = await res.json();
    assert.strictEqual(data.success, true);
    // Server must have overridden tampered price with sampleReadyMade.price
    assert.strictEqual(data.order.items[0].price, sampleReadyMade.price);
    assert.strictEqual(data.order.subtotal, sampleReadyMade.price);
  });

  let createdCustomOrder;
  await test('16. Bespoke custom hamper order calculates packaging fee and shipping fee accurately', async () => {
    assert.ok(sampleBuilderItem, 'Builder item is required');
    const boxOption = storeSettings.packagingOptions[0]; // e.g. 150
    const expectedSubtotal = sampleBuilderItem.price * 2;
    const expectedPackagingFee = boxOption.price;
    const itemsTotal = expectedSubtotal + expectedPackagingFee;
    const expectedShipping = itemsTotal >= storeSettings.freeShippingThreshold ? 0 : storeSettings.defaultShippingFee;
    const expectedGrandTotal = itemsTotal + expectedShipping;

    const res = await fetch(`${BASE_URL}/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customer: { name: 'Vikram Seth', phone: '9811223344' },
        shippingAddress: { street: 'Flat 12B, Marine Drive', city: 'Mumbai', state: 'Maharashtra', pincode: '400020' },
        isGift: true,
        giftRecipient: {
          name: 'Meera Seth',
          phone: '9822334455',
          giftMessage: 'Happy Anniversary to my soulmate!',
        },
        items: [
          {
            itemType: 'custom_hamper',
            name: 'Bespoke Anniversary Hamper',
            quantity: 1,
            customHamperDetails: {
              occasion: 'Anniversary',
              recipient: 'For Her',
              budgetTier: 1499,
              giftBox: boxOption,
              ribbon: storeSettings.ribbonOptions[0],
              greetingCard: { name: 'Complimentary Card', price: 0, cardMessage: 'Happy Anniversary!' },
              selectedItems: [
                {
                  productId: sampleBuilderItem._id,
                  name: sampleBuilderItem.name,
                  price: sampleBuilderItem.price,
                  quantity: 2,
                },
              ],
            },
          },
        ],
        paymentMethod: 'whatsapp',
      }),
    });

    assert.strictEqual(res.status, 201);
    const data = await res.json();
    assert.strictEqual(data.success, true);
    assert.strictEqual(data.order.subtotal, expectedSubtotal);
    assert.strictEqual(data.order.packagingFee, expectedPackagingFee);
    assert.strictEqual(data.order.shippingFee, expectedShipping);
    assert.strictEqual(data.order.grandTotal, expectedGrandTotal);
    assert.ok(data.order.orderId.startsWith('HNH-'));
    createdCustomOrder = data.order;
  });

  await test('17. Fetching order by unique orderId returns complete gift details', async () => {
    assert.ok(createdCustomOrder, 'Created custom order is required');
    const res = await fetch(`${BASE_URL}/orders/${createdCustomOrder.orderId}`);
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.success, true);
    assert.strictEqual(data.order.orderId, createdCustomOrder.orderId);
    assert.strictEqual(data.order.isGift, true);
    assert.strictEqual(data.order.giftRecipient.name, 'Meera Seth');
  });

  // 6. Admin Order Status Update
  await test('18. Admin can update order status (e.g. to Packed or Processing)', async () => {
    assert.ok(adminToken, 'Admin token required');
    assert.ok(createdCustomOrder, 'Order ID required');

    const res = await fetch(`${BASE_URL}/orders/${createdCustomOrder._id}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ orderStatus: 'Packed' }),
    });
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.success, true);
    assert.strictEqual(data.order.orderStatus, 'Packed');
  });

  // 7. Admin Settings Update (Packaging & Delivery Fee)
  await test('19. Admin can update delivery fees and packaging options in store settings', async () => {
    assert.ok(adminToken, 'Admin token required');

    const updatedOptions = [...storeSettings.packagingOptions];
    updatedOptions[0].price = 160; // Update price from 150 to 160

    const res = await fetch(`${BASE_URL}/settings`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        ...storeSettings,
        defaultShippingFee: 109,
        packagingOptions: updatedOptions,
      }),
    });

    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.success, true);
    assert.strictEqual(data.settings.defaultShippingFee, 109);
    assert.strictEqual(data.settings.packagingOptions[0].price, 160);

    // Revert back cleanly to standard
    await fetch(`${BASE_URL}/settings`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        ...storeSettings,
        defaultShippingFee: 99,
        packagingOptions: storeSettings.packagingOptions,
      }),
    });
  });

  // 8. Admin Product CRUD
  let createdProductId;
  await test('20. Admin can create, read, update, and delete a product', async () => {
    assert.ok(adminToken, 'Admin token required');

    // Create
    const createRes = await fetch(`${BASE_URL}/products`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        name: 'QA Test Hamper Luxury Edition',
        description: 'Test hamper created by automated test suite',
        price: 899,
        category: "Girls' Hampers",
        stock: 15,
        isReadyMadeHamper: true,
      }),
    });
    assert.strictEqual(createRes.status, 201);
    const createData = await createRes.json();
    assert.strictEqual(createData.success, true);
    createdProductId = createData.product._id;

    // Update
    const updateRes = await fetch(`${BASE_URL}/products/${createdProductId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        price: 949,
        stock: 22,
      }),
    });
    assert.strictEqual(updateRes.status, 200);
    const updateData = await updateRes.json();
    assert.strictEqual(updateData.product.price, 949);
    assert.strictEqual(updateData.product.stock, 22);

    // Delete
    const deleteRes = await fetch(`${BASE_URL}/products/${createdProductId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.strictEqual(deleteRes.status, 200);

    // Verify deletion
    const verifyRes = await fetch(`${BASE_URL}/products/${createdProductId}`);
    assert.strictEqual(verifyRes.status, 404);
  });

  console.log('\n====================================================');
  console.log(`🏁 QA SUITE RESULTS: ${passed} PASSED | ${failed} FAILED`);
  console.log('====================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runQASuite().catch((err) => {
  console.error('Fatal Test Suite Error:', err);
  process.exit(1);
});
