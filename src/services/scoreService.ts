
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
} from "firebase/firestore";
import type { ScoreEntry, NewScoreData } from "@/types";
import { toast } from "@/hooks/use-toast";

const LOCAL_SCORES_KEY = "typedash-local-scores";
const MAX_LOCAL_SCORES = 50;
const LEADERBOARD_COLLECTION = "leaderboard";

const generateLocalId = () => `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;

export async function addLocalScore(
  scoreData: NewScoreData,
  userName: string
): Promise<void> {
  try {
    const existingScores = await getLocalScores(MAX_LOCAL_SCORES + 5);

    const newScore: ScoreEntry = {
      ...scoreData,
      id: generateLocalId(),
      userId: userName,
      userEmail: userName,
      timestamp: new Date(),
    };

    let updatedScores = [...existingScores, newScore];
    updatedScores.sort((a, b) => {
      if (b.wpm !== a.wpm) return b.wpm - a.wpm;
      if (b.accuracy !== a.accuracy) return b.accuracy - a.accuracy;
      const timeA = a.timestamp instanceof Date ? a.timestamp.getTime() : (a.timestamp as Timestamp).toMillis();
      const timeB = b.timestamp instanceof Date ? b.timestamp.getTime() : (b.timestamp as Timestamp).toMillis();
      return timeB - timeA;
    });
    updatedScores = updatedScores.slice(0, MAX_LOCAL_SCORES);

    localStorage.setItem(LOCAL_SCORES_KEY, JSON.stringify(updatedScores));
    toast({ title: "Score Saved Locally!", description: "Your performance has been saved on this device." });
  } catch (error) {
    console.error("Error adding score to localStorage: ", error);
    toast({ title: "Local Save Failed", description: "Could not save your score locally.", variant: "destructive" });
  }
}

export async function getLocalScores(count: number = 20): Promise<ScoreEntry[]> {
  try {
    const storedScores = localStorage.getItem(LOCAL_SCORES_KEY);
    if (!storedScores) return [];

    const scores: ScoreEntry[] = JSON.parse(storedScores).map((score: any) => ({
      ...score,
      timestamp: new Date(score.timestamp),
    }));

    scores.sort((a, b) => {
      if (b.wpm !== a.wpm) return b.wpm - a.wpm;
      if (b.accuracy !== a.accuracy) return b.accuracy - a.accuracy;
      return (b.timestamp as Date).getTime() - (a.timestamp as Date).getTime();
    });

    return scores.slice(0, count);
  } catch (error) {
    console.error("Error fetching scores from localStorage: ", error);
    return [];
  }
}

export async function deleteUserScores(userId: string): Promise<void> {
  if (!db) {
    console.warn("Firestore (db) is not initialized. Cannot delete user scores.");
    return;
  }
  try {
    const userScoresQuery = query(
      collection(db, LEADERBOARD_COLLECTION),
      where("userId", "==", userId)
    );
    const querySnapshot = await getDocs(userScoresQuery);

    const deletePromises = querySnapshot.docs.map(doc => deleteDoc(doc.ref));
    await Promise.all(deletePromises);
    console.log(`Successfully deleted ${querySnapshot.docs.length} scores for user ${userId}`);
  } catch (error) {
    console.error(`Error deleting scores for user ${userId}: `, error);
  }
}

export async function addTopScore(
  scoreData: NewScoreData,
  userId: string
): Promise<void> {
  if (!db) {
    toast({ title: "Top Score Save Failed", description: "Database not available.", variant: "destructive" });
    return;
  }
  try {
    await addDoc(collection(db, "topScores"), {
      ...scoreData,
      userId: userId,
      timestamp: serverTimestamp(),
    });
  } catch (error) {
    console.error("Error adding top score to Firestore: ", error);
  }
}
export async function addOnlineScore(
  scoreData: NewScoreData,
  user: FirebaseUser
): Promise<void> {
  if (!db) {
    toast({ title: "Online Save Failed", description: "Database not available for online scores.", variant: "destructive" });
    return;
  }
  try {
    await addDoc(collection(db, LEADERBOARD_COLLECTION), {
      ...scoreData,
      userId: user.uid,
      userEmail: user.displayName || user.email || "Anonymous Online", // For display
      userPhotoUrl: user.photoURL || null,
      timestamp: serverTimestamp(),
    });
    toast({ title: "Score Saved Online!", description: "Your score has been added to the online rankings." });
  } catch (error) {
    console.error("Error adding online score to Firestore: ", error);
    toast({ title: "Online Save Failed", description: "Could not save your score to online rankings.", variant: "destructive" });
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
      orderBy("wpm", "desc"),
      orderBy("accuracy", "desc"),
      orderBy("timestamp", "desc"),
      limit(count)
    );
    const querySnapshot = await getDocs(scoresQuery);
    const scores: ScoreEntry[] = [];
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      scores.push({
        id: doc.id,
        userId: data.userId,
        userEmail: data.userEmail, // This holds the displayName
        userPhotoUrl: data.userPhotoUrl || null,
        wpm: data.wpm,
        accuracy: data.accuracy,
        uncorrectedErrors: data.uncorrectedErrors,
        correctedErrors: data.correctedErrors,
        timeTaken: data.timeTaken,
        challengeWordCount: data.challengeWordCount,
        challengeText: data.challengeText,
        difficulty: data.difficulty,
        timestamp: (data.timestamp as Timestamp)?.toDate() || new Date(0), // Convert Firestore Timestamp
      });
    });
    return scores;
  } catch (error) {
    console.error("Error fetching online scores: ", error);
    toast({ title: "Error Fetching Online Scores", description: "Could not load online rankings.", variant: "destructive" });
    return [];
  }
}
