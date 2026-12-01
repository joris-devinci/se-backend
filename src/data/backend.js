import { ApiError } from '../api/client.js';
import { encodeId } from '../api/path.js';

function invalid(message) { throw new ApiError(message, { code: 'INVALID_RESPONSE' }); }
export function userIdOf(user) {
  const value = user?.id ?? user?.userId;
  try { return value == null ? null : decodeURIComponent(encodeId(value)); }
  catch { return null; }
}
export function accountName(user) {
  return user?.name || [user?.first_name, user?.last_name].filter(Boolean).join(' ') || user?.email || '';
}
function validId(value) { try { encodeId(value); return true; } catch { return false; } }
export function readProducts(data) {
  if (!Array.isArray(data)) invalid('The server returned an invalid shoe collection.');
  const ids = new Set();
  for (const shoe of data) {
    if (!shoe || !validId(shoe.id) || ids.has(String(shoe.id)) || typeof shoe.name !== 'string'
      || typeof shoe.brand !== 'string' || !Number.isFinite(shoe.price) || shoe.price < 0
      || !Number.isInteger(shoe.stock) || shoe.stock < 0 || !Array.isArray(shoe.colors)
      || !shoe.colors.every(color => typeof color === 'string')) invalid('The server returned invalid shoe details.');
    ids.add(String(shoe.id));
  }
  return data;
}
export function readCart(data, ownerId) {
  if (!data || !validId(data.id) || String(data.userId) !== String(ownerId) || !Array.isArray(data.items)) {
    invalid('The server returned a cart that does not match your account.');
  }
  const ids = new Set();
  for (const item of data.items) {
    if (!item || !validId(item.id) || !validId(item.shoeId) || ids.has(String(item.id))
      || !Number.isInteger(item.amount) || item.amount < 0 || item.amount > 2147483647
      || typeof item.shoeName !== 'string' || !Number.isFinite(item.shoePrice) || item.shoePrice < 0) {
      invalid('The server returned invalid cart details. Refresh your cart before continuing.');
    }
    ids.add(String(item.id));
  }
  return data;
}
export function readUser(data, ownerId) {
  if (!data || String(data.id) !== String(ownerId) || typeof data.name !== 'string' || typeof data.email !== 'string') {
    invalid('The server returned invalid account details.');
  }
  return data;
}
// The API supplies decimal prices; round each unit to currency precision for totals.
export function lineTotalCents(item) { return Math.round(item.shoePrice * 100) * item.amount; }
export const euro = new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR' });
