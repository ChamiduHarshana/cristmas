import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth';
import { auth, googleProvider, isFirebaseConfigured } from '../firebase';

export interface AppUser {
  uid: string;
  displayName: string;
  photoURL: string | null;
  email: string | null;
  isDemo: boolean;
}

interface AuthContextValue {
  user: AppUser | null;
  authReady: boolean;
  signingIn: boolean;
  authError: string | null;
  clearAuthError: () => void;
  signInWithGoogle: () => Promise<void>;
  enterDemoMode: () => void;
  signOut: () => Promise<void>;
}

const DEMO_USER_STORAGE_KEY = 'christmas_ar_demo_user_active';

const AuthContext = createContext<AuthContextValue | null>(null);

function mapFirebaseUser(fbUser: User): AppUser {
  return {
    uid: fbUser.uid,
    displayName: fbUser.displayName || 'Holiday Creator',
    photoURL: fbUser.photoURL,
    email: fbUser.email,
    isDemo: false,
  };
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AppUser | null>(null);
  const [authReady, setAuthReady] = useState(!isFirebaseConfigured);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      if (localStorage.getItem(DEMO_USER_STORAGE_KEY) === 'true') {
        setUser({
          uid: 'demo-local-creator',
          displayName: 'Guest Creator',
          photoURL: null,
          email: null,
          isDemo: true,
        });
      }
      setAuthReady(true);
      return;
    }

    // Complete pending redirect sign-in if returning from mobile Google redirect
    void getRedirectResult(auth).catch((err: unknown) => {
      const msg = err instanceof Error ? err.message : 'Google sign-in redirect failed.';
      setAuthError(msg);
    });

    const unsubscribe = onAuthStateChanged(auth, (fbUser) => {
      if (fbUser) {
        setUser(mapFirebaseUser(fbUser));
        setAuthError(null);
      } else {
        setUser(null);
      }
      setAuthReady(true);
    });

    return unsubscribe;
  }, []);

  const signInWithGoogle = async () => {
    if (!isFirebaseConfigured || !auth || !googleProvider) {
      setAuthError(
        'Firebase keys are not configured yet. Add VITE_FIREBASE_* env variables or use Local Demo Mode below.',
      );
      return;
    }

    setSigningIn(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (
        code === 'auth/popup-blocked' ||
        code === 'auth/operation-not-supported-in-this-environment'
      ) {
        try {
          await signInWithRedirect(auth, googleProvider);
          return;
        } catch (redirectErr: unknown) {
          setAuthError(
            redirectErr instanceof Error
              ? redirectErr.message
              : 'Could not complete Google Sign-In.',
          );
        }
      } else if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
        setAuthError(
          err instanceof Error ? err.message : 'Google Sign-In failed. Please try again.',
        );
      }
    } finally {
      setSigningIn(false);
    }
  };

  const enterDemoMode = () => {
    localStorage.setItem(DEMO_USER_STORAGE_KEY, 'true');
    setUser({
      uid: 'demo-local-creator',
      displayName: 'Guest Creator',
      photoURL: null,
      email: null,
      isDemo: true,
    });
    setAuthError(null);
  };

  const signOut = async () => {
    localStorage.removeItem(DEMO_USER_STORAGE_KEY);
    if (auth && isFirebaseConfigured) {
      await firebaseSignOut(auth);
    }
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        signingIn,
        authError,
        clearAuthError: () => setAuthError(null),
        signInWithGoogle,
        enterDemoMode,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
