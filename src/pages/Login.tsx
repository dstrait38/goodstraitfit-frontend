import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AxiosError } from 'axios';
import styles from '../styles/Login.module.css';
import { loginSchema, type LoginFormData } from '../schema/AuthSchema';
import { useAuth } from '../context/AuthContext';
import logo from '/goodStraitFitLogo.png';


export default function LoginForm() {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  });

  // Get authentication context and navigation
  const { login } = useAuth();
  const navigate = useNavigate();
  
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  /**
   * Handle form submission
   * @param {LoginFormData} data - Form data
   */
  const onSubmit = async (data: LoginFormData) => {
    try {
      setErrorMessage(null);
      await login(data); // AuthContext handles API call and state management
      navigate('/dashboard');
    } catch (error) {
      // Handle different error scenarios
      if (error instanceof AxiosError) {
        if (error.response?.status === 429) {
          setErrorMessage('Too many login attempts. Please try again later.');
        } else if (error.response?.status === 401) {
          setErrorMessage('Invalid credentials. Please try again.');
        } else {
          setErrorMessage('Login failed. Please try again.');
        }
      } else {
        setErrorMessage('Login failed. Please try again.');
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
          <h1 className={styles.headline}>Welcome back</h1>
          <p className={styles.subheadline}>Sign in to continue your training</p>

          <form onSubmit={handleSubmit(onSubmit)} className={styles.form}>
        {/* Email input field */}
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

        {/* Password input field with toggle visibility */}
        <div className={styles.inputGroup}>
          <label htmlFor="password" className={styles.label}>Password</label>
          <div className={styles.passwordContainer}>
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              placeholder="Your password"
              {...register('password')}
              className={`${styles.input} ${errors.password ? styles.inputError : ''}`}
              autoComplete="current-password"
            />
            <button 
              type="button"
              className={styles.togglePassword}
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>
          {errors.password && <p className={styles.error}>{errors.password.message}</p>}
        </div>

        {/* Error message display */}
        {errorMessage && (
          <div className={styles.errorContainer}>
            <p className={styles.error}>{errorMessage}</p>
          </div>
        )}

        {/* Submit button */}
        <button type="submit" className={styles.ctaButton} disabled={isSubmitting}>
          {isSubmitting ? 'Logging in…' : 'Log In'}
        </button>

        {/* Link to sign up */}
        <p className={styles.signupLink}>
          Don't have an account? <Link to="/createUser">Sign up</Link>
        </p>
      </form>
        </div>
      </div>
    </section>
  );
}
