
'use server';

import { db } from "@/lib/firebase";
import { User } from "firebase/auth";
import {
  collection,
  query,
  where,
  getDocs,
  limit,
  doc,
  writeBatch,
  getDoc,
} from "firebase/firestore";
import type { Friend } from "@/types";

const USERS_COLLECTION = "users";
const FRIENDS_SUBCOLLECTION = "friends";

interface AddFriendResult {
    success: boolean;
    error?: string;
    status?: "self" | "already_friends" | "error";
    friendProfile?: {
        id: string;
        displayName: string;
        photoURL: string | null;
    }
}

/**
 * Finds a user by their unique profile token.
 * @param token The profile token to search for.
 * @returns The user document data if found, otherwise null.
 */
async function findUserByToken(token: string) {
    if (!db) throw new Error("Database not initialized.");
    
    const usersRef = collection(db, USERS_COLLECTION);
    const q = query(usersRef, where("profileToken", "==", token), limit(1));
    const querySnapshot = await getDocs(q);

    if (querySnapshot.empty) {
        return null;
    }
    const userDoc = querySnapshot.docs[0];
    return { id: userDoc.id, ...userDoc.data() };
}


/**
 * Adds a friend connection between two users using a profile token.
 * @param token The profile token of the user to be added.
 * @param currentUser The currently authenticated user who is adding the friend.
 * @returns An object indicating the result of the operation.
 */
export async function addFriendByToken(token: string, currentUser: User): Promise<AddFriendResult> {
    if (!db) {
        return { success: false, error: "Database not configured.", status: "error" };
    }

    try {
        const friendUserDoc = await findUserByToken(token);

        if (!friendUserDoc) {
            return { success: false, error: "Friend not found. The link may be expired or incorrect.", status: "error" };
        }

        const friendId = friendUserDoc.id;

        // Prevent adding oneself
        if (friendId === currentUser.uid) {
            return { success: false, error: "You cannot add yourself as a friend.", status: "self" };
        }

        // Check if they are already friends
        const friendshipDocRef = doc(db, USERS_COLLECTION, currentUser.uid, FRIENDS_SUBCOLLECTION, friendId);
        const friendshipDoc = await getDoc(friendshipDocRef);
        if (friendshipDoc.exists()) {
             return { success: false, error: "You are already friends with this user.", status: "already_friends" };
        }
        
        // Perform a batch write to add the friendship bilaterally
        const batch = writeBatch(db);

        // Add friend to current user's friend list
        const currentUserFriendRef = doc(db, USERS_COLLECTION, currentUser.uid, FRIENDS_SUBCOLLECTION, friendId);
        batch.set(currentUserFriendRef, {
            displayName: friendUserDoc.displayName,
            photoURL: friendUserDoc.photoURL || null,
            friendId: friendId,
        });

        // Add current user to friend's friend list
        const friendUserFriendRef = doc(db, USERS_COLLECTION, friendId, FRIENDS_SUBCOLLECTION, currentUser.uid);
        batch.set(friendUserFriendRef, {
            displayName: currentUser.displayName,
            photoURL: currentUser.photoURL || null,
            friendId: currentUser.uid,
        });

        await batch.commit();
        
        return { 
            success: true,
            friendProfile: {
                id: friendId,
                displayName: friendUserDoc.displayName,
                photoURL: friendUserDoc.photoURL || null
            }
        };

    } catch (error) {
        console.error("Error adding friend by token:", error);
        return { success: false, error: "An internal error occurred while adding the friend.", status: "error" };
    }
}

/**
 * Fetches the list of friends for a given user.
 * @param userId The UID of the user whose friends to fetch.
 * @returns A promise that resolves to an array of Friend objects.
 */
export async function getFriends(userId: string): Promise<Friend[]> {
  if (!db) {
    console.warn("Firestore (db) is not initialized. Cannot fetch friends.");
    return [];
  }
  try {
    const friendsRef = collection(db, USERS_COLLECTION, userId, FRIENDS_SUBCOLLECTION);
    const querySnapshot = await getDocs(friendsRef);
    const friends: Friend[] = [];
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      friends.push({
        friendId: data.friendId,
        displayName: data.displayName,
        photoURL: data.photoURL,
      });
    });
    return friends;
  } catch (error) {
    console.error("Error fetching friends:", error);
    return [];
  }
}
