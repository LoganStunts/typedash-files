
import { db } from "@/lib/firebase";
import type { ScoreEntry, NewScoreData } from "@/types";
import { 
  collection, 
  addDoc, 
  query, 
  orderBy, 
  limit, 
  getDocs, 
  serverTimestamp,
  Timestamp
} from "firebase/firestore";
import { toast } from "@/hooks/use-toast";

const SCORES_COLLECTION = "scores";

export async function addScore(
  scoreData: NewScoreData, 
  userId: string, 
  userEmail: string | null
): Promise<void> {
  if (!db) {
    toast({ title: "Error", description: "Database not configured. Score not saved.", variant: "destructive" });
    console.error("Firestore (db) is not initialized. Score not saved.");
    return;
  }
  if (!userId) {
    toast({ title: "Not Logged In", description: "You must be logged in to save scores.", variant: "destructive" });
    return;
  }

  try {
    await addDoc(collection(db, SCORES_COLLECTION), {
      ...scoreData, // This will now include challengeText
      userId,
      userEmail: userEmail || "Anonymous",
      timestamp: serverTimestamp(),
    });
    toast({ title: "Score Saved!", description: "Your score has been added to the leaderboard." });
  } catch (error) {
    console.error("Error adding score to Firestore: ", error);
    toast({ title: "Error Saving Score", description: "Could not save your score. Please try again.", variant: "destructive" });
    throw error; // Re-throw if you want calling code to handle it
  }
}

export async function getTopScores(count: number = 10): Promise<ScoreEntry[]> {
  if (!db) {
    console.error("Firestore (db) is not initialized. Cannot fetch scores.");
    return [];
  }
  try {
    const scoresQuery = query(
      collection(db, SCORES_COLLECTION),
      orderBy("wpm", "desc"), // Higher WPM is better
      orderBy("accuracy", "desc"),
      orderBy("timestamp", "desc"),
      limit(count)
    );
    const querySnapshot = await getDocs(scoresQuery);
    const scores = querySnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        userId: data.userId || "",
        userEmail: data.userEmail || "Anonymous",
        wpm: data.wpm || 0,
        accuracy: data.accuracy || 0,
        uncorrectedErrors: data.uncorrectedErrors || 0,
        correctedErrors: data.correctedErrors || 0,
        timeTaken: data.timeTaken || "00:00",
        challengeWordCount: data.challengeWordCount || 0,
        challengeText: data.challengeText || "Challenge text not available.", // Ensure challengeText is fetched
        // Convert Firestore Timestamp to JavaScript Date object
        timestamp: (data.timestamp as Timestamp)?.toDate ? (data.timestamp as Timestamp).toDate() : new Date(),
      } as ScoreEntry;
    });
    return scores;
  } catch (error) {
    console.error("Error fetching top scores: ", error);
    toast({ title: "Error Fetching Scores", description: "Could not load the scoreboard.", variant: "destructive" });
    return [];
  }
}

