import { apiClient } from './client.js';

export function createAuthApi(client = apiClient) {
  return {
    login: ({ email, password }, options) => client.post('/user/login', { email, password }, options),
    logout: (options) => client.post('/user/logout', undefined, options),
    getSession: (options) => client.get('/user/me', options),
    register: ({ first_name, last_name, email, postcode, house_number, password, admin = false }, options) =>
      client.post('/user/register', { first_name, last_name, email, postcode, house_number, password, admin }, options),
  };
}
export const authApi = createAuthApi();
