import { useState, forwardRef, type InputHTMLAttributes } from 'react';
import styles from '../styles/Settings.module.css';

interface PasswordInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: string;
  error?: string;
  hasError?: boolean;
}

/**
 * Reusable password input component with visibility toggle.
 *
 * Features:
 * - Show/hide password toggle button
 * - Consistent styling with design system
 * - Error state styling
 * - Accessible labels
 */
const PasswordInput = forwardRef<HTMLInputElement, PasswordInputProps>(
  ({ label, error, hasError, id, ...inputProps }, ref) => {
    const [showPassword, setShowPassword] = useState(false);

    return (
      <div className={styles.inputGroup}>
        <label htmlFor={id} className={styles.label}>
          {label}
        </label>
        <div className={styles.passwordContainer}>
          <input
            ref={ref}
            id={id}
            type={showPassword ? 'text' : 'password'}
            className={`${styles.input} ${hasError ? styles.inputError : ''}`}
            {...inputProps}
          />
          <button
            type="button"
            className={styles.togglePassword}
            onClick={() => setShowPassword(!showPassword)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
          >
            {showPassword ? 'Hide' : 'Show'}
          </button>
        </div>
        {error && <p className={styles.error}>{error}</p>}
      </div>
    );
  }
);

PasswordInput.displayName = 'PasswordInput';

export default PasswordInput;
