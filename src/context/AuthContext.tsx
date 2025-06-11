
"use client";

import type { User } from "firebase/auth";
import { createContext, useContext, useEffect, useState, ReactNode } from "react";
// Rename imported 'auth' to 'firebaseAuth' to avoid naming conflict
import { auth as firebaseAuth } from "@/lib/firebase";
import {
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import { Loader2 } from "lucide-react";

interface AuthContextType {
  currentUser: User | null;
  loading: boolean;
  login: (email: string, pass: string) => Promise<any>;
  signup: (email: string, pass: string) => Promise<any>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Only attempt to use Firebase Auth if it has been initialized
    if (firebaseAuth) {
      const unsubscribe = onAuthStateChanged(firebaseAuth, (user) => {
        setCurrentUser(user);
        setLoading(false);
      });
      return unsubscribe; // Cleanup subscription on unmount
    } else {
      // Firebase is not initialized (e.g., API key missing)
      setCurrentUser(null);
      setLoading(false);
      // This warning will appear in the browser console
      console.warn(
        "Firebase is not configured or API key is missing. Authentication features will be disabled. " +
        "Please ensure all NEXT_PUBLIC_FIREBASE_ environment variables are correctly set in your .env.local file."
      );
    }
  }, []);

  const signup = (email: string, pass: string) => {
    if (!firebaseAuth) {
      return Promise.reject(new Error("Firebase not configured. Signup disabled."));
    }
    return createUserWithEmailAndPassword(firebaseAuth, email, pass);
  };

  const login = (email: string, pass: string) => {
    if (!firebaseAuth) {
      return Promise.reject(new Error("Firebase not configured. Login disabled."));
    }
    return signInWithEmailAndPassword(firebaseAuth, email, pass);
  };

  const logout = () => {
    if (!firebaseAuth) {
      return Promise.reject(new Error("Firebase not configured. Logout disabled."));
    }
    return signOut(firebaseAuth);
  };

  const value = {
    currentUser,
    loading,
    login,
    signup,
    logout,
  };

  // The loading screen will still show briefly even if Firebase isn't configured,
  // which is fine as setLoading(false) is called in both paths of the useEffect.
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
