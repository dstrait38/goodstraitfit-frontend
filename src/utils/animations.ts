/**
 * Shared animation configurations for consistent motion design across the app
 * Following Apple's design language with smooth, premium easing curves
 */

// Apple-inspired easing curve for smooth, natural motion
export const EASE_SMOOTH = [0.22, 1, 0.36, 1] as const;

// Shared page transition for all routes
// Modern, subtle fade with slight scale - feels responsive, not distracting
export const pageZoomTransition = {
  initial: { opacity: 0, scale: 0.98 },
  animate: { opacity: 1, scale: 1 },
  exit: { opacity: 0, scale: 0.98 },
  transition: { duration: 0.35, ease: [0.4, 0, 0.2, 1] as const }, // Material Design easing
};

// Page transition animations (legacy - for reference)
export const pageTransition = {
  initial: { opacity: 0, y: 8, scale: 0.98 },
  animate: { opacity: 1, y: 0, scale: 1 },
  exit: { opacity: 0, scale: 0.98 },
  transition: { duration: 0.45, ease: EASE_SMOOTH },
};

// Card entrance animation (for weeks)
export const cardEnter = {
  initial: { opacity: 0, y: 8, scale: 0.98 },
  animate: { opacity: 1, y: 0, scale: 1 },
  exit: { opacity: 0, scale: 0.95 },
  transition: { duration: 0.3, ease: EASE_SMOOTH },
};

// List item animation (for workouts)
export const listItemSlide = {
  initial: { opacity: 0, x: -8 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: 20 },
  transition: { duration: 0.25, ease: EASE_SMOOTH },
};

// Exercise card animation
export const exerciseCard = {
  initial: { opacity: 0, y: 4 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, scale: 0.9 },
  transition: { duration: 0.2, ease: EASE_SMOOTH },
};

// Hover effect for interactive cards
export const cardHover = {
  scale: 1.01,
  boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)',
};

// Collapse/expand animation
export const collapseExpand = {
  initial: { height: 0, opacity: 0 },
  animate: { height: 'auto', opacity: 1 },
  exit: { height: 0, opacity: 0 },
  transition: { duration: 0.3, ease: EASE_SMOOTH },
};
