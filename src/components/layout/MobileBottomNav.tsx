import { Link, useLocation } from 'react-router-dom';
import { NAV_ITEMS, isActivePath } from '../../lib/navigation';
import styles from './MobileBottomNav.module.css';

export function MobileBottomNav() {
  const location = useLocation();

  return (
    <nav className={styles.bottomNav}>
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        return (
          <Link
            key={item.path}
            to={item.path}
            className={`${styles.navItem} ${isActivePath(location.pathname, item.path) ? styles.active : ''}`}
          >
            <Icon size={24} />
            <span>{item.mobileLabel}</span>
          </Link>
        );
      })}
    </nav>
  );
}
