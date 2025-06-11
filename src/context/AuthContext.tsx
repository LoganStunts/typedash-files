
"use client";

import type { User, UserCredential } from "firebase/auth";
import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { auth as firebaseAuthInstance } from "@/lib/firebase"; 
import {
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  GoogleAuthProvider,
  FacebookAuthProvider,
  signInWithPopup,
  updateProfile, // Import updateProfile
} from "firebase/auth";
import { Loader2 } from "lucide-react";

interface UpdateProfileData {
  displayName?: string | null;
  photoURL?: string | null;
}

interface AuthContextType {
  currentUser: User | null;
  loading: boolean;
  isFirebaseConfigured: boolean;
  login: (email: string, pass: string) => Promise<UserCredential>;
  signup: (email: string, pass: string) => Promise<UserCredential>;
  logout: () => Promise<void>;
  signInWithGoogle: () => Promise<UserCredential>;
  signInWithFacebook: () => Promise<UserCredential>;
  updateUserProfile: (data: UpdateProfileData) => Promise<void>; // New method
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
  const isFirebaseConfigured = !!firebaseAuthInstance;

  useEffect(() => {
    if (isFirebaseConfigured && firebaseAuthInstance) {
      const unsubscribe = onAuthStateChanged(firebaseAuthInstance, (user) => {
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
  }, [isFirebaseConfigured]);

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

  const updateUserProfileFunc = async (data: UpdateProfileData) => {
    if (!firebaseAuthInstance || !firebaseAuthInstance.currentUser) {
      throw new Error("User not authenticated or Firebase not configured.");
    }
    // Filter out undefined properties to avoid errors with updateProfile
    const profileUpdateData: { displayName?: string | null; photoURL?: string | null } = {};
    if (data.displayName !== undefined) profileUpdateData.displayName = data.displayName;
    if (data.photoURL !== undefined) profileUpdateData.photoURL = data.photoURL;

    await updateProfile(firebaseAuthInstance.currentUser, profileUpdateData);
    // Refresh the currentUser state manually if onAuthStateChanged doesn't pick it up fast enough
    // or if properties on the user object itself need to be manually updated.
    // For displayName and photoURL, onAuthStateChanged should eventually reflect it.
    // For immediate UI update, you might set currentUser again here, but it can cause complexities.
    // A simpler approach is to rely on onAuthStateChanged or trigger a re-fetch of user if needed.
    // For now, we'll rely on onAuthStateChanged.
    if (firebaseAuthInstance.currentUser) { // Check again as it might have changed
        setCurrentUser(firebaseAuthInstance.currentUser); // Force a state update with the (potentially) new user object
    }
  };


  const value = {
    currentUser,
    loading,
    isFirebaseConfigured,
    login,
    signup,
    logout,
    signInWithGoogle,
    signInWithFacebook,
    updateUserProfile: updateUserProfileFunc, // Expose the new function
  };

  if (loading && isFirebaseConfigured) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }
  
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
