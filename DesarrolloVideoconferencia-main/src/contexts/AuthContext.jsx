import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api, clearAuthToken, getAuthToken } from '../lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchProfile = useCallback(async (userId) => {
    if (!userId) return;
    const { user } = await api.auth.me();
    setProfile(user || null);
  }, []);

  useEffect(() => {
    const getSession = async () => {
      const token = getAuthToken();
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const { user } = await api.auth.me();
        setSession({ user });
        setProfile(user);
      } catch {
        clearAuthToken();
        setSession(null);
        setProfile(null);
      }
      setLoading(false);
    };

    getSession();
  }, [fetchProfile]);

  const signIn = useCallback(async (email, password) => {
    const data = await api.auth.login(email, password);
    setSession({ user: data.user });
    setProfile(data.user);
    return data;
  }, []);

  const signUp = useCallback(async ({ email, password, displayName, role }) => {
    return api.auth.register({
      email,
      password,
      displayName,
      role,
    });
  }, []);

  const signOut = useCallback(async () => {
    await api.auth.signOut();
    setSession(null);
    setProfile(null);
  }, []);

  const isDean = profile?.role === 'dean';
  const isDocente = profile?.role === 'docente';
  const isEstudiante = profile?.role === 'estudiante';
  const canCreateMeetings = isDean;

  const value = {
    session,
    profile,
    user: session?.user ?? null,
    loading,
    signIn,
    signUp,
    signOut,
    isDean,
    isDocente,
    isEstudiante,
    canCreateMeetings,
    refreshProfile: () => fetchProfile(session?.user?.id),
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
