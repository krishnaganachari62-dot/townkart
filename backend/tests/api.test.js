import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../src/index.js';
import { resetDemoDb } from '../src/db/store.js';

let server;
let baseUrl;

async function api(path, options = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  const data = await res.json();
  return { status: res.status, data };
}

describe('TownKart API End-to-End Tests', () => {
  before(async () => {
    resetDemoDb();
    const app = createApp();
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, resolve));
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}/api`;
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it('GET /health returns ok', async () => {
    const { status, data } = await api('/health');
    assert.equal(status, 200);
    assert.equal(data.status, 'ok');
  });

  it('GET /public/shops filters by town Guledgudda', async () => {
    const { status, data } = await api('/public/shops?town=Guledgudda');
    assert.equal(status, 200);
    assert.ok(data.shops.length >= 5);
    assert.ok(data.shops.every((s) => s.town === 'Guledgudda'));
  });

  it('RBAC blocks unauthenticated access to /admin/dashboard and customer access to /admin/dashboard', async () => {
    const unauth = await api('/admin/dashboard');
    assert.equal(unauth.status, 401);

    const login = await api('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ mobile: '9900000002', password: 'demo1234' }),
    });
    assert.equal(login.status, 200);
    const custToken = login.data.token;

    const forbidden = await api('/admin/dashboard', {
      headers: { Authorization: `Bearer ${custToken}` },
    });
    assert.equal(forbidden.status, 403);
  });

  it('Full Order Lifecycle: Customer places order -> Merchant accepts & prepares -> Delivery delivers -> Admin sees dashboard', async () => {
    // 1. Customer login
    const custLogin = await api('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ mobile: '9900000002', password: 'demo1234' }),
    });
    const custToken = custLogin.data.token;

    // 2. Place delivery order at Sri Banashankari Kirana (shop-01)
    const placeRes = await api('/customer/orders', {
      method: 'POST',
      headers: { Authorization: `Bearer ${custToken}` },
      body: JSON.stringify({
        shop_id: 'shop-01',
        fulfillment_type: 'delivery',
        payment_method: 'cod',
        delivery_address: 'Near KEB Circle, Guledgudda',
        customer_phone: '9900000002',
        items: [{ product_id: 'prod-01', quantity: 1 }],
      }),
    });
    assert.equal(placeRes.status, 201);
    const orderId = placeRes.data.order.id;
    assert.equal(placeRes.data.order.status, 'PLACED');

    // 3. Merchant login & accept + prepare + assign delivery partner
    const merchLogin = await api('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ mobile: '9900000003', password: 'demo1234' }),
    });
    const merchToken = merchLogin.data.token;

    const acceptRes = await api(`/merchant/orders/${orderId}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${merchToken}` },
      body: JSON.stringify({ status: 'ACCEPTED', delivery_partner_id: '11111111-1111-1111-1111-111111111105' }),
    });
    assert.equal(acceptRes.status, 200);
    assert.equal(acceptRes.data.order.status, 'ACCEPTED');

    const prepRes = await api(`/merchant/orders/${orderId}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${merchToken}` },
      body: JSON.stringify({ status: 'PREPARING' }),
    });
    assert.equal(prepRes.status, 200);

    // 4. Delivery partner marks OUT_FOR_DELIVERY -> DELIVERED
    const dpLogin = await api('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ mobile: '9900000005', password: 'demo1234' }),
    });
    const dpToken = dpLogin.data.token;

    const outRes = await api(`/delivery/assignments/${orderId}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${dpToken}` },
      body: JSON.stringify({ status: 'OUT_FOR_DELIVERY' }),
    });
    assert.equal(outRes.status, 200);

    const delivRes = await api(`/delivery/assignments/${orderId}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${dpToken}` },
      body: JSON.stringify({ status: 'DELIVERED' }),
    });
    assert.equal(delivRes.status, 200);
    assert.equal(delivRes.data.order.status, 'DELIVERED');

    // 5. Super Admin dashboard check
    const adminLogin = await api('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ mobile: '9900000001', password: 'demo1234' }),
    });
    const adminToken = adminLogin.data.token;
    const dashRes = await api('/admin/dashboard', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(dashRes.status, 200);
    assert.ok(dashRes.data.counts.completed_orders >= 2);
  });
});
