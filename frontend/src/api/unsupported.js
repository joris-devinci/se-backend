import { ApiError } from './client.js';

// Keep missing backend features explicit instead of calling invented routes.
export function unsupportedOperation(feature) {
  return Promise.reject(new ApiError(`${feature} is not defined in the supplied backend OpenAPI document.`, {
    code: 'UNSUPPORTED_OPERATION',
  }));
}
