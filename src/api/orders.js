import { unsupportedOperation } from './unsupported.js';

export function createOrdersApi() {
  return {
    list: () => unsupportedOperation('Listing orders'),
    get: () => unsupportedOperation('Order details'),
    create: () => unsupportedOperation('Order creation/checkout'),
  };
}
export const ordersApi = createOrdersApi();
