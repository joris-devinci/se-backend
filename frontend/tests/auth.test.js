import test from 'node:test';
import assert from 'node:assert/strict';
import { validateForm } from '../src/auth/validation.js';
import { apiRequest } from '../src/api/client.js';

const account = { first_name: ' Ada ', last_name: 'Lovelace', email: 'ada@example.com', postcode: '75001', house_number: '12B', password: 'student-password' };

test('registration accepts valid fields and rejects blank personal information', () => {
  assert.deepEqual(validateForm(account, true), {});
  for (const name of ['first_name', 'last_name', 'email', 'postcode', 'house_number']) {
    assert.ok(validateForm({ ...account, [name]: '   ' }, true)[name]);
  }
});

test('registration checks length boundaries and email format', () => {
  for (const [name, limit] of [['first_name', 100], ['last_name', 100], ['postcode', 20], ['house_number', 20], ['password', 128]]) {
    assert.equal(validateForm({ ...account, [name]: 'a'.repeat(limit) }, true)[name], undefined);
    assert.ok(validateForm({ ...account, [name]: 'a'.repeat(limit + 1) }, true)[name]);
  }
  assert.ok(validateForm({ ...account, password: '1234567' }, true).password);
  assert.equal(validateForm({ ...account, password: ' 123456 ' }, true).password, undefined);
  assert.ok(validateForm({ ...account, email: 'not-an-email' }, true).email);
  assert.ok(validateForm({ email: '', password: '' }, false).password);
});

test('API sends cookies, JSON, and no-store; preserves password whitespace', async () => {
  const original = globalThis.fetch;
  try {
    globalThis.fetch = async (url, options) => {
      assert.equal(url, 'http://localhost:8080/user/login');
      assert.equal(options.credentials, 'include');
      assert.equal(options.cache, 'no-store');
      assert.equal(JSON.parse(options.body).password, ' password ');
      return new Response(JSON.stringify({ message: 'Logged in successfully.' }), { status: 200 });
    };
    await apiRequest('/user/login', { method: 'POST', body: { email: account.email, password: ' password ' } });
  } finally { globalThis.fetch = original; }
});

test('logout handles 204 without parsing a response body', async () => {
  const original = globalThis.fetch;
  try {
    globalThis.fetch = async () => ({ status: 204, json() { throw new Error('Should not parse'); } });
    assert.equal(await apiRequest('/user/logout', { method: 'POST' }), null);
  } finally { globalThis.fetch = original; }
});

test('API distinguishes validation, duplicate email, server, network, and session errors', async () => {
  const original = globalThis.fetch;
  const originalWindow = globalThis.window;
  try {
    globalThis.fetch = async () => new Response(JSON.stringify({ detail: 'Please check the required fields.', errors: [{ field: 'email', message: 'Invalid email' }] }), { status: 400 });
    await assert.rejects(apiRequest('/user/register'), (error) => error.status === 400 && error.fields.email === 'Invalid email' && error.message === 'Please check the required fields.');
    globalThis.fetch = async () => new Response(JSON.stringify({ detail: 'Email already exists' }), { status: 409 });
    await assert.rejects(apiRequest('/user/register'), (error) => error.status === 409 && error.message === 'Email already exists');
    globalThis.fetch = async () => new Response('Unavailable', { status: 503 });
    await assert.rejects(apiRequest('/user/me'), (error) => error.status === 503);
    globalThis.fetch = async () => { throw new TypeError('Network failure'); };
    await assert.rejects(apiRequest('/user/me'), (error) => error.status === 0);
    let expired = false;
    globalThis.window = { dispatchEvent(event) { expired = event.type === 'auth:expired'; } };
    globalThis.fetch = async () => new Response(JSON.stringify({ detail: 'Please log in to continue.' }), { status: 401 });
    await assert.rejects(apiRequest('/user/me', { protectedRequest: true }), (error) => error.status === 401);
    assert.equal(expired, true);
    expired = false;
    await assert.rejects(apiRequest('/user/login', { method: 'POST' }));
    assert.equal(expired, false);
  } finally { globalThis.fetch = original; globalThis.window = originalWindow; }
});

test('ApiError supports both merge branches constructor signatures', async () => {
  const { ApiError } = await import('../src/api/client.js');
  const legacy = new ApiError('Duplicate email', 409, { email: 'Already used' });
  assert.equal(legacy.status, 409);
  assert.equal(legacy.fields.email, 'Already used');
  const modern = new ApiError('Invalid input', { status: 422, code: 'VALIDATION', details: { errors: [{ field: 'name', message: 'Required' }] } });
  assert.equal(modern.code, 'VALIDATION');
  assert.equal(modern.fields.name, 'Required');
});

test('legacy API entry point accepts empty HTTP 200 logout and rejects scalar session responses', async () => {
  const original = globalThis.fetch;
  try {
    globalThis.fetch = async () => new Response(null, { status: 200 });
    assert.equal(await apiRequest('/user/logout', { method: 'POST' }), null);
    globalThis.fetch = async () => Response.json('not a session object');
    await assert.rejects(apiRequest('/user/me'), error => error.status === 502 && error.code === 'INVALID_RESPONSE');
  } finally { globalThis.fetch = original; }
});
