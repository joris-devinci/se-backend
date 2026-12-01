import test from 'node:test';
import assert from 'node:assert/strict';
import { createCartStore } from '../src/context/cartStore.js';
import { createApiClient } from '../src/api/client.js';
import { createCartApi } from '../src/api/cart.js';
import { readCart } from '../src/data/backend.js';

const item = { id: 12, amount: 1, shoeId: 3, shoeName: 'Server shoe', shoePrice: 99.99 };
const cart = (items = [], userId = 7) => ({ id: 2, userId, items });
const deferred = () => { let resolve; const promise = new Promise(done => { resolve = done; }); return { promise, resolve }; };

test('real service calls drive load, add, step changes and 204 delete followed by GET', async () => {
  let saved = cart();
  const calls = [];
  const api = createCartApi(createApiClient({ baseUrl: 'http://backend.invalid', fetchImpl: async (url, options) => {
    const path = new URL(url).pathname;
    calls.push([options.method, path, options.body ? JSON.parse(options.body) : undefined]);
    assert.equal(options.credentials, 'include');
    if (options.method === 'POST') saved = cart([{ ...item, amount: JSON.parse(options.body).amount }]);
    if (path.endsWith('/increase')) saved = cart([{ ...item, amount: saved.items[0].amount + 1 }]);
    if (path.endsWith('/decrease')) saved = cart([{ ...item, amount: saved.items[0].amount - 1 }]);
    if (options.method === 'DELETE') { saved = cart(); return new Response(null, { status: 204 }); }
    return Response.json(saved);
  }}));
  const store = createCartStore(api);
  assert.equal((await store.mutate('addItem', { shoeId: 3, amount: 2 })).ok, false);
  assert.equal(calls.length, 0);
  store.setOwner(7); await store.load();
  assert.deepEqual(store.getSnapshot().cart.items, []);
  assert.equal((await store.mutate('addItem', { shoeId: 3, amount: 2 })).ok, true);
  assert.equal(store.getSnapshot().cart.items[0].amount, 2);
  await store.mutate('increaseItem', 12);
  assert.equal(store.getSnapshot().cart.items[0].amount, 3);
  await store.mutate('decreaseItem', 12);
  assert.equal(store.getSnapshot().cart.items[0].amount, 2);
  await store.mutate('removeItem', 12);
  assert.deepEqual(store.getSnapshot().cart.items, []);
  assert.deepEqual(calls.map(([method, path]) => [method, path]), [
    ['GET', '/cart/7'], ['POST', '/cart/7/items'], ['PUT', '/cart/7/items/12/increase'],
    ['PUT', '/cart/7/items/12/decrease'], ['DELETE', '/cart/7/items/12'], ['GET', '/cart/7'],
  ]);
  assert.deepEqual(calls[1][2], { shoeId: 3, amount: 2 });
});

test('pending writes leave server state intact and block duplicate or overlapping changes', async () => {
  const pending = deferred(); let writes = 0;
  const store = createCartStore({ get: async () => cart([item]), increaseItem: async () => { writes++; return pending.promise; } });
  store.setOwner(7); await store.load();
  const first = store.mutate('increaseItem', 12);
  assert.equal(store.getSnapshot().busy, true);
  assert.equal(store.getSnapshot().cart.items[0].amount, 1);
  assert.equal((await store.mutate('increaseItem', 12)).ok, false);
  pending.resolve(cart([{ ...item, amount: 2 }]));
  assert.equal((await first).ok, true);
  assert.equal(writes, 1);
  assert.equal(store.getSnapshot().cart.items[0].amount, 2);
});

test('logout or an account switch discards stale reads and writes', async () => {
  const pending = deferred();
  const store = createCartStore({ get: async id => cart([], Number(id)), addItem: () => pending.promise });
  store.setOwner(7); await store.load();
  const first = store.mutate('addItem', { shoeId: 3, amount: 1 });
  store.setOwner(8); await store.load();
  pending.resolve(cart([item]));
  assert.equal((await first).ok, false);
  assert.equal(store.getSnapshot().cart.userId, 8);
  store.setOwner(null);
  assert.equal(store.getSnapshot().cart, null);
  const read = deferred();
  const another = createCartStore({ get: () => read.promise });
  another.setOwner(7); const loading = another.load(); another.setOwner(null);
  read.resolve(cart([item])); await loading;
  assert.equal(another.getSnapshot().cart, null);
});

test('a failed write requires reconciliation and never claims an optimistic success', async () => {
  let writes = 0;
  const store = createCartStore({ get: async () => cart([item]), increaseItem: async () => { writes++; throw new Error('Connection lost'); } });
  store.setOwner(7); await store.load();
  assert.equal((await store.mutate('increaseItem', 12)).ok, false);
  assert.equal(store.getSnapshot().cart.items[0].amount, 1);
  assert.equal(store.getSnapshot().needsRefresh, true);
  await store.mutate('increaseItem', 12);
  assert.equal(writes, 1);
  await store.load();
  assert.equal(store.getSnapshot().needsRefresh, false);
});

test('missing cart items or another account response is an error, never an empty cart', async () => {
  assert.throws(() => readCart({ id: 2, userId: 7, items: null }, 7));
  assert.throws(() => readCart(cart([item], 8), 7));
  assert.throws(() => readCart(cart([{ ...item, amount: -1 }]), 7));
  const store = createCartStore({ get: async () => ({ id: 2, userId: 7 }) });
  store.setOwner(7); await store.load();
  assert.equal(store.getSnapshot().status, 'error');
  assert.equal(store.getSnapshot().cart, null);
});

test('pay posts once without a body and reloads the persisted cart after 204', async () => {
  const calls = [];
  let paid = false;
  const api = createCartApi(createApiClient({ baseUrl: 'http://backend.invalid', fetchImpl: async (url, options) => {
    calls.push([options.method, new URL(url).pathname]);
    if (options.method === 'POST') {
      assert.equal(options.body, undefined);
      assert.equal(options.credentials, 'include');
      paid = true;
      return new Response(null, { status: 204 });
    }
    return Response.json(cart(paid ? [] : [item]));
  }}));
  const store = createCartStore(api);
  store.setOwner(7); await store.load();
  assert.equal((await store.mutate('pay')).ok, true);
  assert.deepEqual(store.getSnapshot().cart.items, []);
  assert.deepEqual(calls, [['GET', '/cart/7'], ['POST', '/cart/7/pay'], ['GET', '/cart/7']]);
});

test('pay blocks overlapping requests and preserves the cart on a stock conflict', async () => {
  const pending = deferred(); let payments = 0;
  const store = createCartStore({ get: async () => cart([item]), pay: async () => { payments++; await pending.promise; throw new Error('Not enough stock available for this item.'); } });
  store.setOwner(7); await store.load();
  const payment = store.mutate('pay');
  assert.equal((await store.mutate('pay')).ok, false);
  pending.resolve();
  assert.equal((await payment).ok, false);
  assert.equal(payments, 1);
  assert.deepEqual(store.getSnapshot().cart.items, [item]);
  assert.equal(store.getSnapshot().needsRefresh, true);
});
