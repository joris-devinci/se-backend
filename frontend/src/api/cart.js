import { apiClient } from './client.js';
import { encodeId } from './path.js';
import { unsupportedOperation } from './unsupported.js';

export function createCartApi(client = apiClient) {
  return {
    get: (userId, options) => client.get(`/cart/${encodeId(userId)}`, options),
    addItem: (userId, { shoeId, amount }, options) => {
      if (!Number.isSafeInteger(shoeId) || !Number.isInteger(amount) || amount < 1 || amount > 2147483647) {
        throw new TypeError('CartItemRequest requires an integer shoeId and an amount from 1 to 2147483647.');
      }
      return client.post(`/cart/${encodeId(userId)}/items`, { shoeId, amount }, options);
    },
    increaseItem: (userId, cartItemId, options) => client.put(`/cart/${encodeId(userId)}/items/${encodeId(cartItemId)}/increase`, undefined, options),
    decreaseItem: (userId, cartItemId, options) => client.put(`/cart/${encodeId(userId)}/items/${encodeId(cartItemId)}/decrease`, undefined, options),
    removeItem: (userId, cartItemId, options) => client.delete(`/cart/${encodeId(userId)}/items/${encodeId(cartItemId)}`, options),
    pay: (userId, options) => client.post(`/cart/${encodeId(userId)}/pay`, undefined, options),
    updateItem: () => unsupportedOperation('Direct cart quantity/color/selection updates'),
    setSelection: () => unsupportedOperation('Persisting cart selection'),
  };
}
export const cartApi = createCartApi();
