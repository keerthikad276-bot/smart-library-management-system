import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { Session } from '@supabase/supabase-js';
import type { UserProfile, UserRole } from '../types';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { validatePasswordStrength } from '../lib/utils';

interface AuthResult {
  success: boolean;
  message?: string;
}

interface AuthContextType {
  user: UserProfile | null;
  session: Session | null;
  role: UserRole | null;
  loading: boolean;
  isConfigured: boolean;
  requestStudentOtp: (rollNumber: string, email: string) => Promise<AuthResult>;
  verifyStudentOtp: (email: string, token: string) => Promise<AuthResult>;
  loginAdmin: (email: string, password: string) => Promise<AuthResult>;
  sendAdminPasswordReset: (email: string) => Promise<AuthResult>;
  changeAdminPassword: (currentPassword: string, newPassword: string) => Promise<AuthResult>;
  completePasswordRecovery: (newPassword: string) => Promise<AuthResult>;
  refreshProfile: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const NOT_CONFIGURED_MSG =
  'Supabase is not configured yet. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your environment before signing in.';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const loadProfile = useCallback(async (userId: string): Promise<UserProfile | null> => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    if (error) {
      console.error('Failed to load profile:', error.message);
      return null;
    }
    return (data as UserProfile) ?? null;
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!isSupabaseConfigured || !session?.user?.id) return;
    const profile = await loadProfile(session.user.id);
    setUser(profile);
  }, [session?.user?.id, loadProfile]);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    let active = true;

    const init = async () => {
      try {
        const {
          data: { session: initialSession },
        } = await supabase.auth.getSession();

        if (!active) return;
        setSession(initialSession);

        if (initialSession?.user) {
          const profile = await loadProfile(initialSession.user.id);
          if (!active) return;
          if (profile && (profile.role === 'admin' || profile.is_verified)) {
            setUser(profile);
          } else {
            // Unverified accounts are never granted portal access
            setUser(null);
          }
        } else {
          setUser(null);
        }
      } catch (err) {
        console.error('Auth initialization error:', err);
        if (active) {
          setSession(null);
          setUser(null);
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    init();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, nextSession) => {
      if (!active) return;
      setSession(nextSession);

      if (event === 'SIGNED_OUT' || !nextSession?.user) {
        setUser(null);
        return;
      }

      if (event === 'PASSWORD_RECOVERY') {
        // Keep session active for /reset-password, do not treat as full dashboard login
        setUser(null);
        return;
      }

      const profile = await loadProfile(nextSession.user.id);
      if (!active) return;
      if (profile && (profile.role === 'admin' || profile.is_verified)) {
        setUser(profile);
      } else {
        setUser(null);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [loadProfile]);

  // Real Student OTP Step 1: Verify Roll Number + College Email via server-side Edge Function,
  // then trigger real Supabase Email OTP delivery.
  const requestStudentOtp = async (rollNumber: string, email: string): Promise<AuthResult> => {
    if (!isSupabaseConfigured) return { success: false, message: NOT_CONFIGURED_MSG };

    const cleanRoll = rollNumber.trim().toUpperCase();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanRoll || !cleanEmail) {
      return { success: false, message: 'College Roll Number and Email ID are required.' };
    }

    try {
      const { data: eligibility, error: fnError } = await supabase.functions.invoke(
        'verify-student-eligibility',
        { body: { rollNumber: cleanRoll, email: cleanEmail } }
      );

      if (fnError) {
        // Extract JSON error payload when available
        let msg = fnError.message || 'Could not verify student record.';
        try {
          const ctx = (fnError as { context?: Response }).context;
          if (ctx && typeof ctx.json === 'function') {
            const parsed = await ctx.json();
            if (parsed?.error) msg = parsed.error;
          }
        } catch {
          // keep default message
        }
        return { success: false, message: msg };
      }

      if (!eligibility?.eligible) {
        return {
          success: false,
          message:
            eligibility?.error ||
            'Roll Number and College Email ID do not match an active registered student.',
        };
      }

      const { error: otpError } = await supabase.auth.signInWithOtp({
        email: cleanEmail,
        options: {
          shouldCreateUser: true,
          data: { roll_number: cleanRoll },
        },
      });

      if (otpError) {
        return { success: false, message: otpError.message };
      }

      return {
        success: true,
        message: `A one-time verification code has been sent to ${cleanEmail}.`,
      };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unable to send verification code.';
      return { success: false, message };
    }
  };

  // Real Student OTP Step 2: Verify the emailed token with Supabase Auth
  const verifyStudentOtp = async (email: string, token: string): Promise<AuthResult> => {
    if (!isSupabaseConfigured) return { success: false, message: NOT_CONFIGURED_MSG };

    const cleanEmail = email.trim().toLowerCase();
    const cleanToken = token.trim().replace(/\s+/g, '');

    if (!cleanEmail || cleanToken.length < 6) {
      return { success: false, message: 'Enter the full verification code sent to your email.' };
    }

    try {
      const { data, error } = await supabase.auth.verifyOtp({
        email: cleanEmail,
        token: cleanToken,
        type: 'email',
      });

      if (error) {
        return { success: false, message: error.message || 'Invalid or expired OTP code.' };
      }

      if (!data.user) {
        return { success: false, message: 'Verification failed. Please request a new code.' };
      }

      const profile = await loadProfile(data.user.id);
      if (!profile) {
        await supabase.auth.signOut();
        return {
          success: false,
          message: 'Student profile was not found. Please contact the library administrator.',
        };
      }

      if (profile.role !== 'student') {
        await supabase.auth.signOut();
        return {
          success: false,
          message: 'This account is not registered as a student portal account.',
        };
      }

      if (!profile.is_verified) {
        await supabase.auth.signOut();
        return {
          success: false,
          message: 'Your email is not active in the college student roster. Contact the library office.',
        };
      }

      setUser(profile);
      return { success: true };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'OTP verification failed.';
      return { success: false, message };
    }
  };

  // Separate Admin Login — enforces role === 'admin' from database
  const loginAdmin = async (email: string, password: string): Promise<AuthResult> => {
    if (!isSupabaseConfigured) return { success: false, message: NOT_CONFIGURED_MSG };

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) {
      return { success: false, message: 'Email and password are required.' };
    }

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });

      if (error) {
        return { success: false, message: error.message };
      }

      if (!data.user) {
        return { success: false, message: 'Authentication failed.' };
      }

      const profile = await loadProfile(data.user.id);
      if (!profile || profile.role !== 'admin') {
        await supabase.auth.signOut();
        return {
          success: false,
          message: 'Access denied. Only authorized library administrators may sign in here.',
        };
      }

      setUser(profile);
      return { success: true };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Admin login failed.';
      return { success: false, message };
    }
  };

  // Admin Password Recovery via real Supabase email link
  const sendAdminPasswordReset = async (email: string): Promise<AuthResult> => {
    if (!isSupabaseConfigured) return { success: false, message: NOT_CONFIGURED_MSG };

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      return { success: false, message: 'Enter your administrator email address.' };
    }

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) return { success: false, message: error.message };
      return {
        success: true,
        message: 'If an administrator account exists for that email, a password reset link has been sent.',
      };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unable to send reset email.';
      return { success: false, message };
    }
  };

  // Admin Change Password — verifies current password first, then updates securely
  const changeAdminPassword = async (currentPassword: string, newPassword: string): Promise<AuthResult> => {
    if (!isSupabaseConfigured) return { success: false, message: NOT_CONFIGURED_MSG };
    if (!user || user.role !== 'admin') {
      return { success: false, message: 'Only authenticated administrators can change passwords.' };
    }

    if (!currentPassword) {
      return { success: false, message: 'Current password is required.' };
    }

    const strengthErr = validatePasswordStrength(newPassword);
    if (strengthErr) return { success: false, message: strengthErr };

    if (currentPassword === newPassword) {
      return { success: false, message: 'New password must be different from your current password.' };
    }

    try {
      // Re-authenticate with current password to verify it before updating
      const { error: verifyErr } = await supabase.auth.signInWithPassword({
        email: user.email,
        password: currentPassword,
      });

      if (verifyErr) {
        return { success: false, message: 'Current password is incorrect.' };
      }

      const { error: updateErr } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (updateErr) {
        return { success: false, message: updateErr.message };
      }

      // Sign out other stale sessions globally after password change if supported
      await supabase.auth.signOut({ scope: 'others' }).catch(() => {});

      return {
        success: true,
        message: 'Password updated successfully. Your previous password will no longer work.',
      };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Password update failed.';
      return { success: false, message };
    }
  };

  const completePasswordRecovery = async (newPassword: string): Promise<AuthResult> => {
    if (!isSupabaseConfigured) return { success: false, message: NOT_CONFIGURED_MSG };

    const strengthErr = validatePasswordStrength(newPassword);
    if (strengthErr) return { success: false, message: strengthErr };

    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) return { success: false, message: error.message };
      await supabase.auth.signOut();
      setUser(null);
      setSession(null);
      return {
        success: true,
        message: 'Your password has been reset. Please sign in with your new password.',
      };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to reset password.';
      return { success: false, message };
    }
  };

  const logout = async () => {
    if (isSupabaseConfigured) {
      await supabase.auth.signOut();
    }
    setUser(null);
    setSession(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        role: user?.role ?? null,
        loading,
        isConfigured: isSupabaseConfigured,
        requestStudentOtp,
        verifyStudentOtp,
        loginAdmin,
        sendAdminPasswordReset,
        changeAdminPassword,
        completePasswordRecovery,
        refreshProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
};
