import { Home, LayoutDashboard, TrendingUp, Dumbbell } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export interface NavItem {
  path: string;
  icon: LucideIcon;
  desktopLabel: string;
  mobileLabel: string;
}

/**
 * Shared navigation items used across Header and MobileBottomNav
 */
export const NAV_ITEMS: NavItem[] = [
  { path: '/dashboard', icon: Home, desktopLabel: 'Dashboard', mobileLabel: 'Home' },
  { path: '/programs', icon: LayoutDashboard, desktopLabel: 'Programs', mobileLabel: 'Programs' },
  { path: '/progress', icon: TrendingUp, desktopLabel: 'Progress', mobileLabel: 'Progress' },
  { path: '/exercises', icon: Dumbbell, desktopLabel: 'Exercises', mobileLabel: 'Exercises' },
];

/**
 * Check if a navigation path is currently active
 * Special handling for dashboard which can be accessed via / or /dashboard
 */
export function isActivePath(currentPath: string, targetPath: string): boolean {
  if (targetPath === '/dashboard') {
    return currentPath === '/' || currentPath === '/dashboard';
  }
  return currentPath.startsWith(targetPath);
}
