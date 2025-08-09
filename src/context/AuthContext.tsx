
"use client";

import type { User, UserCredential } from "firebase/auth";
import { createContext, useContext, useEffect, useState, ReactNode, useCallback } from "react";
import { auth as firebaseAuthInstance, db } from "@/lib/firebase"; 
import {
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  GoogleAuthProvider,
  FacebookAuthProvider,
  signInWithPopup,
  updateProfile,
  sendEmailVerification,
  sendPasswordResetEmail,
} from "firebase/auth";
import { doc, setDoc, getDoc, deleteDoc } from "firebase/firestore";
import LoadingScreen from "@/components/LoadingScreen";
import { deleteUserScores } from "@/services/scoreService";


// Default avatar for guests if none is set.
const DEFAULT_GUEST_AVATAR = '😀';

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
  signup: (email: string, pass: string, displayName: string) => Promise<UserCredential>;
  logout: () => Promise<void>;
  signInWithGoogle: () => Promise<UserCredential>;
  signInWithFacebook: () => Promise<UserCredential>;
  sendPasswordReset: (email: string) => Promise<void>;
  updateUserProfile: (data: UpdateProfileData) => Promise<void>;
  deleteCurrentUser: () => Promise<void>;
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
  const [guestAvatarUrl, setGuestAvatarUrl] = useState<string | null>(DEFAULT_GUEST_AVATAR);
  const isFirebaseConfigured = !!firebaseAuthInstance;

  useEffect(() => {
    // This effect runs on the client to determine auth state from localStorage (for guests) or Firebase.
    // Check for a guest session first. This is synchronous.
    try {
      if (localStorage.getItem(IS_GUEST_STORAGE_KEY) === 'true') {
        const storedGuestName = localStorage.getItem(GUEST_NAME_STORAGE_KEY);
        const storedGuestAvatarUrl = localStorage.getItem(GUEST_AVATAR_URL_STORAGE_KEY);
        
        setIsGuest(true);
        setGuestName(storedGuestName || "Guest");
        setGuestAvatarUrl(storedGuestAvatarUrl || DEFAULT_GUEST_AVATAR);
        setCurrentUser(null);
        setLoading(false); // We're ready, no need to check Firebase.
        return; // Exit effect for guest user.
      }
    } catch (e) {
      console.warn("Could not read guest state from localStorage", e);
    }
    
    // If not a guest, proceed with Firebase auth check.
    if (isFirebaseConfigured && firebaseAuthInstance) {
      const unsubscribe = onAuthStateChanged(firebaseAuthInstance, (user) => {
        // When auth state changes, if there's a user, they can't be a guest.
        if (user) {
          if (isGuest) { // If we thought they were a guest, clear that state.
            clearGuestState();
          }
          setCurrentUser(user);
        } else {
          // If no user, it doesn't mean they are a guest. That's handled separately.
          setCurrentUser(null);
        }
        setLoading(false); // Auth state determined, we're ready.
      });
      return unsubscribe; // Cleanup listener on unmount
    } else {
      // Firebase is not configured. We're ready.
      setCurrentUser(null);
      setLoading(false);
    }
  }, [isFirebaseConfigured, isGuest]);

  const clearGuestState = () => {
    setIsGuest(false);
    setGuestName(null);
    setGuestAvatarUrl(DEFAULT_GUEST_AVATAR); 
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

  const updateUserDocument = async (user: User, isNewUser: boolean = false) => {
    if (!db) return;
    const userDocRef = doc(db, "users", user.uid);
  
    // For new users, especially social sign-ups, we don't want to default to their social media name.
    // Instead, we use their email (which is unique) as a placeholder, prompting them to change it.
    // For existing users, we use their current displayName.
    const displayNameForDb = isNewUser ? (user.email || `User-${user.uid.substring(0,5)}`) : user.displayName;
  
    const userData = {
      displayName: displayNameForDb,
      normalizedDisplayName: displayNameForDb?.toLowerCase(),
      email: user.email,
      photoURL: user.photoURL,
      lastLogin: new Date(),
    };
  
    await setDoc(userDocRef, userData, { merge: true });
  
    // If it was a new user, also update their auth profile to match this placeholder name.
    // This keeps the auth profile and Firestore document in sync from the start.
    if (isNewUser && user.displayName !== displayNameForDb) {
      await updateProfile(user, { displayName: displayNameForDb });
    }
  };

  const signup = async (email: string, pass: string, displayName: string) => {
    if (!firebaseAuthInstance) {
      return Promise.reject(new Error("Firebase not configured. Signup disabled."));
    }
    await commonAuthActionCleanup();
    const userCredential = await createUserWithEmailAndPassword(firebaseAuthInstance, email, pass);
    
    // Explicitly set the chosen display name in the auth profile
    await updateProfile(userCredential.user, { displayName });
    
    // Send verification email
    await sendEmailVerification(userCredential.user);

    const updatedUser = { ...userCredential.user, displayName };
    await updateUserDocument(updatedUser, true); // Pass true for isNewUser
    
    setCurrentUser(updatedUser);
    return userCredential;
  };

  const login = async (email: string, pass: string) => {
    if (!firebaseAuthInstance) {
      return Promise.reject(new Error("Firebase not configured. Login disabled."));
    }
    await commonAuthActionCleanup();
    const userCredential = await signInWithEmailAndPassword(firebaseAuthInstance, email, pass);
    await updateUserDocument(userCredential.user, false); // Pass false for existing user
    return userCredential;
  };

  const logout = async () => {
    if (isGuest) {
      signOutGuest();
      return Promise.resolve();
    }
    if (!firebaseAuthInstance) {
      return Promise.reject(new Error("Firebase not configured."));
    }
    await commonAuthActionCleanup();
    return signOut(firebaseAuthInstance);
  };
  
  const sendPasswordReset = async (email: string) => {
    if (!firebaseAuthInstance) {
      throw new Error("Firebase not configured.");
    }
    await sendPasswordResetEmail(firebaseAuthInstance, email);
  };

  const handleSocialSignIn = async (provider: GoogleAuthProvider | FacebookAuthProvider) => {
    if (!firebaseAuthInstance) {
      throw new Error("Firebase not configured.");
    }
    await commonAuthActionCleanup();
    const userCredential = await signInWithPopup(firebaseAuthInstance, provider);

    // Check if the user is new to our Firestore db
    const userDocRef = doc(db, "users", userCredential.user.uid);
    const docSnap = await getDoc(userDocRef);
    const isNewUser = !docSnap.exists();
    
    await updateUserDocument(userCredential.user, isNewUser);
    
    // We need to refetch the user to get the potentially updated displayName
    if (isNewUser) {
        await firebaseAuthInstance.currentUser?.reload();
        if (firebaseAuthInstance.currentUser) {
            setCurrentUser(firebaseAuthInstance.currentUser);
        }
    }
    
    return userCredential;
  };

  const signInWithGoogle = () => handleSocialSignIn(new GoogleAuthProvider());
  const signInWithFacebook = () => handleSocialSignIn(new FacebookAuthProvider());

  const updateUserProfileFunc = async (data: UpdateProfileData) => {
    if (isGuest || !firebaseAuthInstance || !firebaseAuthInstance.currentUser) {
      throw new Error("User not authenticated or Firebase not configured.");
    }
    const { currentUser } = firebaseAuthInstance;

    await updateProfile(currentUser, data);

    const updatedUser = { ...currentUser, ...data };
    await updateUserDocument(updatedUser);

    setCurrentUser(updatedUser);
  };

  const deleteCurrentUserFunc = async () => {
    if (isGuest || !firebaseAuthInstance || !firebaseAuthInstance.currentUser) {
      throw new Error("User not authenticated or Firebase not configured.");
    }
    const userToDelete = firebaseAuthInstance.currentUser;
    const userId = userToDelete.uid;

    // Step 1: Delete associated Firestore data (scores, user document)
    await deleteUserScores(userId);
    if (db) {
      await deleteDoc(doc(db, "users", userId));
    }

    // Step 2: Delete the user from Firebase Authentication
    await userToDelete.delete();
    
    // Step 3: Clear local state
    setCurrentUser(null);
  };

  const signInAsGuest = useCallback((name?: string) => {
    const finalGuestName = name && name.trim() !== "" ? name.trim() : "Guest";
    if (firebaseAuthInstance && firebaseAuthInstance.currentUser) {
      signOut(firebaseAuthInstance).catch(err => console.error("Error signing out Firebase user for guest mode:", err));
    }
    setCurrentUser(null);
    setIsGuest(true);
    setGuestName(finalGuestName);
    
    let initialGuestAvatar = DEFAULT_GUEST_AVATAR;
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
    sendPasswordReset,
    updateUserProfile: updateUserProfileFunc,
    deleteCurrentUser: deleteCurrentUserFunc,
    signInAsGuest,
    signOutGuest,
    updateGuestName,
    updateGuestAvatarUrl,
  };
  
  if (loading && !isGuest) { // Don't show loading screen for guest users who are determined synchronously
    return <LoadingScreen />;
  }
  
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
