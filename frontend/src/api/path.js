export function encodeId(id) {
  if (!['string', 'number'].includes(typeof id) || !/^-?\d+$/.test(String(id))
    || (typeof id === 'number' && !Number.isSafeInteger(id))) throw new TypeError('A safe integer or an int64 decimal string ID is required.');
  const value = BigInt(id);
  if (value < -9223372036854775808n || value > 9223372036854775807n) throw new TypeError('Resource ID must fit an int64.');
  return encodeURIComponent(String(id));
}
