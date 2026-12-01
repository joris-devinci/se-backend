import { apiClient } from './client.js';
import { encodeId } from './path.js';

function userRequest({ name, email, password }) {
  return { name, email, password };
}

export function createUsersApi(client = apiClient) {
  return {
    list: (options) => client.get('/user', options),
    get: (userId, options) => client.get(`/user/${encodeId(userId)}`, options),
    create: (payload, options) => client.post('/user', userRequest(payload), options),
    update: (userId, payload, options) => client.put(`/user/${encodeId(userId)}`, userRequest(payload), options),
    remove: (userId, options) => client.delete(`/user/${encodeId(userId)}`, options),
  };
}
export const usersApi = createUsersApi();
