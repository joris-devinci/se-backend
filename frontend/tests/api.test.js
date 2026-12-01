import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ApiError, apiConfig, createApiClient, createAuthApi, createProductsApi, createCartApi, createProfileApi, createUsersApi, createOrdersApi } from '../src/api/index.js';

const specification = JSON.parse(readFileSync(new URL('../docs/backend-openapi.json', import.meta.url)));
const cartResponse = { id: 1, userId: 7, items: [{ id: 12, amount: 2, shoeId: 3, shoeName: 'Test shoe', shoePrice: 59.99 }] };

function recorder() {
  const calls = [];
  const client = createApiClient({ baseUrl: 'https://backend.invalid/', getCsrfToken: () => 'csrf-test',
    fetchImpl: async (url, options) => {
      calls.push({ url, ...options });
      if (new URL(url).pathname.startsWith('/cart/')) return Response.json(cartResponse);
      if (options.method === 'DELETE' || new URL(url).pathname === '/user/logout') return new Response(null, { status: 200 });
      return Response.json({ accepted: true });
    },
  });
  return { client, calls };
}

function operationFor(call) {
  const pathname = new URL(call.url).pathname;
  // Match current shoe URLs to the unchanged historical Swagger schemas.
  const archivedPathname = pathname.replace(/^\/shoes(?=\/|$)/, '/api/shoes');
  const match = Object.entries(specification.paths).find(([path]) => {
    const expression = `^${path.replace(/\{[^}]+\}/g, '(-?\\d+)')}$`;
    return new RegExp(expression).test(archivedPathname);
  });
  assert.ok(match, `Undocumented backend path: ${pathname}`);
  const operation = match[1][call.method.toLowerCase()];
  assert.ok(operation, `Undocumented backend method: ${call.method} ${match[0]}`);
  return { key: `${call.method} ${match[0]}`, operation };
}

function checkRequest(call, operation) {
  const requestSchema = operation.requestBody?.content?.['application/json']?.schema;
  if (!requestSchema) { assert.equal(call.body, undefined); return; }
  const schema = specification.components.schemas[requestSchema.$ref.split('/').at(-1)];
  const body = JSON.parse(call.body);
  for (const key of schema.required ?? []) assert.ok(Object.hasOwn(body, key), `Missing ${key}`);
  for (const [key, value] of Object.entries(body)) {
    const property = schema.properties[key];
    assert.ok(property, `Undocumented request field: ${key}`);
    if (property.type === 'integer') assert.ok(Number.isSafeInteger(value));
    if (property.type === 'number') assert.equal(typeof value, 'number');
    if (property.type === 'boolean') assert.equal(typeof value, 'boolean');
    if (property.type === 'string') assert.equal(typeof value, 'string');
    if (property.minimum !== undefined) assert.ok(value >= property.minimum);
    if (property.enum) assert.ok(property.enum.includes(value));
    if (property.type === 'array') {
      assert.ok(Array.isArray(value));
      if (property.minItems) assert.ok(value.length >= property.minItems);
      if (property.items.enum) for (const item of value) assert.ok(property.items.enum.includes(item));
    }
  }
}

test('default configuration uses the OpenAPI server root without an extra /api prefix', () => {
  assert.equal(apiConfig.baseUrl, specification.servers[0].url);
  assert.equal(apiConfig.baseUrl, 'http://localhost:8080');
});

test('the 19 scaffold request schemas are retained with current shoe URLs (not live availability)', async () => {
  const { client, calls } = recorder();
  const products = createProductsApi(client);
  const users = createUsersApi(client);
  const auth = createAuthApi(client);
  const cart = createCartApi(client);
  const shoe = { name: 'Test shoe', price: 59.99, stock: 10, imageUrl: '/shoe.png', brand: 'NIKE', colors: ['WHITE', 'BLACK'] };
  const user = { name: 'Alex', email: 'test@example.com', password: 'test-password' };
  await products.list();
  await products.get(3);
  await products.create(shoe);
  await products.update(3, shoe);
  assert.equal(await products.remove(3), undefined);
  assert.deepEqual(calls.map(call => [call.method, new URL(call.url).pathname]), [
    ['GET', '/shoes'],
    ['GET', '/shoes/3'],
    ['POST', '/shoes'],
    ['PUT', '/shoes/3'],
    ['DELETE', '/shoes/3'],
  ]);
  await users.list();
  await users.get(7);
  await users.create(user);
  await users.update(7, user);
  assert.equal(await users.remove(7), undefined);
  await auth.login({ email: user.email, password: user.password });
  await auth.register({ first_name: 'Alex', last_name: 'Morgan', email: user.email, postcode: '75001', house_number: '12', password: user.password });
  assert.equal(await auth.logout(), undefined);
  await auth.getSession();
  await cart.get(7);
  await cart.addItem(7, { shoeId: 3, amount: 2 });
  await cart.increaseItem(7, 12);
  await cart.decreaseItem(7, 12);
  assert.deepEqual(await cart.removeItem(7, 12), cartResponse);
  const actual = new Set();
  for (const call of calls) {
    const { key, operation } = operationFor(call);
    actual.add(key);
    checkRequest(call, operation);
    assert.equal(new URL(call.url).search, '');
  }
  const expected = Object.entries(specification.paths).flatMap(([path, methods]) => Object.keys(methods).map(method => `${method.toUpperCase()} ${path}`));
  assert.equal(actual.size, 19);
  assert.deepEqual([...actual].sort(), expected.sort());
  assert.equal(JSON.parse(calls.find(call => call.url.endsWith('/user/register')).body).admin, false);
});

test('cart requires user IDs, uses shoeId/amount, and exposes unit step updates', async () => {
  const { client, calls } = recorder();
  const cart = createCartApi(client);
  await cart.addItem(7, { shoeId: 3, amount: 1, color: 'WHITE', price: 0.01 });
  await cart.increaseItem(7, 12);
  await cart.decreaseItem(7, 12);
  assert.equal(calls[0].url, 'https://backend.invalid/cart/7/items');
  assert.deepEqual(JSON.parse(calls[0].body), { shoeId: 3, amount: 1 });
  assert.equal(calls[1].url, 'https://backend.invalid/cart/7/items/12/increase');
  assert.equal(calls[2].url, 'https://backend.invalid/cart/7/items/12/decrease');
  assert.equal(calls[1].method, 'PUT');
  assert.equal(calls[1].body, undefined);
  assert.throws(() => cart.addItem(7, { shoeId: 3, amount: 0 }), TypeError);
  assert.throws(() => cart.addItem(7, { shoeId: 3, amount: 1.5 }), TypeError);
  assert.throws(() => cart.get(undefined), TypeError);
  assert.equal(calls.length, 3);
});

test('profile uses an explicit user ID and name/email/password rather than invented profile fields', async () => {
  const { client, calls } = recorder();
  const profile = createProfileApi(client);
  await profile.get(7);
  await profile.update(7, { name: 'Alex', email: 'test@example.com' });
  assert.equal(calls[0].url, 'https://backend.invalid/user/7');
  assert.equal(calls[1].method, 'PUT');
  assert.deepEqual(JSON.parse(calls[1].body), { name: 'Alex', email: 'test@example.com' });
  await assert.rejects(profile.update(7, { username: 'Alex', birthday: '2001-08-14' }), error => error.code === 'UNSUPPORTED_OPERATION');
  assert.equal(calls.length, 2);
});

test('undocumented orders, avatar and cart operations fail without sending requests', async () => {
  const { client, calls } = recorder();
  const profile = createProfileApi(client);
  const cart = createCartApi(client);
  const orders = createOrdersApi(client);
  for (const operation of [() => profile.uploadAvatar(new Blob(['image'])), () => profile.removeAvatar(),
    () => cart.updateItem(7, 12, { color: 'WHITE' }), () => cart.setSelection([12]),
    () => orders.list(), () => orders.get('SS-1048'), () => orders.create({ cartItemIds: [12] })]) {
    await assert.rejects(operation(), error => error instanceof ApiError && error.code === 'UNSUPPORTED_OPERATION');
  }
  assert.equal(calls.length, 0);
});

test('int64 decimal string IDs retain precision and invalid IDs never reach fetch', async () => {
  const { client, calls } = recorder();
  const products = createProductsApi(client);
  await products.get('9223372036854775807');
  assert.equal(calls[0].url, 'https://backend.invalid/shoes/9223372036854775807');
  for (const id of [undefined, '', 'shoe #1', 'row/1', 1.5, Number.MAX_SAFE_INTEGER + 1, '9223372036854775808']) {
    assert.throws(() => products.get(id), TypeError);
  }
  assert.equal(calls.length, 1);
});

test('shared GET transport encodes queries and cookie credentials without claiming backend filter support', async () => {
  const { client, calls } = recorder();
  await client.get('/shoes', { query: { search: '白色 shoes', brand: ['NIKE', 'ASICS'], page: 0, available: false, unused: null } });
  const url = new URL(calls[0].url);
  assert.equal(url.searchParams.get('search'), '白色 shoes');
  assert.deepEqual(url.searchParams.getAll('brand'), ['NIKE', 'ASICS']);
  assert.equal(url.searchParams.get('page'), '0');
  assert.equal(url.searchParams.get('available'), 'false');
  assert.equal(url.searchParams.has('unused'), false);
  assert.equal(calls[0].credentials, 'include');
  assert.equal(calls[0].headers.get('Accept'), 'application/json');
  assert.equal(calls[0].headers.has('Content-Type'), false);
  assert.equal(calls[0].headers.has('X-XSRF-TOKEN'), false);
});

test('shared transport still supports multipart if a future backend endpoint needs it', async () => {
  const { client, calls } = recorder();
  const form = new FormData();
  form.append('file', new Blob(['bytes'], { type: 'image/webp' }));
  await client.post('/transport-test', form);
  assert.equal(calls[0].body instanceof FormData, true);
  assert.equal(calls[0].headers.has('Content-Type'), false);
});

test('optional Bearer token can be cleared and CSRF headers are attached to mutations only', async () => {
  const { client, calls } = recorder();
  client.setAccessToken('test-token');
  await client.get('/user/me');
  client.setAccessToken(null);
  await createCartApi(client).increaseItem(7, 12);
  assert.equal(calls[0].headers.get('Authorization'), 'Bearer test-token');
  assert.equal(calls[1].headers.has('Authorization'), false);
  assert.equal(calls[1].headers.get('X-XSRF-TOKEN'), 'csrf-test');
});

test('HTTP errors preserve status and validation details without retries', async () => {
  let requests = 0;
  const client = createApiClient({ fetchImpl: async () => {
    requests += 1;
    return Response.json({ error: { code: 'INVALID_AMOUNT', message: 'Amount is invalid.', fields: { amount: 'At least 1' } } }, { status: 422 });
  } });
  await assert.rejects(client.post('/cart/7/items', {}), error => {
    assert.ok(error instanceof ApiError);
    assert.equal(error.status, 422);
    assert.equal(error.code, 'INVALID_AMOUNT');
    assert.equal(error.details.error.fields.amount, 'At least 1');
    return true;
  });
  assert.equal(requests, 1);
});

test('HTML success and server errors cannot masquerade as valid JSON', async () => {
  const htmlSuccess = createApiClient({ fetchImpl: async () => new Response('<html>Vite fallback</html>') });
  await assert.rejects(htmlSuccess.get('/shoes'), error => error.code === 'INVALID_RESPONSE');
  const htmlError = createApiClient({ fetchImpl: async () => new Response('<html>internal details</html>', { status: 500 }) });
  await assert.rejects(htmlError.get('/shoes'), error => error.status === 500 && error.message === 'The server could not complete the request. Please try again.');
});

test('timeouts, cancellation and network failures have distinct error codes', async () => {
  const waitForAbort = async (_url, { signal }) => new Promise((_resolve, reject) => {
    signal.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')), { once: true });
  });
  await assert.rejects(createApiClient({ timeoutMs: 10, fetchImpl: waitForAbort }).get('/slow'), error => error.code === 'TIMEOUT');
  const cancel = new AbortController();
  const cancelled = createApiClient({ fetchImpl: waitForAbort }).get('/slow', { signal: cancel.signal });
  cancel.abort();
  await assert.rejects(cancelled, error => error.code === 'ABORTED');
  const network = createApiClient({ fetchImpl: async () => { throw new TypeError('offline'); } });
  await assert.rejects(network.get('/shoes'), error => error.code === 'NETWORK_ERROR');
});

test('pre-cancelled requests and invalid paths never reach fetch', async () => {
  let requests = 0;
  const client = createApiClient({ fetchImpl: async () => { requests += 1; return Response.json({}); } });
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(client.get('/shoes', { signal: controller.signal }), error => error.code === 'ABORTED');
  await assert.rejects(client.get('https://another.invalid/shoes'), TypeError);
  await assert.rejects(client.get('//another.invalid/shoes'), TypeError);
  await assert.rejects(client.get('/\\another.invalid/shoes'), TypeError);
  assert.equal(requests, 0);
});
