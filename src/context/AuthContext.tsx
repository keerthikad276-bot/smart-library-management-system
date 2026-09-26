import React, { createContext, useContext, useEffect, useState } from 'react';
import type { UserProfile, UserRole } from '../types';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { DEMO_ADMIN, DEMO_STUDENT } from '../lib/mockData';

interface AuthContextType {
  user: UserProfile | null;
  role: UserRole;
  loading: boolean;
  login: (email: string, password: string, selectedRole: UserRole) => Promise<{ success: boolean; message?: string }>;
  register: (email: string, password: string, fullName: string, role: UserRole) => Promise<{ success: boolean; message?: string }>;
  logout: () => Promise<void>;
  loginAsDemoStudent: () => void;
  loginAsDemoAdmin: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(() => {
    const saved = localStorage.getItem('smart_library_user');
    return saved ? JSON.parse(saved) : DEMO_STUDENT;
  });
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const initAuth = async () => {
      if (isSupabaseConfigured) {
        try {
          const { data: { session } } = await supabase.auth.getSession();
          if (session?.user) {
            const { data: profile } = await supabase
              .from('profiles')
              .select('*')
              .eq('id', session.user.id)
              .single();
            if (profile) {
              setUser(profile);
              localStorage.setItem('smart_library_user', JSON.stringify(profile));
            }
          }
        } catch (err) {
          console.error('Supabase session init error:', err);
        }
      }
      setLoading(false);
    };

    initAuth();
  }, []);

  const login = async (email: string, password: string, selectedRole: UserRole) => {
    if (isSupabaseConfigured) {
      try {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) return { success: false, message: error.message };
        
        if (data.user) {
          const { data: profile } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', data.user.id)
            .single();
            
          if (profile) {
            setUser(profile);
            localStorage.setItem('smart_library_user', JSON.stringify(profile));
            return { success: true };
          }
        }
      } catch (err: any) {
        return { success: false, message: err.message || 'Login failed' };
      }
    }

    // Demo Mode fallback login logic
    const mockUser: UserProfile = {
      id: selectedRole === 'admin' ? 'admin-demo-001' : `student-${Date.now()}`,
      email: email.trim(),
      full_name: email.split('@')[0].replace('.', ' ').toUpperCase(),
      role: selectedRole,
      created_at: new Date().toISOString()
    };

    setUser(mockUser);
    localStorage.setItem('smart_library_user', JSON.stringify(mockUser));
    return { success: true };
  };

  const register = async (email: string, password: string, fullName: string, role: UserRole) => {
    if (isSupabaseConfigured) {
      try {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: fullName, role }
          }
        });
        if (error) return { success: false, message: error.message };
        
        if (data.user) {
          const newProfile: UserProfile = {
            id: data.user.id,
            email,
            full_name: fullName,
            role
          };
          setUser(newProfile);
          localStorage.setItem('smart_library_user', JSON.stringify(newProfile));
          return { success: true };
        }
      } catch (err: any) {
        return { success: false, message: err.message || 'Registration failed' };
      }
    }

    // Demo Mode register fallback
    const newUser: UserProfile = {
      id: `user-${Date.now()}`,
      email,
      full_name: fullName,
      role,
      created_at: new Date().toISOString()
    };

    setUser(newUser);
    localStorage.setItem('smart_library_user', JSON.stringify(newUser));
    return { success: true };
  };

  const logout = async () => {
    if (isSupabaseConfigured) {
      await supabase.auth.signOut();
    }
    setUser(null);
    localStorage.removeItem('smart_library_user');
  };

  const loginAsDemoStudent = () => {
    setUser(DEMO_STUDENT);
    localStorage.setItem('smart_library_user', JSON.stringify(DEMO_STUDENT));
  };

  const loginAsDemoAdmin = () => {
    setUser(DEMO_ADMIN);
    localStorage.setItem('smart_library_user', JSON.stringify(DEMO_ADMIN));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        role: user?.role || 'student',
        loading,
        login,
        register,
        logout,
        loginAsDemoStudent,
        loginAsDemoAdmin,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
