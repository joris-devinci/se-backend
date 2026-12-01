import test from 'node:test';
import assert from 'node:assert/strict';
import { accountName, readProducts, readUser, userIdOf, lineTotalCents } from '../src/data/backend.js';
import { postLoginDestination } from '../src/auth/navigation.js';

test('backend session identity uses its own numeric ID without guessing an account', () => {
  assert.equal(userIdOf({ id: 7 }), '7');
  assert.equal(userIdOf({ userId: '9223372036854775807' }), '9223372036854775807');
  for (const user of [null, {}, { email: 'a@example.com' }, { id: 'bad' }, { id: 1.5 }]) assert.equal(userIdOf(user), null);
  assert.equal(accountName({ first_name: 'Ada', last_name: 'Lovelace' }), 'Ada Lovelace');
  assert.equal(accountName({ name: 'Grace Hopper' }), 'Grace Hopper');
});

test('invalid or mismatched backend responses do not become sample or empty data', () => {
  const shoe = { id: 1, name: 'From backend', price: 29.99, stock: 3, brand: 'NIKE', colors: ['BLACK'], category: 'Sneakers' };
  assert.deepEqual(readProducts([shoe]), [shoe]);
  assert.deepEqual(readProducts([]), []);
  for (const data of [null, {}, [shoe, shoe], [{ ...shoe, stock: -1 }], [{ ...shoe, price: '29.99' }]]) {
    assert.throws(() => readProducts(data), error => error.code === 'INVALID_RESPONSE');
  }
  assert.deepEqual(readUser({ id: 7, name: 'Ada', email: 'ada@example.com' }, '7'), { id: 7, name: 'Ada', email: 'ada@example.com' });
  assert.throws(() => readUser({ id: 8, name: 'Another person', email: 'other@example.com' }, 7));
  assert.throws(() => readUser({}, 7));
  assert.equal(lineTotalCents({ shoePrice: 129.990005, amount: 3 }), 38997);
});

test('login returns to the protected destination without allowing external redirects', () => {
  const state = { selected: true };
  assert.deepEqual(postLoginDestination({ pathname: '/cart', search: '', hash: '', state }), {
    to: { pathname: '/cart', search: '', hash: '' }, state,
  });
  assert.equal(postLoginDestination(undefined).to, '/account');
  for (const pathname of ['https://example.com', '//example.com', '/login', '/register']) {
    assert.equal(postLoginDestination({ pathname }).to, '/account');
  }
});
