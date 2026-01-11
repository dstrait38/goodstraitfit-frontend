import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { deleteAccountSchema, type DeleteAccountFormData } from '../schema/AuthSchema';
import styles from '../styles/DeleteAccountModal.module.css';

interface DeleteAccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (password: string) => Promise<void>;
}

export default function DeleteAccountModal({ isOpen, onClose, onConfirm }: DeleteAccountModalProps) {
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<DeleteAccountFormData>({
    resolver: zodResolver(deleteAccountSchema),
  });

  if (!isOpen) return null;

  const handleClose = () => {
    reset();
    setError(null);
    onClose();
  };

  const onSubmit = async (data: DeleteAccountFormData) => {
    try {
      setError(null);
      await onConfirm(data.password);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to delete account');
    }
  };

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      handleClose();
    }
  };

  return (
    <div className={styles.modalBackdrop} onClick={handleBackdropClick}>
      <div className={styles.modalContent}>
        <div className={styles.modalHeader}>
          <h2>Delete Account</h2>
          <button
            className={styles.closeButton}
            onClick={handleClose}
            aria-label="Close modal"
          >
            &times;
          </button>
        </div>

        <div className={styles.warningBanner}>
          <p>This action cannot be undone. All your workout data, routines, and progress will be permanently deleted.</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className={styles.form}>
          <div className={styles.inputGroup}>
            <label htmlFor="deletePassword" className={styles.label}>
              Enter your password to confirm
            </label>
            <input
              id="deletePassword"
              type="password"
              {...register('password')}
              className={`${styles.input} ${errors.password ? styles.inputError : ''}`}
              placeholder="Your password"
              autoFocus
            />
            {errors.password && <p className={styles.error}>{errors.password.message}</p>}
          </div>

          {error && <div className={styles.errorMessage}>{error}</div>}

          <div className={styles.buttonGroup}>
            <button
              type="button"
              onClick={handleClose}
              className={styles.cancelButton}
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className={styles.deleteButton}
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Deleting...' : 'Delete My Account'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
