
import type { Timestamp } from "firebase/firestore";

export type Difficulty = 'beginner' | 'intermediate' | 'expert' | 'practice';

export interface ScoreEntry {
  id: string; 
  userId: string; // Firebase UID for online, guestName/userDisplayName for local
  displayName?: string | null; // Store displayName here for both local and online for table consistency
  userPhotoUrl?: string | null; // URL for the user's avatar
  wpm: number;
  accuracy: number;
  score: number; // A calculated metric: wpm * (accuracy / 100)
  uncorrectedErrors: number;
  correctedErrors: number;
  timeTaken: string; 
  challengeWordCount: number;
  challengeText: string; 
  difficulty: Difficulty;
  complexityMultiplier?: number; // Optional complexity bonus multiplier
  timestamp: Date | Timestamp; // Date for local, Firestore Timestamp for online (converted to Date on fetch)
}

export type NewScoreData = Omit<ScoreEntry, 'id' | 'timestamp' | 'userId' | 'displayName'>;

export type FriendStatus = 'accepted' | 'incoming_pending' | 'outgoing_pending';

export interface Friend {
    friendId: string;
    displayName: string | null;
    photoURL: string | null;
    status: 'accepted';
}

export interface FriendRequest {
    friendId: string;
    displayName: string | null;
    photoURL: string | null;
    status: 'incoming_pending' | 'outgoing_pending';
    timestamp: Date | Timestamp;
}

export interface Challenge {
  text: string;
  difficulty: Difficulty;
}

export interface Subscription {
  status: 'active' | 'inactive';
  expiryDate: Date | Timestamp | null;
}
