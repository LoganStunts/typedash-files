
"use client";

import type { User, UserCredential } from "firebase/auth";
import { createContext, useContext, useEffect, useState, ReactNode, useCallback } from "react";
import { auth as firebaseAuthInstance } from "@/lib/firebase"; 
import {
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  GoogleAuthProvider,
  FacebookAuthProvider,
  signInWithPopup,
  updateProfile,
} from "firebase/auth";
import LoadingScreen from "@/components/LoadingScreen";

// Default avatar for guests if none is set.
const DEFAULT_GUEST_AVATAR_URL = 'https://placehold.co/100x100.png'; // Illustrated person portrait placeholder

interface UpdateProfileData {
  displayName?: string | null;
  photoURL?: string | null;
}

interface AuthContextType {
  currentUser: User | null;
  loading: boolean;
  isFirebaseConfigured: boolean;
  isGuest: boolean;
  guestName: string | null;
  guestAvatarUrl: string | null;
  login: (email: string, pass: string) => Promise<UserCredential>;
  signup: (email: string, pass: string) => Promise<UserCredential>;
  logout: () => Promise<void>;
  signInWithGoogle: () => Promise<UserCredential>;
  signInWithFacebook: () => Promise<UserCredential>;
  updateUserProfile: (data: UpdateProfileData) => Promise<void>;
  deleteCurrentUser: () => Promise<void>; // Keep this signature
  signInAsGuest: (name?: string) => void;
  signOutGuest: () => void;
  updateGuestName: (newName: string) => void;
  updateGuestAvatarUrl: (newUrl: string) => void;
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

const GUEST_NAME_STORAGE_KEY = 'typedash-guest-name';
const IS_GUEST_STORAGE_KEY = 'typedash-is-guest';
const GUEST_AVATAR_URL_STORAGE_KEY = 'typedash-guest-avatar-url';


export function AuthProvider({ children }: AuthProviderProps) {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isGuest, setIsGuest] = useState<boolean>(false);
  const [guestName, setGuestName] = useState<string | null>(null);
  const [guestAvatarUrl, setGuestAvatarUrl] = useState<string | null>(DEFAULT_GUEST_AVATAR_URL);
  const isFirebaseConfigured = !!firebaseAuthInstance;
  const [isInitialCheckDone, setIsInitialCheckDone] = useState(false);


  useEffect(() => {
    // This effect runs on the client to check for guest state from localStorage
    // or set up the Firebase auth listener.
    let isGuestSession = false;
    try {
      if (localStorage.getItem(IS_GUEST_STORAGE_KEY) === 'true') {
        const storedGuestName = localStorage.getItem(GUEST_NAME_STORAGE_KEY);
        const storedGuestAvatarUrl = localStorage.getItem(GUEST_AVATAR_URL_STORAGE_KEY);
        
        setIsGuest(true);
        setGuestName(storedGuestName || "Guest");
        setGuestAvatarUrl(storedGuestAvatarUrl || DEFAULT_GUEST_AVATAR_URL);
        setCurrentUser(null);
        setLoading(false); // Guest session found, no more loading needed.
        isGuestSession = true;
      }
    } catch (e) {
      console.warn("Could not read guest state from localStorage", e);
    }
    
    // Once localStorage is checked, we can proceed.
    setIsInitialCheckDone(true);

    if (isGuestSession) {
      return; // Stop if it's a guest session.
    }

    if (isFirebaseConfigured && firebaseAuthInstance) {
      const unsubscribe = onAuthStateChanged(firebaseAuthInstance, (user) => {
        if (user) { 
          clearGuestState(); 
        }
        setCurrentUser(user);
        setLoading(false);
      });
      return unsubscribe; 
    } else {
      setCurrentUser(null);
      setLoading(false);
    }
  }, [isFirebaseConfigured]);

  const clearGuestState = () => {
    setIsGuest(false);
    setGuestName(null);
    setGuestAvatarUrl(DEFAULT_GUEST_AVATAR_URL); 
    try {
      localStorage.removeItem(IS_GUEST_STORAGE_KEY);
      localStorage.removeItem(GUEST_NAME_STORAGE_KEY);
      localStorage.removeItem(GUEST_AVATAR_URL_STORAGE_KEY);
    } catch (e) {
      console.warn("Could not clear guest state from localStorage", e);
    }
  };
  
  const commonAuthActionCleanup = async () => {
    clearGuestState();
  };

  const signup = async (email: string, pass: string) => {
    if (!firebaseAuthInstance) {
      return Promise.reject(new Error("Firebase not configured. Signup disabled."));
    }
    await commonAuthActionCleanup();
    return createUserWithEmailAndPassword(firebaseAuthInstance, email, pass);
  };

  const login = async (email: string, pass: string) => {
    if (!firebaseAuthInstance) {
      return Promise.reject(new Error("Firebase not configured. Login disabled."));
    }
    await commonAuthActionCleanup();
    return signInWithEmailAndPassword(firebaseAuthInstance, email, pass);
  };

  const logout = async () => {
    if (!firebaseAuthInstance || (isGuest && !currentUser)) { 
      signOutGuest(); 
      return Promise.resolve();
    }
    await commonAuthActionCleanup(); 
    return signOut(firebaseAuthInstance); 
  };

  const signInWithGoogle = async () => {
    if (!firebaseAuthInstance) {
      return Promise.reject(new Error("Firebase not configured. Google Sign-In disabled."));
    }
    await commonAuthActionCleanup();
    const provider = new GoogleAuthProvider();
    return signInWithPopup(firebaseAuthInstance, provider);
  };

  const signInWithFacebook = async () => {
    if (!firebaseAuthInstance) {
      return Promise.reject(new Error("Firebase not configured. Facebook Sign-In disabled."));
    }
    await commonAuthActionCleanup();
    const provider = new FacebookAuthProvider();
    return signInWithPopup(firebaseAuthInstance, provider);
  };

  const updateUserProfileFunc = async (data: UpdateProfileData) => {
    if (isGuest || !firebaseAuthInstance || !firebaseAuthInstance.currentUser) {
      throw new Error("User not authenticated or Firebase not configured.");
    }
    const profileUpdateData: { displayName?: string | null; photoURL?: string | null } = {};
    if (data.displayName !== undefined) profileUpdateData.displayName = data.displayName;
    if (data.photoURL !== undefined) profileUpdateData.photoURL = data.photoURL;

    await updateProfile(firebaseAuthInstance.currentUser, profileUpdateData);
    if (firebaseAuthInstance.currentUser) {
        setCurrentUser(firebaseAuthInstance.currentUser); 
    }
  };

  const deleteCurrentUserFunc = async () => {
    if (isGuest || !firebaseAuthInstance || !firebaseAuthInstance.currentUser) {
      throw new Error("User not authenticated or Firebase not configured.");
    }
    // The actual deletion logic (e.g., firebaseAuthInstance.currentUser.delete())
    // might require recent sign-in for security reasons and often involves re-authentication.
    // This should be handled carefully, often by prompting the user to re-enter their password.
    // For now, this is a placeholder; proper implementation needs careful consideration of Firebase's API and security.
    await firebaseAuthInstance.currentUser.delete();
    setCurrentUser(null); // Update local state after successful deletion
  };


  const signInAsGuest = useCallback((name?: string) => {
    const finalGuestName = name && name.trim() !== "" ? name.trim() : "Guest";
    if (firebaseAuthInstance && firebaseAuthInstance.currentUser) {
      signOut(firebaseAuthInstance).catch(err => console.error("Error signing out Firebase user for guest mode:", err));
    }
    setCurrentUser(null);
    setIsGuest(true);
    setGuestName(finalGuestName);
    
    let initialGuestAvatar = DEFAULT_GUEST_AVATAR_URL;
    try {
        const storedAvatar = localStorage.getItem(GUEST_AVATAR_URL_STORAGE_KEY);
        if (storedAvatar) {
            initialGuestAvatar = storedAvatar;
        }
    } catch (e) {
        console.warn("Could not read guest avatar from localStorage, using default.", e);
    }
    setGuestAvatarUrl(initialGuestAvatar);

    try {
      localStorage.setItem(IS_GUEST_STORAGE_KEY, 'true');
      localStorage.setItem(GUEST_NAME_STORAGE_KEY, finalGuestName);
      localStorage.setItem(GUEST_AVATAR_URL_STORAGE_KEY, initialGuestAvatar);
    } catch (e) {
      console.warn("Could not save guest state to localStorage", e);
    }
    setLoading(false); 
  }, [firebaseAuthInstance]);

  const signOutGuest = useCallback(() => {
    clearGuestState();
    setCurrentUser(null); 
  }, []);

  const updateGuestName = useCallback((newName: string) => {
    const finalNewName = newName && newName.trim() !== "" ? newName.trim() : "Guest";
    if (isGuest) {
      setGuestName(finalNewName);
      try {
        localStorage.setItem(GUEST_NAME_STORAGE_KEY, finalNewName);
      } catch (e) {
        console.warn("Could not update guest name in localStorage", e);
      }
    }
  }, [isGuest]);

  const updateGuestAvatarUrl = useCallback((newUrl: string) => {
    if (isGuest) {
      setGuestAvatarUrl(newUrl);
      try {
        localStorage.setItem(GUEST_AVATAR_URL_STORAGE_KEY, newUrl);
      } catch (e) {
        console.warn("Could not update guest avatar URL in localStorage", e);
      }
    }
  }, [isGuest]);


  const value = {
    currentUser,
    loading,
    isFirebaseConfigured,
    isGuest,
    guestName,
    guestAvatarUrl,
    login,
    signup,
    logout,
    signInWithGoogle,
    signInWithFacebook,
    updateUserProfile: updateUserProfileFunc,
    deleteCurrentUser: deleteCurrentUserFunc,
    signInAsGuest,
    signOutGuest,
    updateGuestName,
    updateGuestAvatarUrl,
  };
  
  // On the server or before the client-side check is done, show the loading screen.
  // Also show loading screen if firebase is still authenticating (and it's not a guest session).
  if (!isInitialCheckDone || loading) {
    return <LoadingScreen />;
  }
  
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
    

    