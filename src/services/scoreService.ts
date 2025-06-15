
// Remove Firebase Firestore imports
// import { db } from "@/lib/firebase";
// import { 
//   collection, 
//   addDoc, 
//   query, 
//   orderBy, 
//   limit, 
//   getDocs, 
//   serverTimestamp,
//   Timestamp
// } from "firebase/firestore";

import type { ScoreEntry, NewScoreData } from "@/types";
import { toast } from "@/hooks/use-toast";

const LOCAL_SCORES_KEY = "typedash-local-scores";
const MAX_LOCAL_SCORES = 50; // Max scores to keep in localStorage

// Helper to generate a simple unique ID
const generateLocalId = () => `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;

export async function addLocalScore(
  scoreData: NewScoreData, 
  userName: string // This will be guestName or currentUser.displayName
): Promise<void> {
  try {
    const existingScores = await getLocalScores(MAX_LOCAL_SCORES + 5); // Get a bit more to trim
    
    const newScore: ScoreEntry = {
      ...scoreData,
      id: generateLocalId(),
      userId: userName, // Store the provided name as userId for local context
      userEmail: userName, // And also as userEmail for display
      timestamp: new Date(),
    };

    let updatedScores = [...existingScores, newScore];

    // Sort scores: WPM (desc), Accuracy (desc), then Timestamp (desc for tie-breaking)
    updatedScores.sort((a, b) => {
      if (b.wpm !== a.wpm) return b.wpm - a.wpm;
      if (b.accuracy !== a.accuracy) return b.accuracy - a.accuracy;
      return b.timestamp.getTime() - a.timestamp.getTime();
    });

    // Limit the number of scores stored
    updatedScores = updatedScores.slice(0, MAX_LOCAL_SCORES);

    localStorage.setItem(LOCAL_SCORES_KEY, JSON.stringify(updatedScores));
    
    toast({ title: "Score Saved Locally!", description: "Your score has been saved on this device." });

  } catch (error) {
    console.error("Error adding score to localStorage: ", error);
    toast({ title: "Error Saving Score", description: "Could not save your score locally.", variant: "destructive" });
    // Don't throw error to break app flow, just notify
  }
}

export async function getLocalScores(count: number = 10): Promise<ScoreEntry[]> {
  try {
    const storedScores = localStorage.getItem(LOCAL_SCORES_KEY);
    if (!storedScores) {
      return [];
    }
    
    const scores: ScoreEntry[] = JSON.parse(storedScores).map((score: any) => ({
      ...score,
      timestamp: new Date(score.timestamp), // Ensure timestamp is a Date object
    }));

    // Scores are already sorted when saved, but re-sort here just in case or if count is different
    scores.sort((a, b) => {
      if (b.wpm !== a.wpm) return b.wpm - a.wpm;
      if (b.accuracy !== a.accuracy) return b.accuracy - a.accuracy;
      return b.timestamp.getTime() - a.timestamp.getTime();
    });
    
    return scores.slice(0, count);

  } catch (error) {
    console.error("Error fetching scores from localStorage: ", error);
    toast({ title: "Error Fetching Scores", description: "Could not load scores from this device.", variant: "destructive" });
    return [];
  }
}
