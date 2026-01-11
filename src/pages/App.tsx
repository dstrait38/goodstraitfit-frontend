import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { pageZoomTransition } from '../utils/animations';
import { AuthProvider, useAuth } from '../context/AuthContext';
import { ThemeProvider } from '../context/ThemeContext';
import { Layout } from '../components/Layout';
import Hero from '../components/Hero';
import Login from '../pages/Login';
import CreateUser from './CreateUser';
import Dashboard from './Dashboard';
import ProgramBuilder from './ProgramBuilder';
import ActiveSession from './ActiveSession';
import SessionLog from './SessionLog';
import SessionHistory from './SessionHistory';
import SessionLogDetail from './SessionLogDetail';
import ExerciseLibrary from './ExerciseLibrary';
import ExerciseDetail from './ExerciseDetail';
import Progress from './Progress';
import Settings from './Settings';
import type { ReactNode } from 'react';

/**
 * Protected Route component to restrict access to authenticated users only
 * Redirects to login page if user is not authenticated
 *
 * @param {Object} props - Component props
 * @param {ReactNode} props.children - Child component to render if authenticated
 */
const ProtectedRoute = ({ children }: { children: ReactNode }) => {
  const { isAuthenticated, loading } = useAuth();

  // Show loading state if still checking authentication
  if (loading) {
    return <div>Loading...</div>;
  }

  // Redirect to login if not authenticated
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // Render children if authenticated
  return children;
};

/**
 * PublicRoute component to prevent authenticated users from accessing login/signup pages
 * Redirects to dashboard if user is already authenticated
 *
 * @param {Object} props - Component props
 * @param {ReactNode} props.children - Child component to render if not authenticated
 * @param {boolean} props.restricted - Whether to restrict authenticated users
 */
const PublicRoute = ({
  children,
  restricted = false
}: {
  children: ReactNode,
  restricted?: boolean
}) => {
  const { isAuthenticated, loading } = useAuth();

  // Show loading state if still checking authentication
  if (loading) {
    return <div>Loading...</div>;
  }

  // Redirect to dashboard if authenticated and route is restricted
  if (isAuthenticated && restricted) {
    return <Navigate to="/dashboard" replace />;
  }

  // Render children if not authenticated or route is not restricted
  return children;
};

/**
 * Application routes component
 * Contains all route definitions and navigation structure
 */
function AppRoutes() {
  const location = useLocation();

  return (
    <Layout>
      <AnimatePresence mode="wait">
        <Routes location={location} key={location.pathname}>
          {/* Public routes */}
          <Route path="/" element={
            <motion.div {...pageZoomTransition}>
              <PublicRoute>
                <Hero />
              </PublicRoute>
            </motion.div>
          } />
          <Route path="/login" element={
            <motion.div {...pageZoomTransition}>
              <PublicRoute restricted={true}>
                <Login />
              </PublicRoute>
            </motion.div>
          } />
          <Route path="/createUser" element={
            <motion.div {...pageZoomTransition}>
              <PublicRoute restricted={true}>
                <CreateUser />
              </PublicRoute>
            </motion.div>
          } />

          {/* Protected routes */}
          <Route path="/dashboard" element={
            <motion.div {...pageZoomTransition}>
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            </motion.div>
          } />
          <Route path="/program/:id/edit" element={
            <motion.div {...pageZoomTransition}>
              <ProtectedRoute>
                <ProgramBuilder />
              </ProtectedRoute>
            </motion.div>
          } />
          <Route path="/session" element={
            <motion.div {...pageZoomTransition}>
              <ProtectedRoute>
                <ActiveSession />
              </ProtectedRoute>
            </motion.div>
          } />
          <Route path="/session/:sessionId" element={
            <motion.div {...pageZoomTransition}>
              <ProtectedRoute>
                <ActiveSession />
              </ProtectedRoute>
            </motion.div>
          } />
          <Route path="/log" element={
            <motion.div {...pageZoomTransition}>
              <ProtectedRoute>
                <SessionLog />
              </ProtectedRoute>
            </motion.div>
          } />
          <Route path="/log/:sessionId" element={
            <motion.div {...pageZoomTransition}>
              <ProtectedRoute>
                <SessionLog />
              </ProtectedRoute>
            </motion.div>
          } />
          <Route path="/history" element={
            <motion.div {...pageZoomTransition}>
              <ProtectedRoute>
                <SessionHistory />
              </ProtectedRoute>
            </motion.div>
          } />
          <Route path="/history/:sessionLogId" element={
            <motion.div {...pageZoomTransition}>
              <ProtectedRoute>
                <SessionLogDetail />
              </ProtectedRoute>
            </motion.div>
          } />
          <Route path="/exercises" element={
            <motion.div {...pageZoomTransition}>
              <ProtectedRoute>
                <ExerciseLibrary />
              </ProtectedRoute>
            </motion.div>
          } />
          <Route path="/exercises/:exerciseName" element={
            <motion.div {...pageZoomTransition}>
              <ProtectedRoute>
                <ExerciseDetail />
              </ProtectedRoute>
            </motion.div>
          } />
          <Route path="/progress" element={
            <motion.div {...pageZoomTransition}>
              <ProtectedRoute>
                <Progress />
              </ProtectedRoute>
            </motion.div>
          } />
          <Route path="/settings" element={
            <motion.div {...pageZoomTransition}>
              <ProtectedRoute>
                <Settings />
              </ProtectedRoute>
            </motion.div>
          } />
          {/* Redirect old my-exercises route to exercises */}
          <Route path="/my-exercises" element={<Navigate to="/exercises" replace />} />

          {/* Fallback route */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AnimatePresence>
    </Layout>
  );
}

/**
 * Main App component
 * Wraps the application with AuthProvider and ThemeProvider contexts
 */
function App() {
  return (
    <AuthProvider>
      <ThemeProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </ThemeProvider>
    </AuthProvider>
  );
}

export default App;
