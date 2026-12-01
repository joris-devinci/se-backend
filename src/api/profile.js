import { apiClient } from './client.js';
import { createUsersApi } from './users.js';
import { unsupportedOperation } from './unsupported.js';

export function createProfileApi(client = apiClient) {
  const users = createUsersApi(client);
  return {
    get: users.get,
    update: (userId, payload, options) => {
      if (Object.keys(payload).some((key) => !['name', 'email', 'password'].includes(key))) {
        return unsupportedOperation('Profile fields other than name, email and password');
      }
      return users.update(userId, payload, options);
    },
    uploadAvatar: () => unsupportedOperation('Avatar upload'),
    removeAvatar: () => unsupportedOperation('Avatar removal'),
  };
}
export const profileApi = createProfileApi();
