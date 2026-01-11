import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AxiosError } from 'axios';
import styles from '../styles/Login.module.css';
import { registerSchema, type RegisterFormData } from '../schema/AuthSchema';
import { createUser } from '../lib/createUser';
import { useAuth } from '../context/AuthContext';
import logo from '/goodStraitFitLogo.png';

export default function CreateUserForm() {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
  });

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  
  const navigate = useNavigate();
  const { login } = useAuth();

  const onSubmit = async (data: RegisterFormData) => {
    try {
      const response = await createUser(data);
      const { user } = response.data;
      
      // Manually set user since createUser doesn't go through login flow
      sessionStorage.setItem('user', JSON.stringify(user));
      login({ email: data.email, password: data.password }); // Log in with new credentials
      navigate('/dashboard');
    } catch (error) {
      if (error instanceof AxiosError && error.response?.status === 409) {
        setErrorMessage('Account with this email already exists');
      } else {
        setErrorMessage('Error creating user. Please try again.');
      }
    }
  };

  return (
    <section className={styles.login}>
      <div className={`container ${styles.loginContainer}`}>
        <div className={styles.loginCard}>
          <Link to="/" className={styles.brandHeader}>
            <img src={logo} alt="GoodStraitFit" className={styles.brandLogo} />
            <span className={styles.brandName}>GoodStraitFit</span>
          </Link>
          <h1 className={styles.headline}>Create your account</h1>
          <p className={styles.subheadline}>Start your fitness journey today</p>

          <form onSubmit={handleSubmit(onSubmit)} className={styles.form}>
            {/* Username input */}
            <div className={styles.inputGroup}>
              <label htmlFor="username" className={styles.label}>Username</label>
              <input
                id="username"
                type="text"
                placeholder="Your username"
                {...register('username')}
                className={`${styles.input} ${errors.username ? styles.inputError : ''}`}
                autoComplete="username"
              />
              {errors.username && <p className={styles.error}>{errors.username.message}</p>}
            </div>

            {/* Email input */}
            <div className={styles.inputGroup}>
              <label htmlFor="email" className={styles.label}>Email</label>
              <input
                id="email"
                type="email"
                placeholder="Your email address"
                {...register('email')}
                className={`${styles.input} ${errors.email ? styles.inputError : ''}`}
                autoComplete="email"
              />
              {errors.email && <p className={styles.error}>{errors.email.message}</p>}
            </div>

            {/* Password input */}
            <div className={styles.inputGroup}>
              <label htmlFor="password" className={styles.label}>Password</label>
              <input
                id="password"
                type="password"
                placeholder="Create a password"
                {...register('password')}
                className={`${styles.input} ${errors.password ? styles.inputError : ''}`}
                autoComplete="new-password"
              />
              {errors.password && <p className={styles.error}>{errors.password.message}</p>}
            </div>

            {/* Confirm Password input */}
            <div className={styles.inputGroup}>
              <label htmlFor="confirmPassword" className={styles.label}>Confirm Password</label>
              <input
                id="confirmPassword"
                type="password"
                placeholder="Confirm your password"
                {...register('confirmPassword')}
                className={`${styles.input} ${errors.confirmPassword ? styles.inputError : ''}`}
                autoComplete="new-password"
              />
              {errors.confirmPassword && <p className={styles.error}>{errors.confirmPassword.message}</p>}
            </div>

            {/* Error message display */}
            {errorMessage && (
              <div className={styles.errorContainer}>
                <p className={styles.error}>{errorMessage}</p>
              </div>
            )}

            {/* Submit button */}
            <button type="submit" className={styles.ctaButton} disabled={isSubmitting}>
              {isSubmitting ? 'Creating…' : 'Create Account'}
            </button>

            {/* Link to login */}
            <p className={styles.signupLink}>
              Already have an account? <Link to="/login">Log in</Link>
            </p>
          </form>
        </div>
      </div>
    </section>
  );
}
