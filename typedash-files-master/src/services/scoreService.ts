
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
  setDoc,
  collectionGroup,
} from "firebase/firestore";
import type { ScoreEntry, NewScoreData, Friend } from "@/types";
import { getFriends } from "./friendService";

const LOCAL_SCORES_KEY = "typedash-local-scores";
const USER_SCORES_CACHE_KEY_PREFIX = "typedash-user-scores-";
const MAX_LOCAL_SCORES = 50;
const LEADERBOARD_COLLECTION = "leaderboard";
const USERS_COLLECTION = "users";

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
    const storedScores = localStorage.getItem(LOCAL_SCORES_KEY);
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
    console.error("Error fetching scores from localStorage: ", error);
    return [];
  }
}

export async function clearLocalScores(): Promise<void> {
  try {
    localStorage.removeItem(LOCAL_SCORES_KEY);
  } catch (error) {
    console.error("Error clearing local scores from localStorage: ", error);
  }
}

export async function deleteUserScores(userId: string): Promise<void> {
  if (!db) {
    console.warn("Firestore (db) is not initialized. Cannot delete user scores.");
    return;
  }
  try {
    const batch = writeBatch(db);

    // Delete the main leaderboard high score document
    const userLeaderboardDocRef = doc(db, LEADERBOARD_COLLECTION, userId);
    batch.delete(userLeaderboardDocRef);

    // Delete all documents from the user's score history subcollection
    const scoresHistoryCollectionRef = collection(db, USERS_COLLECTION, userId, 'scores');
    const scoresSnapshot = await getDocs(scoresHistoryCollectionRef);
    scoresSnapshot.forEach(doc => {
        batch.delete(doc.ref);
    });
    
    await batch.commit();

    // Clear the local cache for this user
    try {
      localStorage.removeItem(`${USER_SCORES_CACHE_KEY_PREFIX}${userId}`);
    } catch(e) {
      console.warn("Could not clear user scores cache from localStorage", e);
    }


    console.log(`Successfully deleted all scores for user ${userId}`);

  } catch (error) {
    console.error(`Error deleting scores for user ${userId}: `, error);
    throw error;
  }
}

export async function saveScoreToHistory(scoreData: NewScoreData, user: FirebaseUser): Promise<void> {
    if (!db) {
        console.error("Online Save Failed: Database not available for saving score history.");
        return;
    }
    if (scoreData.difficulty === 'practice') {
        return; // Don't save practice runs online
    }
    try {
        const scoresHistoryCollectionRef = collection(db, USERS_COLLECTION, user.uid, 'scores');
        const scoreToSave = {
            ...scoreData,
            userId: user.uid,
            displayName: user.displayName,
            userPhotoUrl: user.photoURL,
            timestamp: serverTimestamp(),
        };
        await addDoc(scoresHistoryCollectionRef, scoreToSave);
    } catch (error) {
        console.error("Error saving score to user history in Firestore: ", error);
    }
}

export async function getUserScores(userId: string, count: number = 50, isOnline: boolean = true): Promise<ScoreEntry[]> {
    const cacheKey = `${USER_SCORES_CACHE_KEY_PREFIX}${userId}`;

    // If offline, try to load from cache first.
    if (!isOnline) {
        try {
            const cachedScores = localStorage.getItem(cacheKey);
            if (cachedScores) {
                return JSON.parse(cachedScores).map((s: any) => ({...s, timestamp: new Date(s.timestamp)}));
            }
        } catch (error) {
            console.warn("Could not retrieve user scores from cache:", error);
        }
        return []; // No network and no cache, return empty
    }

    if (!db) {
        console.warn("Firestore (db) is not initialized. Cannot fetch user scores.");
        return [];
    }
    try {
        const scoresQuery = query(
            collection(db, USERS_COLLECTION, userId, 'scores'),
            orderBy("timestamp", "desc"), // Order by date first
            orderBy("score", "desc"),
            limit(count)
        );
        const querySnapshot = await getDocs(scoresQuery);
        const scores: ScoreEntry[] = [];
        querySnapshot.forEach((doc) => {
            const data = doc.data();
            scores.push({
                id: doc.id,
                userId: data.userId,
                displayName: data.displayName,
                userPhotoUrl: data.userPhotoUrl,
                wpm: data.wpm,
                accuracy: data.accuracy,
                score: data.score,
                uncorrectedErrors: data.uncorrectedErrors,
                correctedErrors: data.correctedErrors,
                timeTaken: data.timeTaken,
                challengeWordCount: data.challengeWordCount,
                challengeText: data.challengeText,
                difficulty: data.difficulty,
                complexityMultiplier: data.complexityMultiplier,
                timestamp: (data.timestamp as Timestamp)?.toDate() || new Date(0),
            });
        });
        
        // Cache the fetched scores
        try {
            localStorage.setItem(cacheKey, JSON.stringify(scores));
        } catch (error) {
            console.warn("Could not cache user scores:", error);
        }

        return scores;
    } catch (error) {
        console.error(`Error fetching scores for user ${userId}:`, error);
        return [];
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
  
  if (scoreData.difficulty === 'practice') {
    return;
  }

  // Save every score to the user's personal history
  await saveScoreToHistory(scoreData, user);

  // Check if this score is better than the user's current high score
  const userHighScoreRef = doc(db, LEADERBOARD_COLLECTION, user.uid);
  const currentHighScoreSnap = await getDoc(userHighScoreRef);

  if (!currentHighScoreSnap.exists() || scoreData.score > (currentHighScoreSnap.data()?.score || 0)) {
     const scoreToSave = {
      ...scoreData,
      userId: user.uid,
      displayName: user.displayName || "Anonymous Online",
      userPhotoUrl: user.photoURL || null,
      timestamp: serverTimestamp(),
    };
    
    // Set (or overwrite) the user's document in the leaderboard collection
    await setDoc(userHighScoreRef, scoreToSave);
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
          complexityMultiplier: data.complexityMultiplier,
          timestamp: (data.timestamp as Timestamp)?.toDate() || new Date(0),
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
          complexityMultiplier: data.complexityMultiplier,
          timestamp: (data.timestamp as Timestamp)?.toDate() || new Date(0),
        });
      }
    });

    return scores;
  } catch (error) {
    console.error("Error fetching online scores: ", error);
    return [];
  }
}

/**
 * Fetches recent scores from all friends of a given user.
 * @param userId The UID of the user whose friends' activity to fetch.
 * @param count The max number of activity entries to return.
 * @returns A promise that resolves to an array of ScoreEntry objects.
 */
export async function getFriendActivityFeed(userId: string, count: number = 20): Promise<ScoreEntry[]> {
    if (!db) {
        console.warn("Firestore (db) is not initialized. Cannot fetch friend activity.");
        return [];
    }
    try {
        const friends = await getFriends(userId);
        if (friends.length === 0) {
            return []; // No friends, no activity.
        }

        const friendIds = friends.map(f => f.friendId);
        
        // Use a collectionGroup query to get scores from all users' subcollections
        const scoresQuery = query(
            collectionGroup(db, 'scores'), 
            where('userId', 'in', friendIds),
            orderBy('timestamp', 'desc'),
            limit(count)
        );

        const querySnapshot = await getDocs(scoresQuery);
        const allActivity: ScoreEntry[] = [];
        querySnapshot.forEach((doc) => {
            const data = doc.data();
            allActivity.push({
                id: doc.id,
                userId: data.userId,
                displayName: data.displayName,
                userPhotoUrl: data.userPhotoUrl,
                wpm: data.wpm,
                accuracy: data.accuracy,
                score: data.score,
                uncorrectedErrors: data.uncorrectedErrors,
                correctedErrors: data.correctedErrors,
                timeTaken: data.timeTaken,
                challengeWordCount: data.challengeWordCount,
                challengeText: data.challengeText,
                difficulty: data.difficulty,
                complexityMultiplier: data.complexityMultiplier,
                timestamp: (data.timestamp as Timestamp)?.toDate() || new Date(0),
            });
        });

        return allActivity;

    } catch (error) {
        console.error("Error fetching friend activity feed:", error);
        return [];
    }
}
