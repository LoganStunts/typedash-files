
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
import { doc, setDoc, getDoc, updateDoc, serverTimestamp, onSnapshot, Unsubscribe, DocumentData } from "firebase/firestore";
import LoadingScreen from "@/components/LoadingScreen";
import { deleteUserScores } from "@/services/scoreService";
import { deleteUserDocument, setUserSetupComplete } from "@/services/userService";


// Default avatar for guests if none is set.
const DEFAULT_GUEST_AVATAR = '😀';

interface UpdateProfileData {
  displayName?: string | null;
  photoURL?: string | null;
}

// This interface combines Firebase Auth user data with our custom Firestore data
export interface AppUser extends User {
  profileToken?: string;
  hasCompletedSetup?: boolean;
}

interface AuthContextType {
  currentUser: AppUser | null;
  loading: boolean;
  isFirebaseConfigured: boolean;
  isGuest: boolean;
  guestName: string | null;
  guestAvatarUrl: string | null;
  needsInitialSetup: boolean;
  login: (email: string, pass: string) => Promise<UserCredential>;
  signup: (email: string, pass: string, displayName: string) => Promise<UserCredential>;
  logout: () => Promise<void>;
  signInWithGoogle: () => Promise<UserCredential>;
  signInWithFacebook: () => Promise<UserCredential>;
  sendPasswordReset: (email: string) => Promise<void>;
  updateUserProfile: (data: UpdateProfileData) => Promise<void>;
  deleteCurrentUser: () => Promise<void>;
  completeInitialSetup: (displayName: string) => Promise<void>;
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
  const [currentUser, setCurrentUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [isGuest, setIsGuest] = useState<boolean>(false);
  const [guestName, setGuestName] = useState<string | null>(null);
  const [guestAvatarUrl, setGuestAvatarUrl] = useState<string | null>(DEFAULT_GUEST_AVATAR);
  const [needsInitialSetup, setNeedsInitialSetup] = useState(false);
  const isFirebaseConfigured = !!firebaseAuthInstance;

  const updateUserDocument = useCallback(async (user: User, details: { displayName?: string | null, photoURL?: string | null } = {}) => {
    if (!db || !user) return;
    const userDocRef = doc(db, "users", user.uid);

    try {
        const docSnap = await getDoc(userDocRef);
        const isNewUser = !docSnap.exists();

        // On first creation, use the provided details or fallback.
        // On subsequent updates, use only what's explicitly passed in `details`.
        const userData: DocumentData = {
            lastLogin: serverTimestamp(),
        };

        if (isNewUser) {
            // For email/pass, displayName is provided. For social, it comes from user object.
            const nameToSave = details.displayName || user.displayName || user.email?.split('@')[0] || `User-${user.uid.substring(0, 5)}`;
            const photoToSave = details.photoURL !== undefined ? details.photoURL : (user.photoURL || null);
            
            userData.displayName = nameToSave;
            userData.normalizedDisplayName = nameToSave.toLowerCase();
            userData.email = user.email;
            userData.photoURL = photoToSave;
            userData.createdAt = serverTimestamp();
            userData.profileToken = `${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 9)}`;
            userData.hasCompletedSetup = false; // New users must complete setup

            await setDoc(userDocRef, userData);
            
            // For email/pass sign up, the display name is already set and correct.
            // For social sign up, we don't update the profile here to avoid showing the real name.
            if (details.displayName) {
                await updateProfile(user, { displayName: nameToSave });
            }
        } else {
            // Only update fields that are explicitly passed in `details` for existing users
            if(details.photoURL !== undefined) userData.photoURL = details.photoURL;
            // Note: displayName is now permanent and not updated here.
            await updateDoc(userDocRef, userData);

            if(details.photoURL !== undefined && user.photoURL !== details.photoURL) {
                await updateProfile(user, { photoURL: details.photoURL });
            }
        }
    } catch (error) {
        console.error("Error updating user document in Firestore:", error);
    }
  }, []);


  useEffect(() => {
    try {
      if (sessionStorage.getItem(IS_GUEST_STORAGE_KEY) === 'true') {
        const storedGuestName = sessionStorage.getItem(GUEST_NAME_STORAGE_KEY);
        const storedGuestAvatarUrl = sessionStorage.getItem(GUEST_AVATAR_URL_STORAGE_KEY);
        
        setIsGuest(true);
        setGuestName(storedGuestName || "Guest");
        setGuestAvatarUrl(storedGuestAvatarUrl || DEFAULT_GUEST_AVATAR);
        setCurrentUser(null);
        setLoading(false);
        return;
      }
    } catch (e) {
      console.warn("Could not read guest state from sessionStorage", e);
    }
    
    let firestoreUnsubscribe: Unsubscribe | null = null;
    
    if (isFirebaseConfigured && firebaseAuthInstance) {
      const authUnsubscribe = onAuthStateChanged(firebaseAuthInstance, async (user) => {
        // Clean up previous Firestore listener if it exists
        if (firestoreUnsubscribe) {
            firestoreUnsubscribe();
            firestoreUnsubscribe = null;
        }

        if (user) {
          if (isGuest) {
            clearGuestState();
          }
          await updateUserDocument(user); // Ensure doc exists on login

          // Set up a real-time listener for the user's document
          const userDocRef = doc(db, "users", user.uid);
          firestoreUnsubscribe = onSnapshot(userDocRef, (docSnap) => {
            if (docSnap.exists()) {
                const data = docSnap.data();
                const hasCompletedSetup = data.hasCompletedSetup === true;
                setNeedsInitialSetup(!hasCompletedSetup);

                const appUser: AppUser = {
                    ...user,
                    displayName: data.displayName || user.displayName,
                    photoURL: data.photoURL || user.photoURL,
                    profileToken: data.profileToken || undefined,
                    hasCompletedSetup: hasCompletedSetup,
                };
                setCurrentUser(appUser);
            } else {
                 // This can happen briefly if the document hasn't been created yet.
                setCurrentUser(user);
                setNeedsInitialSetup(true); // If doc doesn't exist, they need setup.
            }
          }, (error) => {
            console.error("Error listening to user document:", error);
            // Fallback to auth object, but try to use what we might already have in state
            const fallbackUser: AppUser = {
              ...user,
              displayName: currentUser?.displayName || user.displayName,
              photoURL: currentUser?.photoURL || user.photoURL,
              profileToken: currentUser?.profileToken,
              hasCompletedSetup: currentUser?.hasCompletedSetup,
            };
            setCurrentUser(fallbackUser);
          });

        } else {
          setCurrentUser(null);
          setNeedsInitialSetup(false);
        }
        setLoading(false);
      });
      
      // This is primarily for handling social logins that redirect back to the app.
      getRedirectResult(firebaseAuthInstance)
        .then((result) => {
          if (result) {
            console.log("Handled redirect result.");
          }
        })
        .catch((error) => {
          console.error("Error getting redirect result:", error);
        });

      return () => {
        authUnsubscribe();
        if (firestoreUnsubscribe) {
            firestoreUnsubscribe();
        }
      };
    } else {
      setCurrentUser(null);
      setLoading(false);
    }
  }, [isFirebaseConfigured, isGuest, updateUserDocument, currentUser]);

  const clearGuestState = () => {
    setIsGuest(false);
    setGuestName(null);
    setGuestAvatarUrl(DEFAULT_GUEST_AVATAR); 
    try {
      sessionStorage.removeItem(IS_GUEST_STORAGE_KEY);
      sessionStorage.removeItem(GUEST_NAME_STORAGE_KEY);
      sessionStorage.removeItem(GUEST_AVATAR_URL_STORAGE_KEY);
    } catch (e) {
      console.warn("Could not clear guest state from sessionStorage", e);
    }
  };
  
  const signup = async (email: string, pass: string, displayName: string) => {
    if (!firebaseAuthInstance) {
      return Promise.reject(new Error("Firebase not configured. Signup disabled."));
    }
    clearGuestState();
    const userCredential = await createUserWithEmailAndPassword(firebaseAuthInstance, email, pass);
    
    // Create the user document with the definitive name.
    await updateUserDocument(userCredential.user, { displayName, photoURL: null });

    // Mark setup as complete since they provided a name during signup.
    await setUserSetupComplete(userCredential.user.uid, displayName);

    try {
      await sendEmailVerification(userCredential.user);
    } catch (e) {
      console.warn("Could not send verification email.", e);
    }
    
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
    // onAuthStateChanged will handle creating the user document and triggering the setup flow.
    return userCredential;
  };

  const signInWithGoogle = () => handleSocialSignIn(new GoogleAuthProvider());
  const signInWithFacebook = () => handleSocialSignIn(new FacebookAuthProvider());

  const updateUserProfileFunc = async (data: UpdateProfileData) => {
    if (isGuest || !firebaseAuthInstance || !firebaseAuthInstance.currentUser) {
      throw new Error("User not authenticated or Firebase not configured.");
    }
    const { currentUser: authUser } = firebaseAuthInstance;
    
    // Call our reliable document updater. The onSnapshot listener will handle UI updates.
    // We only pass photoURL as displayName is no longer editable.
    await updateUserDocument(authUser, { photoURL: data.photoURL });
  };

  const completeInitialSetup = async (displayName: string) => {
      if (!currentUser || !db) {
          throw new Error("User not authenticated or DB not available.");
      }
      await setUserSetupComplete(currentUser.uid, displayName);
      // The onSnapshot listener in useEffect will see the change and update the state.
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
        // This is the key change: read the avatar from storage when starting a guest session
        const storedAvatar = sessionStorage.getItem(GUEST_AVATAR_URL_STORAGE_KEY);
        if (storedAvatar) {
            initialGuestAvatar = storedAvatar;
        } else {
            // If nothing is stored, set the default avatar in storage for the next load
            sessionStorage.setItem(GUEST_AVATAR_URL_STORAGE_KEY, initialGuestAvatar);
        }
    } catch (e) {
        console.warn("Could not read/write guest avatar from sessionStorage, using default.", e);
    }
    setGuestAvatarUrl(initialGuestAvatar);

    try {
      sessionStorage.setItem(IS_GUEST_STORAGE_KEY, 'true');
      sessionStorage.setItem(GUEST_NAME_STORAGE_KEY, finalGuestName);
      // The avatar is now correctly set above, so this just confirms it in storage if it was missing.
      sessionStorage.setItem(GUEST_AVATAR_URL_STORAGE_KEY, initialGuestAvatar);
    } catch (e) {
      console.warn("Could not save guest state to sessionStorage", e);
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
        sessionStorage.setItem(GUEST_NAME_STORAGE_KEY, finalNewName);
      } catch (e) {
        console.warn("Could not update guest name in sessionStorage", e);
      }
    }
  }, [isGuest]);

  const updateGuestAvatarUrl = useCallback((newUrl: string) => {
    if (isGuest) {
      setGuestAvatarUrl(newUrl);
      try {
        sessionStorage.setItem(GUEST_AVATAR_URL_STORAGE_KEY, newUrl);
      } catch (e) {
        console.warn("Could not update guest avatar in sessionStorage", e);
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
    needsInitialSetup,
    login,
    signup,
    logout,
    signInWithGoogle,
    signInWithFacebook,
    sendPasswordReset,
    updateUserProfile: updateUserProfileFunc,
    deleteCurrentUser: deleteCurrentUserFunc,
    completeInitialSetup,
    signInAsGuest,
    signOutGuest,
    updateGuestName,
    updateGuestAvatarUrl,
  };
  
  if (loading && !isGuest && !needsInitialSetup) {
    return <LoadingScreen />;
  }
  
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
