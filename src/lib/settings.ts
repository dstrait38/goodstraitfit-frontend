import api from './api';
import type {
  UpdateProfileFormData,
  ChangePasswordFormData,
  DeleteAccountFormData
} from '../schema/AuthSchema';

interface ApiUserResponse {
  id: number;
  username: string;
  email: string;
}

interface UpdateProfileResponse {
  message: string;
  user: {
    id: string;
    username: string;
    email: string;
  };
}

/**
 * Updates the user's profile (username and/or email)
 * Converts numeric id to string for frontend consistency with AuthContext
 */
export async function updateProfile(data: UpdateProfileFormData): Promise<UpdateProfileResponse> {
  const response = await api.patch<{ message: string; user: ApiUserResponse }>('/api/users/profile', data);
  return {
    message: response.data.message,
    user: {
      ...response.data.user,
      id: String(response.data.user.id),
    },
  };
}

/**
 * Changes the user's password
 */
export async function changePassword(data: Omit<ChangePasswordFormData, 'confirmPassword'>): Promise<void> {
  await api.patch('/api/users/password', {
    currentPassword: data.currentPassword,
    newPassword: data.newPassword,
  });
}

/**
 * Deletes the user's account (requires password confirmation)
 */
export async function deleteAccount(data: DeleteAccountFormData): Promise<void> {
  await api.delete('/api/users', { data });
}
