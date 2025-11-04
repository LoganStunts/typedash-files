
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
  fetchSignInMethodsForEmail,
  linkWithCredential,
  OAuthProvider,
  signInWithCredential,
} from "firebase/auth";
import { doc, setDoc, getDoc, updateDoc, serverTimestamp, onSnapshot, Unsubscribe, DocumentData, Timestamp } from "firebase/firestore";
import LoadingScreen from "@/components/LoadingScreen";
import { deleteUserScores } from "@/services/scoreService";
import { deleteUserDocument, setUserSetupComplete, updateUserSubscription } from "@/services/userService";
import type { Subscription } from "@/types";


// Default avatar for guests if none is set.
const DEFAULT_GUEST_AVATAR = '😀';

interface UpdateProfileData {
  displayName?: string | null;
  photoURL?: string | null;
}

// This interface combines Firebase Auth user data with our custom Firestore data
export interface AppUser extends User {
  hasCompletedSetup?: boolean;
  subscription?: Subscription;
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
  signup: (email: string, pass: string) => Promise<UserCredential>;
  logout: () => Promise<void>;
  signInWithGoogle: () => Promise<UserCredential | null>;
  signInWithFacebook: () => Promise<UserCredential | null>;
  sendPasswordReset: (email: string) => Promise<void>;
  updateUserProfile: (data: UpdateProfileData) => Promise<void>;
  deleteCurrentUser: () => Promise<void>;
  completeInitialSetup: (displayName: string) => Promise<void>;
  activateSubscription: () => Promise<void>;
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
  const [guestAvatarUrl, setGuestAvatarUrl] = useState<string | null>(null); // Initial state is null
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
            userData.hasCompletedSetup = false; // New users must complete setup
            userData.subscription = { status: 'inactive', expiryDate: null }; // Default subscription state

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
    // This effect now correctly handles client-side logic after mount.
    setLoading(true);
    let firestoreUnsubscribe: Unsubscribe | null = null;
    
    // First, check for guest status from sessionStorage on the client.
    try {
      if (sessionStorage.getItem(IS_GUEST_STORAGE_KEY) === 'true') {
        const storedGuestName = sessionStorage.getItem(GUEST_NAME_STORAGE_KEY);
        const storedGuestAvatarUrl = sessionStorage.getItem(GUEST_AVATAR_URL_STORAGE_KEY);
        
        setIsGuest(true);
        setGuestName(storedGuestName || "Guest");
        setGuestAvatarUrl(storedGuestAvatarUrl || DEFAULT_GUEST_AVATAR);
        setCurrentUser(null);
        setLoading(false);
        return; // Stop further execution if user is a guest
      }
    } catch (e) {
      console.warn("Could not read guest state from sessionStorage", e);
    }
    
    // If not a guest, proceed with Firebase auth state checking.
    if (!isFirebaseConfigured) {
      setCurrentUser(null);
      setLoading(false);
      return;
    }

    const authUnsubscribe = onAuthStateChanged(firebaseAuthInstance, async (user) => {
      if (firestoreUnsubscribe) {
          firestoreUnsubscribe();
          firestoreUnsubscribe = null;
      }

      if (user) {
        // If it's a new user from a social provider, the doc might not exist yet.
        // The updateUserDocument call will handle creating it.
        const userDocRef = doc(db, "users", user.uid);
        const docSnap = await getDoc(userDocRef);
        if (!docSnap.exists()) {
          await updateUserDocument(user);
        }

        firestoreUnsubscribe = onSnapshot(userDocRef, (docSnap) => {
          if (docSnap.exists()) {
              const data = docSnap.data();
              const hasCompletedSetup = data.hasCompletedSetup === true;
              
              setNeedsInitialSetup(!hasCompletedSetup);

              let sub: Subscription = { status: 'inactive', expiryDate: null };
              if (data.subscription) {
                  sub.status = data.subscription.status;
                  // Convert Firestore Timestamp to JS Date
                  if (data.subscription.expiryDate && data.subscription.expiryDate instanceof Timestamp) {
                      sub.expiryDate = data.subscription.expiryDate.toDate();
                  } else {
                      sub.expiryDate = null;
                  }
              }

              const appUser: AppUser = {
                  ...user,
                  displayName: data.displayName || user.displayName,
                  photoURL: data.photoURL || user.photoURL,
                  hasCompletedSetup: hasCompletedSetup,
                  subscription: sub,
              };
              setCurrentUser(appUser);
          } else {
              setCurrentUser(user);
              setNeedsInitialSetup(true); // Assume setup is needed if doc is missing
          }
          setLoading(false);
        }, (error) => {
          console.error("Error listening to user document:", error);
          setCurrentUser(user);
          setLoading(false);
        });
      } else {
        setCurrentUser(null);
        setNeedsInitialSetup(false);
        setLoading(false);
      }
    });

    getRedirectResult(firebaseAuthInstance).catch((error) => {
      console.error("Error getting redirect result:", error);
    });

    return () => {
      authUnsubscribe();
      if (firestoreUnsubscribe) {
          firestoreUnsubscribe();
      }
    };
  }, [isFirebaseConfigured, updateUserDocument]);

  const clearGuestState = () => {
    setIsGuest(false);
    setGuestName(null);
    setGuestAvatarUrl(null); 
    try {
      sessionStorage.removeItem(IS_GUEST_STORAGE_KEY);
      sessionStorage.removeItem(GUEST_NAME_STORAGE_KEY);
      sessionStorage.removeItem(GUEST_AVATAR_URL_STORAGE_KEY);
    } catch (e) {
      console.warn("Could not clear guest state from sessionStorage", e);
    }
  };
  
  const signup = async (email: string, pass: string) => {
    if (!firebaseAuthInstance) {
      return Promise.reject(new Error("Firebase not configured. Signup disabled."));
    }
    clearGuestState();
    const userCredential = await createUserWithEmailAndPassword(firebaseAuthInstance, email, pass);
    
    await updateUserDocument(userCredential.user);

    try {
      await sendEmailVerification(userCredential.user);
      console.log("Verification email sent.");
    } catch (e) {
      console.warn("Could not send verification email.", e);
      throw e; // Rethrow to inform the user
    }
    
    await signOut(firebaseAuthInstance);

    return userCredential;
  };

  const login = async (email: string, pass: string) => {
    if (!firebaseAuthInstance) {
      throw new Error("Firebase not configured. Login disabled.");
    }
    clearGuestState();
    const userCredential = await signInWithEmailAndPassword(firebaseAuthInstance, email, pass);
    
    const isPasswordProvider = userCredential.user.providerData.some(
        (provider) => provider.providerId === 'password'
    );

    if (isPasswordProvider && !userCredential.user.emailVerified) {
        await signOut(firebaseAuthInstance);
        const error = new Error("Email not verified.");
        error.name = "auth/email-not-verified";
        throw error;
    }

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
    return signOut(firebaseAuthInstance).then(() => {
        clearGuestState();
        setCurrentUser(null);
    });
  };
  
  const sendPasswordReset = async (email: string) => {
    if (!firebaseAuthInstance) {
      throw new Error("Firebase not configured.");
    }
    await sendPasswordResetEmail(firebaseAuthInstance, email);
  };

  const handleSocialSignIn = async (provider: GoogleAuthProvider | FacebookAuthProvider): Promise<UserCredential | null> => {
    if (!firebaseAuthInstance) {
        throw new Error("Firebase not configured.");
    }
    clearGuestState();
    try {
        const result = await signInWithPopup(firebaseAuthInstance, provider);
        await updateUserDocument(result.user);
        return result;
    } catch (error: any) {
        if (error.code === 'auth/account-exists-with-different-credential') {
            const email = error.customData.email;
            if (!email) throw new Error("Email not available from provider.");

            const methods = await fetchSignInMethodsForEmail(firebaseAuthInstance, email);

            // For simplicity, we'll prompt for password if 'password' is a method.
            // A more complex solution could show all available methods.
            if (methods.includes('password')) {
                const password = prompt(`An account already exists for ${email}. Please enter your password to link your accounts.`);
                if (password) {
                    try {
                        const userCredential = await signInWithEmailAndPassword(firebaseAuthInstance, email, password);
                        // Link the new credential
                        const newCredential = error.customData.credential;
                        if(newCredential) {
                            await linkWithCredential(userCredential.user, newCredential);
                        }
                        return userCredential;
                    } catch (signInError) {
                        console.error("Sign-in for linking failed:", signInError);
                        throw new Error("Incorrect password. Could not link accounts.");
                    }
                } else {
                    throw new Error("Password not provided. Accounts not linked.");
                }
            } else {
                // If the existing method is another social provider, link directly if possible
                // This requires the user to already be logged in, which they aren't.
                // A more robust solution might redirect them to sign in with the other provider first.
                throw new Error(`An account already exists with this email. Please sign in using ${methods.join(", ")} to link your accounts.`);
            }
        }
        // Re-throw other errors
        throw error;
    }
};

  const signInWithGoogle = () => handleSocialSignIn(new GoogleAuthProvider());
  const signInWithFacebook = () => handleSocialSignIn(new FacebookAuthProvider());

  const updateUserProfileFunc = async (data: UpdateProfileData) => {
    if (isGuest || !firebaseAuthInstance || !firebaseAuthInstance.currentUser) {
      throw new Error("User not authenticated or Firebase not configured.");
    }
    const { currentUser: authUser } = firebaseAuthInstance;
    await updateUserDocument(authUser, { photoURL: data.photoURL });
  };

  const completeInitialSetup = async (displayName: string) => {
      if (!currentUser || !db) {
          throw new Error("User not authenticated or DB not available.");
      }
      await setUserSetupComplete(currentUser.uid, displayName);
  };

  const activateSubscription = async () => {
    if (!currentUser || !db) {
      throw new Error("User must be logged in to subscribe.");
    }
    const expiryDate = new Date();
    expiryDate.setFullYear(expiryDate.getFullYear() + 1);
    await updateUserSubscription(currentUser.uid, {
      status: 'active',
      expiryDate,
    });
  };

  const deleteCurrentUserFunc = async () => {
    if (isGuest || !isFirebaseConfigured || !firebaseAuthInstance?.currentUser) {
      throw new Error("User not authenticated or Firebase not configured.");
    }
    const userToDelete = firebaseAuthInstance.currentUser;
    const userId = userToDelete.uid;
    
    try {
      await deleteUserScores(userId);
      await deleteUserDocument(userId);
      await deleteUser(userToDelete);
      console.log(`Successfully and completely deleted user ${userId}.`);
      
      setCurrentUser(null);
    } catch (error: any) {
      console.error("Account deletion error:", error);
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
        const storedAvatar = sessionStorage.getItem(GUEST_AVATAR_URL_STORAGE_KEY);
        if (storedAvatar) {
            initialGuestAvatar = storedAvatar;
        } else {
            sessionStorage.setItem(GUEST_AVATAR_URL_STORAGE_KEY, initialGuestAvatar);
        }
    } catch (e) {
        console.warn("Could not read/write guest avatar from sessionStorage, using default.", e);
    }
    setGuestAvatarUrl(initialGuestAvatar);

    try {
      sessionStorage.setItem(IS_GUEST_STORAGE_KEY, 'true');
      sessionStorage.setItem(GUEST_NAME_STORAGE_KEY, finalGuestName);
      sessionStorage.setItem(GUEST_AVATAR_URL_STORAGE_KEY, initialGuestAvatar);
    } catch (e) {
      console.warn("Could not save guest state to sessionStorage", e);
    }
    setLoading(false); 
  }, []);

  const signOutGuest = useCallback(() => {
    clearGuestState();
    setCurrentUser(null);
    window.location.reload();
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
    activateSubscription,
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
