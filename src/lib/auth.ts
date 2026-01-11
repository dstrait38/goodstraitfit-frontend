import type { LoginFormData } from '../schema/AuthSchema';
import api from './api';

/**
 * Authenticates a user with the API
 * @param {LoginFormData} data - User login credentials
 * @returns {Promise} - API response containing token and user data
 */
export async function loginUser(data: LoginFormData) {
  const response = await api.post('/api/auth/login', data);
  return response;
}

/**
 * Logs out a user by making a request to the logout endpoint
 * @returns {Promise} - API response
 */
export async function logoutUser() {
  const response = await api.post('/api/auth/logout');
  return response;
}
