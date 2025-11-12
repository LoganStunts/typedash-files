
import { db } from "@/lib/firebase";
import {
  collection,
  query,
  where,
  getDocs,
  limit,
  deleteDoc,
  doc,
  updateDoc,
} from "firebase/firestore";
import { updateProfile, getAuth } from "firebase/auth";
import type { Subscription } from "@/types";

const USERS_COLLECTION = "users";

/**
 * Sets the final display name for a user and marks their setup as complete.
 * This is intended to be called once after the user submits their chosen display name.
 * @param userId The UID of the user.
 * @param displayName The chosen display name.
 */
export async function setUserSetupComplete(userId: string, displayName: string): Promise<void> {
    if (!db) {
        throw new Error("Database not initialized.");
    }
    const auth = getAuth();
    const user = auth.currentUser;

    if (!user || user.uid !== userId) {
        throw new Error("Authentication error or mismatched user.");
    }

    const userDocRef = doc(db, USERS_COLLECTION, userId);
    
    // Update both Firestore document and Auth profile
    await Promise.all([
        updateDoc(userDocRef, {
            displayName: displayName,
            normalizedDisplayName: displayName.toLowerCase(),
            hasCompletedSetup: true,
        }),
        updateProfile(user, {
            displayName: displayName,
        })
    ]);
}


/**
 * Deletes a user's profile document from the 'users' collection in Firestore.
 * @param userId The UID of the user whose profile document should be deleted.
 */
export async function deleteUserDocument(userId: string): Promise<void> {
  if (!db) {
    console.warn("Firestore (db) is not initialized. Cannot delete user document.");
    return;
  }
  try {
    const userDocRef = doc(db, USERS_COLLECTION, userId);
    await deleteDoc(userDocRef);
    console.log(`Successfully deleted user document for ${userId}`);
  } catch (error) {
    console.error(`Error deleting user document for ${userId}:`, error);
    // Re-throw the error to be handled by the caller
    throw error;
  }
}

/**
 * Checks if a display name is unique among all registered users.
 * @param displayName The display name to check.
 * @param userIdToExclude Optional. A user ID to exclude from the check (used when a user is updating their own name).
 * @returns {Promise<boolean>} True if the name is unique, false otherwise.
 */
export async function isDisplayNameUnique(displayName: string, userIdToExclude?: string): Promise<boolean> {
  if (!db) {
    console.warn("Firestore (db) is not initialized. Cannot check for name uniqueness.");
    // Fail open: If DB isn't configured, we can't check, so we allow the name.
    // The main app logic already gates features based on Firebase config, so this is a safe fallback.
    return true;
  }
  try {
    // Normalize the name for case-insensitive comparison
    const normalizedName = displayName.toLowerCase();

    const q = query(
      collection(db, USERS_COLLECTION),
      where("normalizedDisplayName", "==", normalizedName),
      limit(1)
    );

    const querySnapshot = await getDocs(q);
    
    if (querySnapshot.empty) {
      return true; // No user found with this name. It's unique.
    }
    
    // If a user was found, check if it's the user we're trying to exclude.
    if (userIdToExclude) {
      const foundUserId = querySnapshot.docs[0].id;
      // The name is considered "unique" for this user's purpose if the only person
      // who has it is the user themselves.
      return foundUserId === userIdToExclude;
    }

    // A user was found, and we weren't excluding anyone (e.g., during new sign-up), so the name is not unique.
    return false;

  } catch (error) {
    console.error("Error checking for display name uniqueness (allowing registration as a fallback): ", error);
    // In case of an error (like the collection not existing), it's better to allow the registration attempt to proceed.
    // The sign-up process would fail for other reasons if Firestore is truly down.
    // This specifically fixes the "false positive" when the 'users' collection hasn't been created yet.
    return true;
  }
}

/**
 * Updates a user's subscription status in Firestore.
 * @param userId The UID of the user.
 * @param subscription The new subscription object.
 */
export async function updateUserSubscription(userId: string, subscription: Subscription): Promise<void> {
    if (!db) {
        throw new Error("Database not initialized.");
    }
    const userDocRef = doc(db, USERS_COLLECTION, userId);
    await updateDoc(userDocRef, {
        subscription: {
            status: subscription.status,
            expiryDate: subscription.expiryDate,
        }
    });
}
