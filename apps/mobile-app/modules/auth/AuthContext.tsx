'use client';

import React, { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import * as SecureStore from 'expo-secure-store';
import { authenticateWithBiometrics, checkBiometricSupport } from './biometricAuth';

const SESSION_TOKEN_KEY = 'user_session_token';

interface AuthContextValue {
  isAuthenticated: boolean;
  isBiometricReady: boolean;
  isLoading: boolean;
  loginWithBiometrics: () => Promise<boolean>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isBiometricReady, setIsBiometricReady] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function hydrateSession() {
      try {
        const [support, storedToken] = await Promise.all([
          checkBiometricSupport(),
          SecureStore.getItemAsync(SESSION_TOKEN_KEY),
        ]);

        if (!active) return;
        setIsBiometricReady(support.hasHardware && support.isEnrolled);
        setIsAuthenticated(Boolean(storedToken));
      } finally {
        if (active) setIsLoading(false);
      }
    }

    hydrateSession();
    return () => {
      active = false;
    };
  }, []);

  const loginWithBiometrics = useCallback(async (): Promise<boolean> => {
    const ok = await authenticateWithBiometrics('Sign in with Biometrics');
    if (!ok) return false;

    const sessionToken = `bio_${Date.now()}`;
    await SecureStore.setItemAsync(SESSION_TOKEN_KEY, sessionToken);
    setIsAuthenticated(true);
    return true;
  }, []);

  const logout = useCallback(async (): Promise<void> => {
    await SecureStore.deleteItemAsync(SESSION_TOKEN_KEY);
    setIsAuthenticated(false);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated,
        isBiometricReady,
        isLoading,
        loginWithBiometrics,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider.');
  }
  return ctx;
}
