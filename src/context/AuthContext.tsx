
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
  deleteUser,
} from "firebase/auth";
import { doc, setDoc, getDoc, updateDoc, serverTimestamp } from "firebase/firestore";
import LoadingScreen from "@/components/LoadingScreen";
import { deleteUserScores, updateUserScoresDisplayName } from "@/services/scoreService";
import { deleteUserDocument } from "@/services/userService";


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

  const updateUserDocument = useCallback(async (user: User, details: { displayName?: string | null, photoURL?: string | null } = {}) => {
    if (!db || !user) return;
    const userDocRef = doc(db, "users", user.uid);

    try {
        const docSnap = await getDoc(userDocRef);
        const isNewUser = !docSnap.exists();

        const nameToSave = details.displayName || user.displayName || user.email?.split('@')[0] || `User-${user.uid.substring(0, 5)}`;
        const photoToSave = details.photoURL !== undefined ? details.photoURL : (user.photoURL || null);

        const userData: any = {
            displayName: nameToSave,
            normalizedDisplayName: nameToSave.toLowerCase(),
            email: user.email,
            photoURL: photoToSave,
            lastLogin: serverTimestamp(),
        };

        if (isNewUser) {
            userData.createdAt = serverTimestamp();
            await setDoc(userDocRef, userData);
        } else {
            await updateDoc(userDocRef, userData);
        }

        // If the user's auth profile is out of sync, update it.
        if (user.displayName !== nameToSave || user.photoURL !== photoToSave) {
            await updateProfile(user, { displayName: nameToSave, photoURL: photoToSave });
        }
    } catch (error) {
        console.error("Error updating user document in Firestore:", error);
    }
  }, []);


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
      const unsubscribe = onAuthStateChanged(firebaseAuthInstance, async (user) => {
        if (user) {
          if (isGuest) {
            clearGuestState();
          }
          await updateUserDocument(user); // Update last login time and ensure doc exists
          setCurrentUser(user);
        } else {
          setCurrentUser(null);
        }
        setLoading(false);
      });
      
      // This is primarily for handling social logins that redirect back to the app.
      getRedirectResult(firebaseAuthInstance)
        .then((result) => {
          if (result) {
            // This will trigger the onAuthStateChanged listener above,
            // which will then call updateUserDocument.
            console.log("Handled redirect result.");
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
  }, [isFirebaseConfigured, isGuest, updateUserDocument]);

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
  
  const signup = async (email: string, pass: string, displayName: string) => {
    if (!firebaseAuthInstance) {
      return Promise.reject(new Error("Firebase not configured. Signup disabled."));
    }
    clearGuestState();
    const userCredential = await createUserWithEmailAndPassword(firebaseAuthInstance, email, pass);
    
    // Update profile in auth first.
    await updateProfile(userCredential.user, { displayName });
    
    // Now create the user document in Firestore with the definitive name.
    await updateUserDocument(userCredential.user, { displayName, photoURL: null });

    await sendEmailVerification(userCredential.user);
    
    // The onAuthStateChanged listener will handle setting the current user.
    return userCredential;
  };

  const login = async (email: string, pass: string) => {
    if (!firebaseAuthInstance) {
      return Promise.reject(new Error("Firebase not configured. Login disabled."));
    }
    clearGuestState();
    const userCredential = await signInWithEmailAndPassword(firebaseAuthInstance, email, pass);
    // onAuthStateChanged will handle the rest.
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
    clearGuestState();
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
    clearGuestState();
    
    const userCredential = await signInWithPopup(firebaseAuthInstance, provider);
    // onAuthStateChanged will handle creating the user document.
    return userCredential;
  };

  const signInWithGoogle = () => handleSocialSignIn(new GoogleAuthProvider());
  const signInWithFacebook = () => handleSocialSignIn(new FacebookAuthProvider());

  const updateUserProfileFunc = async (data: UpdateProfileData) => {
    if (isGuest || !firebaseAuthInstance || !firebaseAuthInstance.currentUser) {
      throw new Error("User not authenticated or Firebase not configured.");
    }
    const { currentUser } = firebaseAuthInstance;

    // We only update the auth profile here. Firestore is handled by updateUserDocument.
    await updateProfile(currentUser, data);
    
    // Now call our reliable document updater.
    await updateUserDocument(currentUser, data);

    await updateUserScoresDisplayName(currentUser.uid, data.displayName || currentUser.displayName || "", data.photoURL || currentUser.photoURL);

    // After updating, reload the user to get the freshest state.
    await currentUser.reload();
    setCurrentUser(firebaseAuthInstance.currentUser);
  };

  const deleteCurrentUserFunc = async () => {
    if (isGuest || !isFirebaseConfigured || !firebaseAuthInstance?.currentUser) {
      throw new Error("User not authenticated or Firebase not configured.");
    }
    const userToDelete = firebaseAuthInstance.currentUser;
    const userId = userToDelete.uid;
    
    try {
      // Step 1: Delete all associated data from Firestore
      await deleteUserScores(userId);
      await deleteUserDocument(userId);
      
      // Step 2: Finally, delete the user from Firebase Authentication.
      await deleteUser(userToDelete);
      console.log(`Successfully and completely deleted user ${userId}.`);
      
      setCurrentUser(null);
    } catch (error: any) {
      console.error("Account deletion error:", error);
      // Re-throw the error so the UI can catch it and display a message.
      throw error;
    }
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
  }, []);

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
