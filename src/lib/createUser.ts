import api from './api';
import { type RegisterFormData } from '../schema/AuthSchema';

export async function createUser(data: RegisterFormData) {
  // Only send fields the backend expects (exclude confirmPassword)
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { confirmPassword, ...userData } = data;
  const response = await api.post('/api/users', userData);
  return response;
}
