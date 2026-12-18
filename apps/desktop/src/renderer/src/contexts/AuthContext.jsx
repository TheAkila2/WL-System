import { createContext, useContext, useState, useEffect } from 'react';
import authService from '../services/auth';
import toast from 'react-hot-toast';

const AuthContext = createContext(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        if (authService.isAuthenticated()) {
          const currentUser = authService.getCurrentUser();
          setUser(currentUser);

          try {
            await authService.getMe();
          } catch (error) {
            authService.logout();
            setUser(null);
          }
        }
      } catch (error) {
        console.error('Auth check failed:', error);
      } finally {
        setLoading(false);
      }
    };

    checkAuth();
  }, []);

  const login = async (email, password) => {
    try {
      const response = await authService.login(email, password);
      setUser(response.data.user);
      toast.success(`Welcome back, ${response.data.user.name}!`);
      return response;
    } catch (error) {
      const message = error.response?.data?.message || 'Login failed';
      toast.error(message);
      throw error;
    }
  };

  const bootstrap = async (name, email, password) => {
    try {
      const response = await authService.bootstrap(name, email, password);
      setUser(response.data.user);
      toast.success(`Welcome, ${response.data.user.name}!`);
      return response;
    } catch (error) {
      const message = error.response?.data?.message || 'Setup failed';
      toast.error(message);
      throw error;
    }
  };

  // Called by LicenseGate once the Google + activation-code check passes -
  // there's no separate password step for the local account.
  const autoLogin = async () => {
    const response = await authService.autoLogin();
    setUser(response.data.user);
    return response;
  };

  const logout = () => {
    authService.logout();
    setUser(null);
    toast.success('Logged out successfully');
  };

  const value = {
    user,
    loading,
    login,
    bootstrap,
    autoLogin,
    logout,
    isAuthenticated: !!user,
    hasRole: (...roles) => user && roles.includes(user.role),
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
