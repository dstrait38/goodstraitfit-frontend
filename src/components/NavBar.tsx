import { Link } from 'react-router-dom';
import styles from '../styles/NavBar.module.css';
import { useAuth } from '../context/AuthContext';

/**
 * Navigation bar component that adapts based on authentication state
 * Shows different navigation options for logged in and logged out users
 */
export default function NavBar() {
  const { isAuthenticated, user, logout } = useAuth();
  
  /**
   * Handle user logout
   * Calls the logout function from auth context and clears authentication state
   */
  const handleLogout = () => {
    logout();
    // No need to navigate here as the protected route will handle redirection
  };
  
  return (
    <nav className={styles.nav}>
      <div className={styles.navInner}>
        <div className={styles.left}>
          <Link to="/" className={styles.logo}>
            GoodStraitFit
          </Link>
          {!isAuthenticated && (
            <>
              <Link to="/" className={styles.link}>
                Home
              </Link>
              <Link to="/features" className={styles.link}>
                Features
              </Link>
              <Link to="/pricing" className={styles.link}>
                Pricing
              </Link>
            </>
          )}
        </div>
        {isAuthenticated && (
          <div className={styles.center}>
            <Link to="/dashboard" className={styles.link}>
              Dashboard
            </Link>
          </div>
        )}
        <div className={styles.right}>
          {isAuthenticated ? (
            <>
              <span className={styles.userName}>
                Welcome, {user?.username}
              </span>
              <button onClick={handleLogout} className={styles.logoutButton}>
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className={styles.link}>
                Log in
              </Link>
              <Link to="/createUser" className={styles.signUpButton}>
                Sign up
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
