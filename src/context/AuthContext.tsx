import { createContext, useContext, useState, useEffect } from 'react';
import type { ReactNode } from 'react';
import { loginUser, logoutUser } from '../lib/auth';
import type { LoginFormData } from '../schema/AuthSchema';

/**
 * User interface defining the structure of a user object
 */
interface User {
  id: string;
  username: string;
  email: string;
  // Add more user properties as needed
}

/**
 * Auth context interface defining the shape of our authentication context
 */
interface AuthContextType {
  isAuthenticated: boolean;  // Whether the user is authenticated
  user: User | null;         // User data if authenticated
  login: (credentials: LoginFormData) => Promise<User>; // Function to log in
  logout: () => Promise<void>;        // Function to log out
  updateUser: (user: User) => void;   // Function to update user data
  loading: boolean;          // Whether the auth state is being loaded
}

// Create the context with a default value of null
const AuthContext = createContext<AuthContextType | null>(null);

/**
 * Auth Provider component that wraps the application and provides authentication state
 * @param {ReactNode} children - Child components
 */
export const AuthProvider = ({ children }: { children: ReactNode }) => {

  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // On mount, restore user from sessionStorage if available
  useEffect(() => {
    const storedUser = sessionStorage.getItem('user');
    if (storedUser) {
      try {
        const userData = JSON.parse(storedUser);
        setUser(userData);
        setIsAuthenticated(true);
      } catch {
        // Corrupt data - clear it silently
        sessionStorage.removeItem('user');
      }
    }
    setLoading(false);
  }, []);

  // Login: call API, then update state
  const login = async (credentials: LoginFormData): Promise<User> => {
    const response = await loginUser(credentials);
    const { user: userData } = response.data;
    
    setUser(userData);
    setIsAuthenticated(true);
    sessionStorage.setItem('user', JSON.stringify(userData));
    
    return userData;
  };

  // Logout: call API to blacklist tokens, then clear state
  const logout = async () => {
    try {
      await logoutUser();
    } catch {
      // API failure is acceptable - continue to clear local state
    } finally {
      setUser(null);
      setIsAuthenticated(false);
      sessionStorage.removeItem('user');
    }
  };

  // Update user data (e.g., after profile update)
  const updateUser = (userData: User) => {
    setUser(userData);
    sessionStorage.setItem('user', JSON.stringify(userData));
  };

  // Provide the authentication context to children
  return (
    <AuthContext.Provider value={{ isAuthenticated, user, login, logout, updateUser, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

/**
 * Custom hook to use the authentication context
 * @returns {AuthContextType} The authentication context
 * @throws {Error} If used outside of an AuthProvider
 */
// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
