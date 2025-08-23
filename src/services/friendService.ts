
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
  serverTimestamp,
  orderBy
} from "firebase/firestore";
import type { Friend, FriendRequest } from "@/types";

const USERS_COLLECTION = "users";
const FRIENDS_SUBCOLLECTION = "friends";
const BLOCKED_SUBCOLLECTION = "blocked";

interface AddFriendResult {
    success: boolean;
    error?: string;
    status: "self" | "already_friends" | "request_sent" | "error" | "blocked" | "success";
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
 * Sends a friend request from one user to another.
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
        const friendProfile = {
            id: friendId,
            displayName: friendUserDoc.displayName,
            photoURL: friendUserDoc.photoURL || null
        };

        if (friendId === currentUser.uid) {
            return { success: false, error: "You cannot add yourself as a friend.", status: "self", friendProfile };
        }

        // Check if the current user is blocked by the target user
        const isBlockedByTargetRef = doc(db, USERS_COLLECTION, friendId, BLOCKED_SUBCOLLECTION, currentUser.uid);
        const isBlockedByTargetDoc = await getDoc(isBlockedByTargetRef);
        if (isBlockedByTargetDoc.exists()) {
             return { success: false, error: "You are unable to send a friend request to this user.", status: "blocked", friendProfile };
        }


        // Check if a friendship or pending request already exists
        const friendshipDocRef = doc(db, USERS_COLLECTION, currentUser.uid, FRIENDS_SUBCOLLECTION, friendId);
        const friendshipDoc = await getDoc(friendshipDocRef);
        if (friendshipDoc.exists()) {
             const data = friendshipDoc.data();
             if (data.status === 'accepted') {
                return { success: true, status: "already_friends", friendProfile };
             }
             if (data.status === 'outgoing_pending') {
                return { success: true, status: "request_sent", friendProfile };
             }
              if (data.status === 'incoming_pending') {
                 // Auto-accept the request instead of showing an error
                await acceptFriendRequest(currentUser.uid, friendId);
                return { success: true, status: "already_friends", friendProfile };
             }
        }
        
        const batch = writeBatch(db);

        // Create 'outgoing_pending' record for current user
        const currentUserFriendRef = doc(db, USERS_COLLECTION, currentUser.uid, FRIENDS_SUBCOLLECTION, friendId);
        batch.set(currentUserFriendRef, {
            displayName: friendUserDoc.displayName,
            photoURL: friendUserDoc.photoURL || null,
            friendId: friendId,
            status: 'outgoing_pending',
            timestamp: serverTimestamp(),
        });

        // Create 'incoming_pending' record for target user
        const friendUserFriendRef = doc(db, USERS_COLLECTION, friendId, FRIENDS_SUBCOLLECTION, currentUser.uid);
        batch.set(friendUserFriendRef, {
            displayName: currentUser.displayName,
            photoURL: currentUser.photoURL,
            friendId: currentUser.uid,
            status: 'incoming_pending',
            timestamp: serverTimestamp(),
        });

        await batch.commit();
        
        return { 
            success: true,
            status: "success",
            friendProfile
        };

    } catch (error) {
        console.error("Error adding friend by token:", error);
        return { success: false, error: "An internal error occurred while adding the friend.", status: "error" };
    }
}

/**
 * Fetches the list of accepted friends for a given user.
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
    const q = query(friendsRef, where("status", "==", "accepted"));
    const querySnapshot = await getDocs(q);

    const friends: Friend[] = [];
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      friends.push({
        friendId: data.friendId,
        displayName: data.displayName,
        photoURL: data.photoURL,
        status: 'accepted',
      });
    });
    return friends;
  } catch (error) {
    console.error("Error fetching friends:", error);
    return [];
  }
}


/**
 * Fetches incoming and outgoing friend requests for a given user.
 * @param userId The UID of the user.
 * @returns An object containing arrays of incoming and outgoing requests.
 */
export async function getFriendRequests(userId: string): Promise<{ incoming: FriendRequest[], outgoing: FriendRequest[] }> {
    if (!db) {
        console.warn("Firestore (db) is not initialized. Cannot fetch friend requests.");
        return { incoming: [], outgoing: [] };
    }
    try {
        const friendsRef = collection(db, USERS_COLLECTION, userId, FRIENDS_SUBCOLLECTION);
        const q = query(friendsRef, where("status", "in", ["incoming_pending", "outgoing_pending"]), orderBy("timestamp", "desc"));
        
        const querySnapshot = await getDocs(q);
        const incoming: FriendRequest[] = [];
        const outgoing: FriendRequest[] = [];

        querySnapshot.forEach((doc) => {
            const data = doc.data();
            const request: FriendRequest = {
                friendId: data.friendId,
                displayName: data.displayName,
                photoURL: data.photoURL,
                status: data.status,
                timestamp: data.timestamp?.toDate() || new Date(),
            };
            if (data.status === 'incoming_pending') {
                incoming.push(request);
            } else {
                outgoing.push(request);
            }
        });
        return { incoming, outgoing };
    } catch (error) {
        console.error("Error fetching friend requests:", error);
        return { incoming: [], outgoing: [] };
    }
}

/**
 * Accepts a friend request.
 * @param currentUserId The user accepting the request.
 * @param friendId The user who sent the request.
 */
export async function acceptFriendRequest(currentUserId: string, friendId: string): Promise<void> {
    if (!db) throw new Error("Database not initialized.");
    const batch = writeBatch(db);

    const currentUserFriendRef = doc(db, USERS_COLLECTION, currentUserId, FRIENDS_SUBCOLLECTION, friendId);
    batch.update(currentUserFriendRef, { status: "accepted", timestamp: serverTimestamp() });

    const friendUserFriendRef = doc(db, USERS_COLLECTION, friendId, FRIENDS_SUBCOLLECTION, currentUserId);
    batch.update(friendUserFriendRef, { status: "accepted", timestamp: serverTimestamp() });
    
    await batch.commit();
}

/**
 * Declines an incoming friend request or cancels an outgoing one.
 * @param currentUserId The user taking the action.
 * @param friendId The other user involved in the request.
 */
export async function declineOrCancelFriendRequest(currentUserId: string, friendId: string): Promise<void> {
    if (!db) throw new Error("Database not initialized.");
    const batch = writeBatch(db);

    const currentUserFriendRef = doc(db, USERS_COLLECTION, currentUserId, FRIENDS_SUBCOLLECTION, friendId);
    batch.delete(currentUserFriendRef);

    const friendUserFriendRef = doc(db, USERS_COLLECTION, friendId, FRIENDS_SUBCOLLECTION, currentUserId);
    batch.delete(friendUserFriendRef);

    await batch.commit();
}

/**
 * Removes an existing friendship.
 * @param currentUserId The user initiating the removal.
 * @param friendId The user to be removed.
 */
export async function removeFriend(currentUserId: string, friendId: string): Promise<void> {
    // This is functionally the same as declining a request - it removes the connection from both sides.
    await declineOrCancelFriendRequest(currentUserId, friendId);
}

/**
 * Blocks a user, preventing future interaction, and removes any existing friendship.
 * @param currentUserId The user initiating the block.
 * @param friendIdToBlock The user to be blocked.
 */
export async function blockUser(currentUserId: string, friendIdToBlock: string): Promise<void> {
    if (!db) throw new Error("Database not initialized.");
    
    // First, remove any existing friendship or pending request.
    await declineOrCancelFriendRequest(currentUserId, friendIdToBlock);

    // Then, add the user to the current user's blocked list.
    const blockedUserRef = doc(db, USERS_COLLECTION, currentUserId, BLOCKED_SUBCOLLECTION, friendIdToBlock);
    await writeBatch(db).set(blockedUserRef, {
        blockedAt: serverTimestamp(),
    }).commit();
}
