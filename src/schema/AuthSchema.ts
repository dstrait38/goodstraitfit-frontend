import { z } from 'zod';

/**
 * Login form validation schema
 * - Email must be valid
 * - Password must be provided
 */
export const loginSchema = z.object({
  email: z.email({ message: 'Please enter a valid email address' }),
  password: z.string({ message: 'Password is required' })
    .min(1, { message: 'Password is required' }),
});

/**
 * Registration form validation schema with stronger password requirements
 * - Email must be valid
 * - Username must be at least 3 characters
 * - Password must be at least 8 characters, contain uppercase, lowercase, number and symbol
 * - Password confirmation must match password
 */
export const registerSchema = z.object({
  username: z.string()
    .min(3, { message: 'Username must be at least 3 characters' })
    .max(30, { message: 'Username must be at most 30 characters' }),
  email: z.email({ message: 'Please enter a valid email address' }),
  password: z.string()
    .min(8, { message: 'Password must be at least 8 characters' })
    .regex(/[A-Z]/, { message: 'Password must contain at least one uppercase letter' })
    .regex(/[a-z]/, { message: 'Password must contain at least one lowercase letter' })
    .regex(/[0-9]/, { message: 'Password must contain at least one number' })
    .regex(/[^A-Za-z0-9]/, { message: 'Password must contain at least one special character' }),
  confirmPassword: z.string()
}).refine((data) => data.password === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

export type LoginFormData = z.infer<typeof loginSchema>;
export type RegisterFormData = z.infer<typeof registerSchema>;

/**
 * Profile update validation schema
 * - Username must be 3-30 characters
 * - Email must be valid
 */
export const updateProfileSchema = z.object({
  username: z.string()
    .min(3, { message: 'Username must be at least 3 characters' })
    .max(30, { message: 'Username must be at most 30 characters' }),
  email: z.email({ message: 'Please enter a valid email address' }),
});

/**
 * Change password validation schema
 * - Current password must be provided
 * - New password must meet strength requirements
 * - Confirm password must match new password
 */
export const changePasswordSchema = z.object({
  currentPassword: z.string()
    .min(1, { message: 'Current password is required' }),
  newPassword: z.string()
    .min(8, { message: 'Password must be at least 8 characters' })
    .regex(/[A-Z]/, { message: 'Password must contain at least one uppercase letter' })
    .regex(/[a-z]/, { message: 'Password must contain at least one lowercase letter' })
    .regex(/[0-9]/, { message: 'Password must contain at least one number' })
    .regex(/[^A-Za-z0-9]/, { message: 'Password must contain at least one special character' }),
  confirmPassword: z.string()
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

/**
 * Delete account validation schema
 * - Password must be provided for confirmation
 */
export const deleteAccountSchema = z.object({
  password: z.string()
    .min(1, { message: 'Password is required to delete your account' }),
});

export type UpdateProfileFormData = z.infer<typeof updateProfileSchema>;
export type ChangePasswordFormData = z.infer<typeof changePasswordSchema>;
export type DeleteAccountFormData = z.infer<typeof deleteAccountSchema>;
