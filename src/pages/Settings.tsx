import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useAuth } from '../context/AuthContext';
import {
  updateProfileSchema,
  changePasswordSchema,
  type UpdateProfileFormData,
  type ChangePasswordFormData
} from '../schema/AuthSchema';
import { updateProfile, changePassword, deleteAccount } from '../lib/settings';
import { useFormMessages } from '../hooks/useFormMessages';
import DeleteAccountModal from '../components/DeleteAccountModal';
import PasswordInput from '../components/PasswordInput';
import styles from '../styles/Settings.module.css';

export default function Settings() {
  const { user, updateUser, logout } = useAuth();
  const navigate = useNavigate();

  // Form message handling with auto-dismiss
  const profileMessages = useFormMessages({ autoDismissMs: 5000 });
  const passwordMessages = useFormMessages({ autoDismissMs: 5000 });

  // Delete section state
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  // Profile form
  const profileForm = useForm<UpdateProfileFormData>({
    resolver: zodResolver(updateProfileSchema),
    defaultValues: {
      username: user?.username || '',
      email: user?.email || '',
    },
  });

  // Password form
  const passwordForm = useForm<ChangePasswordFormData>({
    resolver: zodResolver(changePasswordSchema),
  });

  // Handle profile update
  const onProfileSubmit = async (data: UpdateProfileFormData) => {
    try {
      profileMessages.clearMessages();
      const response = await updateProfile(data);
      updateUser(response.user);
      profileMessages.setSuccess('Profile updated successfully');
    } catch (error) {
      profileMessages.handleError(error, 'Failed to update profile');
    }
  };

  // Handle password change
  const onPasswordSubmit = async (data: ChangePasswordFormData) => {
    try {
      passwordMessages.clearMessages();
      await changePassword({
        currentPassword: data.currentPassword,
        newPassword: data.newPassword,
      });
      passwordMessages.setSuccess('Password changed successfully');
      passwordForm.reset();
    } catch (error) {
      passwordMessages.handleError(error, 'Failed to change password');
    }
  };

  // Handle account deletion
  const onDeleteAccount = async (password: string) => {
    try {
      await deleteAccount({ password });
      await logout();
      navigate('/');
    } catch (error) {
      if (error instanceof Error) {
        throw error;
      }
      throw new Error('Failed to delete account');
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.content}>
        <h1 className={styles.pageTitle}>Settings</h1>

        {/* Profile Section */}
        <div className={styles.card}>
          <h2 className={styles.cardTitle}>Profile</h2>
          <p className={styles.cardDescription}>Update your personal information</p>

          <form onSubmit={profileForm.handleSubmit(onProfileSubmit)} className={styles.form}>
            <div className={styles.inputGroup}>
              <label htmlFor="username" className={styles.label}>Username</label>
              <input
                id="username"
                type="text"
                {...profileForm.register('username')}
                className={`${styles.input} ${profileForm.formState.errors.username ? styles.inputError : ''}`}
              />
              {profileForm.formState.errors.username && (
                <p className={styles.error}>{profileForm.formState.errors.username.message}</p>
              )}
            </div>

            <div className={styles.inputGroup}>
              <label htmlFor="email" className={styles.label}>Email</label>
              <input
                id="email"
                type="email"
                {...profileForm.register('email')}
                className={`${styles.input} ${profileForm.formState.errors.email ? styles.inputError : ''}`}
              />
              {profileForm.formState.errors.email && (
                <p className={styles.error}>{profileForm.formState.errors.email.message}</p>
              )}
            </div>

            {profileMessages.error && <div className={styles.errorMessage}>{profileMessages.error}</div>}
            {profileMessages.success && <div className={styles.successMessage}>{profileMessages.success}</div>}

            <button
              type="submit"
              className={styles.submitButton}
              disabled={profileForm.formState.isSubmitting}
            >
              {profileForm.formState.isSubmitting ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        </div>

        {/* Password Section */}
        <div className={styles.card}>
          <h2 className={styles.cardTitle}>Change Password</h2>
          <p className={styles.cardDescription}>Update your password to keep your account secure</p>

          <form onSubmit={passwordForm.handleSubmit(onPasswordSubmit)} className={styles.form}>
            <PasswordInput
              id="currentPassword"
              label="Current Password"
              {...passwordForm.register('currentPassword')}
              hasError={!!passwordForm.formState.errors.currentPassword}
              error={passwordForm.formState.errors.currentPassword?.message}
            />

            <PasswordInput
              id="newPassword"
              label="New Password"
              {...passwordForm.register('newPassword')}
              hasError={!!passwordForm.formState.errors.newPassword}
              error={passwordForm.formState.errors.newPassword?.message}
            />

            <div className={styles.inputGroup}>
              <label htmlFor="confirmPassword" className={styles.label}>Confirm New Password</label>
              <input
                id="confirmPassword"
                type="password"
                {...passwordForm.register('confirmPassword')}
                className={`${styles.input} ${passwordForm.formState.errors.confirmPassword ? styles.inputError : ''}`}
              />
              {passwordForm.formState.errors.confirmPassword && (
                <p className={styles.error}>{passwordForm.formState.errors.confirmPassword.message}</p>
              )}
            </div>

            {passwordMessages.error && <div className={styles.errorMessage}>{passwordMessages.error}</div>}
            {passwordMessages.success && <div className={styles.successMessage}>{passwordMessages.success}</div>}

            <button
              type="submit"
              className={styles.submitButton}
              disabled={passwordForm.formState.isSubmitting}
            >
              {passwordForm.formState.isSubmitting ? 'Changing...' : 'Change Password'}
            </button>
          </form>
        </div>

        {/* Danger Zone - Delete Account */}
        <div className={`${styles.card} ${styles.dangerCard}`}>
          <h2 className={`${styles.cardTitle} ${styles.dangerTitle}`}>Danger Zone</h2>
          <p className={styles.cardDescription}>
            Once you delete your account, there is no going back. All your data will be permanently removed.
          </p>

          <button
            type="button"
            className={styles.deleteButton}
            onClick={() => setShowDeleteModal(true)}
          >
            Delete Account
          </button>
        </div>
      </div>

      <DeleteAccountModal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onConfirm={onDeleteAccount}
      />
    </div>
  );
}
