
import type { User as FirebaseUser } from "firebase/auth";
import { db } from "@/lib/firebase";
import {
  collection,
  addDoc,
  query,
  orderBy,
  limit,
  getDocs,
  serverTimestamp,
  Timestamp,
  where,
  deleteDoc,
  writeBatch,
  doc,
  getDoc,
  updateDoc,
} from "firebase/firestore";
import type { ScoreEntry, NewScoreData } from "@/types";

const LOCAL_SCORES_KEY = "typedash-local-scores";
const MAX_LOCAL_SCORES = 50;
const LEADERBOARD_COLLECTION = "leaderboard";

const generateLocalId = () => `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;

export async function addLocalScore(
  scoreData: NewScoreData,
  displayName: string
): Promise<void> {
  // Prevent 'practice' difficulty scores from being saved to the local leaderboard.
  if (scoreData.difficulty === 'practice') {
    return; // Don't save practice runs.
  }
  
  try {
    const existingScores = await getLocalScores(MAX_LOCAL_SCORES + 5);

    const newScore: ScoreEntry = {
      ...scoreData,
      id: generateLocalId(),
      userId: displayName, // For local scores, userId can just be the name
      displayName: displayName,
      timestamp: new Date(),
    };

    let updatedScores = [...existingScores, newScore];
    updatedScores.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (b.wpm !== a.wpm) return b.wpm - a.wpm;
      const timeA = a.timestamp instanceof Date ? a.timestamp.getTime() : (a.timestamp as Timestamp).toMillis();
      const timeB = b.timestamp instanceof Date ? b.timestamp.getTime() : (b.timestamp as Timestamp).toMillis();
      return timeB - timeA;
    });
    updatedScores = updatedScores.slice(0, MAX_LOCAL_SCORES);

    localStorage.setItem(LOCAL_SCORES_KEY, JSON.stringify(updatedScores));
  } catch (error) {
    console.error("Error adding score to localStorage: ", error);
  }
}

export async function getLocalScores(count: number = 20): Promise<ScoreEntry[]> {
  try {
    const storedScores = sessionStorage.getItem(LOCAL_SCORES_KEY);
    if (!storedScores) return [];

    let scores: ScoreEntry[] = JSON.parse(storedScores).map((score: any) => ({
      ...score,
      timestamp: new Date(score.timestamp),
    }));

    // Filter out 'practice' scores so they don't appear in the leaderboard
    scores = scores.filter(score => score.difficulty !== 'practice');

    scores.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (b.wpm !== a.wpm) return b.wpm - a.wpm;
      return (b.timestamp as Date).getTime() - (a.timestamp as Date).getTime();
    });

    return scores.slice(0, count);
  } catch (error) {
    console.error("Error fetching scores from sessionStorage: ", error);
    return [];
  }
}

export async function clearLocalScores(): Promise<void> {
  try {
    sessionStorage.removeItem(LOCAL_SCORES_KEY);
  } catch (error) {
    console.error("Error clearing local scores from sessionStorage: ", error);
  }
}

export async function deleteUserScores(userId: string): Promise<void> {
  if (!db) {
    console.warn("Firestore (db) is not initialized. Cannot delete user scores.");
    return;
  }
  try {
    // In our current design, a user only has one score document in the leaderboard,
    // which is their single highest score. The document ID is the user's UID.
    const userScoreDocRef = doc(db, LEADERBOARD_COLLECTION, userId);
    
    // Check if the document exists before trying to delete it.
    const docSnap = await getDoc(userScoreDocRef);
    if (docSnap.exists()) {
        await deleteDoc(userScoreDocRef);
        console.log(`Successfully deleted score for user ${userId}`);
    } else {
        console.log(`No score document found for user ${userId} to delete.`);
    }

  } catch (error) {
    console.error(`Error deleting scores for user ${userId}: `, error);
    // Re-throw the error to be handled by the caller if needed
    throw error;
  }
}


/**
 * Updates the displayName and userPhotoUrl for all scores belonging to a specific user.
 * This is used when a user updates their profile.
 * @param userId The UID of the user whose scores need updating.
 * @param newDisplayName The new display name to set.
 * @param newPhotoUrl The new photo URL to set.
 */
export async function updateUserScoresDisplayName(userId: string, newDisplayName: string, newPhotoUrl: string | null): Promise<void> {
  if (!db) {
    console.warn("Firestore (db) is not initialized. Cannot update user scores.");
    return;
  }
  
  const userScoreDocRef = doc(db, LEADERBOARD_COLLECTION, userId);
  
  try {
    const docSnap = await getDoc(userScoreDocRef);
    if (!docSnap.exists()) {
      // No score to update, which is fine.
      return;
    }
    
    await updateDoc(userScoreDocRef, { 
        displayName: newDisplayName,
        userPhotoUrl: newPhotoUrl 
    });

    console.log(`Successfully updated score for user ${userId}.`);
  } catch (error) {
    console.error(`Error updating display name for user ${userId}:`, error);
  }
}


export async function addOnlineScore(
  scoreData: NewScoreData,
  user: FirebaseUser
): Promise<void> {
  if (!db) {
    console.error("Online Save Failed: Database not available for online scores.");
    return;
  }
  
  // Prevent 'practice' scores from being saved online
  if (scoreData.difficulty === 'practice') {
    return;
  }

  try {
    // There should only be one high score document per user.
    // The ID of this document will be the user's UID for easy lookup.
    const userHighScoreRef = doc(db, LEADERBOARD_COLLECTION, user.uid);
    
    const scoreToSave = {
      ...scoreData,
      userId: user.uid,
      displayName: user.displayName || "Anonymous Online",
      userPhotoUrl: user.photoURL || null,
      timestamp: serverTimestamp(),
    };
    
    // Atomically set the document. This will create it if it doesn't exist,
    // or overwrite it if it does. This is perfect for replacing an old high score.
    await setDoc(userHighScoreRef, scoreToSave);
    
  } catch (error) {
    console.error("Error adding or updating online score to Firestore: ", error);
  }
}

export async function getOnlineHighscoreForUser(userId: string): Promise<ScoreEntry | null> {
    if (!db) {
      console.warn("Firestore (db) is not initialized. Cannot fetch user high score.");
      return null;
    }
    try {
      const docRef = doc(db, LEADERBOARD_COLLECTION, userId);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          userId: data.userId,
          score: data.score,
          wpm: data.wpm,
          accuracy: data.accuracy,
          difficulty: data.difficulty,
          timestamp: (data.timestamp as Timestamp)?.toDate() || new Date(0),
          // Fill in other fields as needed, even with defaults if not critical
          displayName: data.displayName || null,
          userPhotoUrl: data.userPhotoUrl || null,
          uncorrectedErrors: data.uncorrectedErrors || 0,
          correctedErrors: data.correctedErrors || 0,
          timeTaken: data.timeTaken || 'N/A',
          challengeWordCount: data.challengeWordCount || 0,
          challengeText: data.challengeText || '',
        };
      }
      return null;
    } catch (error) {
      console.error(`Error fetching high score for user ${userId}:`, error);
      return null;
    }
}


export async function getOnlineScores(count: number = 20): Promise<ScoreEntry[]> {
  if (!db) {
    console.warn("Firestore (db) is not initialized. Cannot fetch online scores.");
    return [];
  }
  try {
    const scoresQuery = query(
      collection(db, LEADERBOARD_COLLECTION),
      orderBy("score", "desc"),
      orderBy("wpm", "desc"),
      orderBy("timestamp", "desc"),
      limit(count)
    );
    const querySnapshot = await getDocs(scoresQuery);
    const scores: ScoreEntry[] = [];
    
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      // Even though we save one doc per user, this filter is a good safeguard.
      if (data.difficulty !== 'practice') {
        scores.push({
          id: doc.id,
          userId: data.userId,
          displayName: data.displayName,
          userPhotoUrl: data.userPhotoUrl || null,
          wpm: data.wpm,
          accuracy: data.accuracy,
          score: data.score,
          uncorrectedErrors: data.uncorrectedErrors,
          correctedErrors: data.correctedErrors,
          timeTaken: data.timeTaken,
          challengeWordCount: data.challengeWordCount,
          challengeText: data.challengeText,
          difficulty: data.difficulty,
          timestamp: (data.timestamp as Timestamp)?.toDate() || new Date(0), // Convert Firestore Timestamp
        });
      }
    });

    return scores;
  } catch (error) {
    console.error("Error fetching online scores: ", error);
    return [];
  }
}

    