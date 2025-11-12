
'use server';

import { db } from "@/lib/firebase";
import { User } from "firebase/auth";
import {
  collection,
  addDoc,
  serverTimestamp,
} from "firebase/firestore";
import type { Challenge } from "@/types";

const CHALLENGES_COLLECTION = "challenges";

interface SendChallengeResult {
    success: boolean;
    error?: string;
}

/**
 * Sends a challenge from one user to another.
 * @param challenger The currently authenticated user who is sending the challenge.
 * @param challengedFriendId The UID of the friend to be challenged.
 * @param challenge The challenge details (text and difficulty).
 * @returns An object indicating the result of the operation.
 */
export async function sendChallenge(
  challenger: User,
  challengedFriendId: string,
  challenge: Challenge
): Promise<SendChallengeResult> {
  if (!db) {
    return { success: false, error: "Database not configured." };
  }

  try {
    const challengesCollectionRef = collection(db, CHALLENGES_COLLECTION);
    
    const challengeToSend = {
      challengerId: challenger.uid,
      challengerName: challenger.displayName,
      challengerPhotoUrl: challenger.photoURL,
      challengedFriendId: challengedFriendId,
      challengeText: challenge.text,
      difficulty: challenge.difficulty,
      status: 'pending',
      timestamp: serverTimestamp(),
    };

    await addDoc(challengesCollectionRef, challengeToSend);

    return { success: true };

  } catch (error) {
    console.error("Error sending challenge:", error);
    return { success: false, error: "An internal error occurred while sending the challenge." };
  }
}

export async function getChallenges(userId: string) {
  if (!db) {
    return { success: false, error: "Database not configured.", challenges: [] };
  }

  try {
    const challengesCollectionRef = collection(db, CHALLENGES_COLLECTION);
    const q = query(
      challengesCollectionRef,
      where("challengedFriendId", "==", userId),
      where("status", "==", "pending")
    );

    const querySnapshot = await getDocs(q);
    const challenges = querySnapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));

    return { success: true, challenges };
  } catch (error) {
    console.error("Error getting challenges:", error);
    return { success: false, error: "An internal error occurred while getting challenges.", challenges: [] };
  }
}

export async function updateChallengeStatus(challengeId: string, status: 'accepted' | 'declined') {
  if (!db) {
    return { success: false, error: "Database not configured." };
  }

  try {
    const challengeRef = doc(db, CHALLENGES_COLLECTION, challengeId);
    await updateDoc(challengeRef, { status });
    return { success: true };
  } catch (error) {
    console.error("Error updating challenge status:", error);
    return { success: false, error: "An internal error occurred while updating the challenge status." };
  }
}
