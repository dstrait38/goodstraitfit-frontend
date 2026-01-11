import { useAuth } from '../context/AuthContext';
import { Header } from './layout/Header';
import { MobileBottomNav } from './layout/MobileBottomNav';
import { PageBackground } from './layout/PageBackground';
import styles from './Layout.module.css';

interface LayoutProps {
  children: React.ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const { isAuthenticated } = useAuth();

  return (
    <PageBackground>
      <div className={styles.layout}>
        <Header />
        <main className={styles.main}>
          {children}
        </main>
        {isAuthenticated && <MobileBottomNav />}
      </div>
    </PageBackground>
  );
}
