import { apiClient } from './client.js';
import { encodeId } from './path.js';

function shoeRequest({ name, price, stock, imageUrl, brand, colors }) {
  return { name, price, stock, imageUrl, brand, colors };
}

export function createProductsApi(client = apiClient) {
  return {
    list: (options) => client.get('/api/shoes', options),
    get: (productId, options) => client.get(`/api/shoes/${encodeId(productId)}`, options),
    create: (payload, options) => client.post('/api/shoes', shoeRequest(payload), options),
    update: (productId, payload, options) => client.put(`/api/shoes/${encodeId(productId)}`, shoeRequest(payload), options),
    remove: (productId, options) => client.delete(`/api/shoes/${encodeId(productId)}`, options),
  };
}
export const productsApi = createProductsApi();
