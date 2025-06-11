
"use client";

import type { User, UserCredential } from "firebase/auth";
import { createContext, useContext, useEffect, useState, ReactNode } from "react";
// Import the actual firebaseAuth instance to check its initialization status
import { auth as firebaseAuthInstance } from "@/lib/firebase"; 
import {
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  GoogleAuthProvider,
  FacebookAuthProvider,
  signInWithPopup,
  getAuth, // Keep getAuth for type if needed, but firebaseAuthInstance is key
} from "firebase/auth";
import { Loader2 } from "lucide-react";

interface AuthContextType {
  currentUser: User | null;
  loading: boolean;
  isFirebaseConfigured: boolean; // New state to indicate if Firebase is configured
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
  // Determine if Firebase is configured by checking if the auth instance from lib/firebase is initialized
  const isFirebaseConfigured = !!firebaseAuthInstance;

  useEffect(() => {
    // Only set up auth state listener if Firebase is configured and firebaseAuthInstance is available
    if (isFirebaseConfigured && firebaseAuthInstance) {
      const unsubscribe = onAuthStateChanged(firebaseAuthInstance, (user) => {
        setCurrentUser(user);
        setLoading(false);
      });
      return unsubscribe; 
    } else {
      setCurrentUser(null);
      setLoading(false);
      // This warning is helpful for developers
      console.warn(
        "Firebase is not configured or API key is missing. Authentication features will be disabled. " +
        "Please ensure all NEXT_PUBLIC_FIREBASE_ environment variables are correctly set in your .env.local file."
      );
    }
  }, [isFirebaseConfigured]); // Depend on isFirebaseConfigured

  const signup = (email: string, pass: string) => {
    if (!firebaseAuthInstance) {
      return Promise.reject(new Error("Firebase not configured. Signup disabled."));
    }
    return createUserWithEmailAndPassword(firebaseAuthInstance, email, pass);
  };

  const login = (email: string, pass: string) => {
    if (!firebaseAuthInstance) {
      return Promise.reject(new Error("Firebase not configured. Login disabled."));
    }
    return signInWithEmailAndPassword(firebaseAuthInstance, email, pass);
  };

  const logout = () => {
    if (!firebaseAuthInstance) {
      return Promise.reject(new Error("Firebase not configured. Logout disabled."));
    }
    return signOut(firebaseAuthInstance);
  };

  const signInWithGoogle = () => {
    if (!firebaseAuthInstance) {
      return Promise.reject(new Error("Firebase not configured. Google Sign-In disabled."));
    }
    const provider = new GoogleAuthProvider();
    return signInWithPopup(firebaseAuthInstance, provider);
  };

  const signInWithFacebook = () => {
    if (!firebaseAuthInstance) {
      return Promise.reject(new Error("Firebase not configured. Facebook Sign-In disabled."));
    }
    const provider = new FacebookAuthProvider();
    return signInWithPopup(firebaseAuthInstance, provider);
  };

  const value = {
    currentUser,
    loading,
    isFirebaseConfigured, // Expose the configuration status
    login,
    signup,
    logout,
    signInWithGoogle,
    signInWithFacebook,
  };

  if (loading && isFirebaseConfigured) { // Only show full page loader if configured and loading
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }
  // If not configured, or loading is complete, render children.
  // Specific pages (login/signup) will handle the "not configured" message.
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
