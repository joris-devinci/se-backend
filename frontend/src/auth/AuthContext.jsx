import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { apiRequest } from '../api/client';

const AuthContext = createContext(null);
export function AuthProvider({ children }) {
  const [auth, setAuth] = useState({ status: 'loading', user: null, error: '' });
  const requestNumber = useRef(0);
  const checkSession = useCallback(async () => {
    const currentRequest = ++requestNumber.current;
    try {
      const user = await apiRequest('/user/me', { protectedRequest: true });
      if (!user || Array.isArray(user) || (!user.email && user.id == null && user.userId == null)) {
        throw new Error('The server returned invalid session details.');
      }
      if (currentRequest === requestNumber.current) {
        setAuth({ status: 'authenticated', user, error: '' });
        return user;
      }
    } catch (error) {
      if (currentRequest === requestNumber.current) setAuth({
        status: error.status === 401 ? 'anonymous' : 'error', user: null, error: error.message,
      });
    }
    return null;
  }, []);
  const clearSession = useCallback(() => {
    ++requestNumber.current;
    setAuth({ status: 'anonymous', user: null, error: '' });
  }, []);
  useEffect(() => {
    checkSession();
    const onVisibility = () => { if (document.visibilityState === 'visible') checkSession(); };
    window.addEventListener('auth:expired', clearSession);
    window.addEventListener('focus', checkSession);
    window.addEventListener('pageshow', checkSession);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      ++requestNumber.current;
      window.removeEventListener('auth:expired', clearSession);
      window.removeEventListener('focus', checkSession);
      window.removeEventListener('pageshow', checkSession);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [checkSession, clearSession]);
  return <AuthContext.Provider value={{ ...auth, checkSession, clearSession }}>{children}</AuthContext.Provider>;
}
export function useAuth() { return useContext(AuthContext); }
