
"use client";

import type { User, UserCredential } from "firebase/auth";
import { createContext, useContext, useEffect, useState, ReactNode } from "react";
// Rename imported 'auth' to 'firebaseAuth' to avoid naming conflict
import { auth as firebaseAuth } from "@/lib/firebase";
import {
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  GoogleAuthProvider,
  FacebookAuthProvider,
  signInWithPopup,
} from "firebase/auth";
import { Loader2 } from "lucide-react";

interface AuthContextType {
  currentUser: User | null;
  loading: boolean;
  login: (email: string, pass: string) => Promise<UserCredential>;
  signup: (email: string, pass: string) => Promise<UserCredential>;
  logout: () => Promise<void>;
  signInWithGoogle: () => Promise<UserCredential>;
  signInWithFacebook: () => Promise<UserCredential>;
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
    if (firebaseAuth) {
      const unsubscribe = onAuthStateChanged(firebaseAuth, (user) => {
        setCurrentUser(user);
        setLoading(false);
      });
      return unsubscribe; 
    } else {
      setCurrentUser(null);
      setLoading(false);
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

  const signInWithGoogle = () => {
    if (!firebaseAuth) {
      return Promise.reject(new Error("Firebase not configured. Google Sign-In disabled."));
    }
    const provider = new GoogleAuthProvider();
    return signInWithPopup(firebaseAuth, provider);
  };

  const signInWithFacebook = () => {
    if (!firebaseAuth) {
      return Promise.reject(new Error("Firebase not configured. Facebook Sign-In disabled."));
    }
    const provider = new FacebookAuthProvider();
    return signInWithPopup(firebaseAuth, provider);
  };

  const value = {
    currentUser,
    loading,
    login,
    signup,
    logout,
    signInWithGoogle,
    signInWithFacebook,
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
