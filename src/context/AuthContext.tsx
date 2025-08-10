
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
  getRedirectResult,
} from "firebase/auth";
import { doc, setDoc, getDoc, deleteDoc, serverTimestamp } from "firebase/firestore";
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
    try {
      if (localStorage.getItem(IS_GUEST_STORAGE_KEY) === 'true') {
        const storedGuestName = localStorage.getItem(GUEST_NAME_STORAGE_KEY);
        const storedGuestAvatarUrl = localStorage.getItem(GUEST_AVATAR_URL_STORAGE_KEY);
        
        setIsGuest(true);
        setGuestName(storedGuestName || "Guest");
        setGuestAvatarUrl(storedGuestAvatarUrl || DEFAULT_GUEST_AVATAR);
        setCurrentUser(null);
        setLoading(false);
        return;
      }
    } catch (e) {
      console.warn("Could not read guest state from localStorage", e);
    }
    
    if (isFirebaseConfigured && firebaseAuthInstance) {
      const unsubscribe = onAuthStateChanged(firebaseAuthInstance, (user) => {
        if (user) {
          if (isGuest) {
            clearGuestState();
          }
          setCurrentUser(user);
        } else {
          setCurrentUser(null);
        }
        setLoading(false);
      });
      
      getRedirectResult(firebaseAuthInstance)
        .then((result) => {
          if (result) {
            handleSocialSignInSuccess(result);
          }
        })
        .catch((error) => {
          console.error("Error getting redirect result:", error);
        });

      return unsubscribe;
    } else {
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
  
    const displayNameForDb = isNewUser 
      ? (user.email || `User-${user.uid.substring(0,5)}`) 
      : (user.displayName || user.email || `User-${user.uid.substring(0,5)}`);
  
    const userData = {
      displayName: displayNameForDb,
      normalizedDisplayName: displayNameForDb?.toLowerCase(),
      email: user.email,
      photoURL: user.photoURL,
      lastLogin: serverTimestamp(),
    };

    if (isNewUser) {
      userData.createdAt = serverTimestamp();
    }
  
    await setDoc(userDocRef, userData, { merge: true });
  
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
    
    await updateProfile(userCredential.user, { displayName });
    
    await sendEmailVerification(userCredential.user);

    await updateUserDocument(userCredential.user, true);
    
    setCurrentUser(userCredential.user);
    return userCredential;
  };

  const login = async (email: string, pass: string) => {
    if (!firebaseAuthInstance) {
      return Promise.reject(new Error("Firebase not configured. Login disabled."));
    }
    await commonAuthActionCleanup();
    const userCredential = await signInWithEmailAndPassword(firebaseAuthInstance, email, pass);
    await updateUserDocument(userCredential.user, false);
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

  const handleSocialSignInSuccess = async (userCredential: UserCredential) => {
    const userDocRef = doc(db, "users", userCredential.user.uid);
    const docSnap = await getDoc(userDocRef);
    const isNewUser = !docSnap.exists();
    
    await updateUserDocument(userCredential.user, isNewUser);

    if (firebaseAuthInstance.currentUser) {
      await firebaseAuthInstance.currentUser.reload();
      setCurrentUser(firebaseAuthInstance.currentUser);
    }
  };

  const handleSocialSignIn = async (provider: GoogleAuthProvider | FacebookAuthProvider) => {
    if (!firebaseAuthInstance) {
      throw new Error("Firebase not configured.");
    }
    await commonAuthActionCleanup();
    
    const userCredential = await signInWithPopup(firebaseAuthInstance, provider);
    await handleSocialSignInSuccess(userCredential);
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
    
    // Create a new object for the updated user to ensure state updates correctly
    const updatedUserForState = { ...currentUser, ...data };
    
    await updateUserDocument(updatedUserForState);

    // After updating the document, set the new user object to state
    setCurrentUser(updatedUserForState);
  };

  const deleteCurrentUserFunc = async () => {
    if (isGuest || !firebaseAuthInstance || !firebaseAuthInstance.currentUser) {
      throw new Error("User not authenticated or Firebase not configured.");
    }
    const userToDelete = firebaseAuthInstance.currentUser;
    const userId = userToDelete.uid;

    await deleteUserScores(userId);
    if (db) {
      await deleteDoc(doc(db, "users", userId));
    }

    await userToDelete.delete();
    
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
  
  if (loading && !isGuest) {
    return <LoadingScreen />;
  }
  
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
