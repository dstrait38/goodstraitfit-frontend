import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { NAV_ITEMS, isActivePath } from '../../lib/navigation';
import { UserMenu } from './UserMenu';
import styles from './Header.module.css';

export function Header() {
  const location = useLocation();
  const { isAuthenticated, user } = useAuth();

  // For unauthenticated users, show minimal header
  if (!isAuthenticated) {
    return (
      <header className={styles.header}>
        <div className={styles.headerLeft}>
          <Link to="/" className={styles.logo}>
            <img
              src="/goodStraitFitLogo.png"
              alt="GoodStraitFit"
              className={styles.logoImage}
            />
            <span className={styles.logoText}>GoodStraitFit</span>
          </Link>
        </div>

        <div className={styles.headerRight}>
          <Link to="/login" className={styles.authLink}>Log in</Link>
          <Link to="/createUser" className={styles.signUpButton}>Sign up</Link>
        </div>
      </header>
    );
  }

  return (
    <header className={styles.header}>
      <div className={styles.headerLeft}>
        <Link to="/dashboard" className={styles.logo}>
          <img
            src="/goodStraitFitLogo.png"
            alt="GoodStraitFit"
            className={styles.logoImage}
          />
          <span className={styles.logoText}>GoodStraitFit</span>
        </Link>

        <nav className={styles.nav}>
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`${styles.navLink} ${isActivePath(location.pathname, item.path) ? styles.active : ''}`}
            >
              {item.desktopLabel}
            </Link>
          ))}
        </nav>
      </div>

      <div className={styles.headerRight}>
        <UserMenu user={user ? { firstName: user.username } : undefined} />
      </div>
    </header>
  );
}
