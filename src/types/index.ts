
// No import type { Timestamp } from "firebase/firestore"; needed for local scores

export interface ScoreEntry {
  id: string; // Unique ID for local storage, can be a simple timestamp-based string or UUID
  userId: string; // Can store guestName or Firebase UID if logged in (for potential future use or display)
  userEmail?: string | null; // Primarily for display name (guestName or Firebase displayName/email)
  wpm: number;
  accuracy: number;
  uncorrectedErrors: number;
  correctedErrors: number;
  timeTaken: string; // e.g., "01:23"
  challengeWordCount: number;
  challengeText: string; // The actual text that was typed
  timestamp: Date; // Will always be a Date object for local scores
}

// For creating a new score, timestamp is handled by client
export type NewScoreData = Omit<ScoreEntry, 'id' | 'timestamp' | 'userId' | 'userEmail'>;
