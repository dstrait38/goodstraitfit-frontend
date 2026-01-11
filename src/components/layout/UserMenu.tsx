import { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { User, Settings, LogOut } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import styles from './UserMenu.module.css';

interface UserMenuProps {
  user?: {
    firstName: string;
    email?: string;
  };
}

export function UserMenu({ user }: UserMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const { logout } = useAuth();

  // Close on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Close on Escape key
  useEffect(() => {
    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') setIsOpen(false);
    }
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, []);

  const displayName = user?.firstName?.split('@')[0].split('.')[0] || 'User';
  const capitalizedName = displayName.charAt(0).toUpperCase() + displayName.slice(1);
  const initial = capitalizedName.charAt(0);

  const handleLogout = () => {
    setIsOpen(false);
    logout();
  };

  return (
    <div className={styles.userMenu} ref={menuRef}>
      <button
        className={styles.trigger}
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-haspopup="true"
      >
        <span className={styles.userName}>{capitalizedName}</span>
        <div className={styles.avatar}>{initial}</div>
      </button>

      {isOpen && (
        <div className={styles.dropdown}>
          <Link to="/profile" className={styles.dropdownItem} onClick={() => setIsOpen(false)}>
            <User size={18} />
            Profile
          </Link>
          <Link to="/settings" className={styles.dropdownItem} onClick={() => setIsOpen(false)}>
            <Settings size={18} />
            Settings
          </Link>
          <div className={styles.divider} />
          <button
            className={`${styles.dropdownItem} ${styles.danger}`}
            onClick={handleLogout}
          >
            <LogOut size={18} />
            Log out
          </button>
        </div>
      )}
    </div>
  );
}
