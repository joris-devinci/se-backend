import { apiClient } from './client.js';
import { encodeId } from './path.js';

function shoeRequest({ name, price, stock, imageUrl, brand, colors }) {
  return { name, price, stock, imageUrl, brand, colors };
}

export function createProductsApi(client = apiClient) {
  return {
    list: (options) => client.get('/shoes', options),
    get: (productId, options) => client.get(`/shoes/${encodeId(productId)}`, options),
    create: (payload, options) => client.post('/shoes', shoeRequest(payload), options),
    update: (productId, payload, options) => client.put(`/shoes/${encodeId(productId)}`, shoeRequest(payload), options),
    remove: (productId, options) => client.delete(`/shoes/${encodeId(productId)}`, options),
  };
}
export const productsApi = createProductsApi();
