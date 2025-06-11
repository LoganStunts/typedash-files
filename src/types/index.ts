
import type { Timestamp } from "firebase/firestore";

export interface ScoreEntry {
  id: string; // Firestore document ID
  userId: string;
  userEmail?: string | null; // For display
  wpm: number;
  accuracy: number;
  uncorrectedErrors: number;
  correctedErrors: number;
  timeTaken: string; // e.g., "01:23"
  challengeWordCount: number;
  challengeText: string; // The actual text that was typed
  timestamp: Timestamp | Date; // Firestore Timestamp on write, Date on read
}

// For creating a new score, timestamp is handled by server
export type NewScoreData = Omit<ScoreEntry, 'id' | 'timestamp' | 'userId' | 'userEmail'>;

