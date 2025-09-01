
"use client";

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RefreshCcw, Loader2, TimerIcon, Trophy, Languages, Lightbulb, SkipForward, UploadCloud, UserCircle, BrainCircuit, Ban, WifiOff, Share2, Check } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";
import { generateTypingText } from "@/ai/flows/generate-typing-text-flow";
import { useAuth } from "@/context/AuthContext";
import { addLocalScore, addOnlineScore, getOnlineHighscoreForUser } from "@/services/scoreService";
import type { NewScoreData, Difficulty, Challenge } from "@/types";
import ScoreboardDialog from "./ScoreboardDialog";
import { Input } from './ui/input';
import AdBanner from './AdBanner';

const COMMON_WORDS_EN = [
    'the', 'be', 'to', 'of', 'and', 'a', 'in', 'that', 'have', 'I', 'it', 'for', 'not', 'on', 'with', 'he', 'as', 'you', 'do', 'at', 'this', 'but', 'his', 'by', 'from', 'they', 'we', 'say', 'her', 'she', 'or', 'an', 'will', 'my', 'one', 'all', 'would', 'there', 'their', 'what', 'so', 'up', 'out', 'if', 'about', 'who', 'get', 'which', 'go', 'me', 'when', 'make', 'can', 'like', 'time', 'no', 'just', 'him', 'know', 'take', 'people', 'into', 'year', 'your', 'good', 'some', 'could', 'them', 'see', 'other', 'than', 'then', 'now', 'look', 'only', 'come', 'its', 'over', 'think', 'also', 'back', 'after', 'use', 'two', 'how', 'our', 'work', 'first', 'well', 'way', 'even', 'new', 'want', 'because', 'any', 'these', 'give', 'day', 'most', 'us'
];

const COMMON_WORDS_ES = [
    'de', 'la', 'que', 'el', 'en', 'y', 'a', 'los', 'se', 'del', 'las', 'un', 'por', 'con', 'no', 'una', 'su', 'para', 'es', 'al', 'lo', 'como', 'más', 'o', 'pero', 'sus', 'le', 'ha', 'me', 'si', 'sin', 'sobre', 'este', 'ya', 'entre', 'cuando', 'todo', 'esta', 'ser', 'son', 'dos', 'también', 'fue', 'había', 'era', 'muy', 'años', 'hasta', 'desde', 'está', 'mi', 'porque', 'qué', 'sólo', 'han', 'yo', 'hay', 'vez', 'puede', 'todos', 'así', 'nos', 'ni', 'parte', 'tiene tiene', 'él', 'uno', 'donde', 'bien', 'tiempo', 'mismo', 'ese', 'ahora', 'cada', 'vida', 'otro', 'después', 'te', 'otros', 'aunque', 'esa', 'eso', 'hacer', 'algo', 'nosotros', 'tu', 'mis', 'han'
];

const COMMON_WORDS_FR = [
    'de', 'la', 'le', 'et', 'les', 'des', 'est', 'un', 'une', 'en', 'a', 'pour', 'que', 'pas', 'dans', 'il', 'qui', 'plus', 'par', 'sur', 'ne', 'se', 'au', 'ce', 'avec', 'tout', 'aux', 'fait', 'comme', 'sont', 'son', 'sa', 'ses', 'on', 'mais', 'bien', 'peut', 'elle', 'aussi', 'être', 'du', 'vous', 'nous', 'je', 'faire', 'très', 'même', 'deux', 'ces', 'leur', 'après', 'ou', 'y', 'ceux', 'depuis', 'encore', 'ont', 'mon', 'ma', 'mes', 'alors', 'rien', 'cela', 'entre', 'toujours', 'jamais', 'avant', 'si', 'autre', 'moins', 'sous', 'contre', 'sans', 'tout', 'tous', 'toute', 'toutes', 'peu', 'où', 'trop', 'celui', 'celle', 'chaque', 'pendant', 'donc'
];

const COMMON_WORDS_DE = [
    'der', 'die', 'das', 'und', 'in', 'den', 'von', 'zu', 'mit', 'sich', 'ist', 'des', 'auf', 'für', 'nicht', 'ein', 'eine', 'als', 'auch', 'es', 'an', 'nach', 'wie', 'sind', 'er', 'sie', 'man', 'aus', 'dass', 'so', 'ich', 'war', 'sogar', 'oder', 'nur', 'über', 'noch', 'bis', 'vor', 'durch', 'aber', 'um', 'wird', 'sein', 'hat', 'wir', 'ihm', 'ihn', 'ihnen', 'ihr', 'ihre', 'wurde', 'haben', 'unter', 'dann', 'wenn', 'schon', 'dieser', 'dieses', 'diese', 'dem', 'denn', 'zum', 'zur', 'hatte', 'kann', 'sein', 'seine', 'seiner', 'seinen', 'sind', 'soll', 'vom', 'vor', 'während', 'waren', 'was', 'weg', 'weil', 'weiter', 'weitere', 'welche', 'welcher', 'welches'
];

const COMMON_WORDS_IT = [
    'di', 'e', 'il', 'la', 'che', 'un', 'a', 'in', 'per', 'non', 'una', 'si', 'con', 'ma', 'i', 'le', 'come', 'da', 'questo', 'più', 'suo', 'sua', 'anche', 'mi', 'tra', 'o', 'ne', 'quando', 'ci', 'solo', 'lo', 'sono', 'già', 'era', 'sempre', 'molto', 'bene', 'dopo', 'ancora', 'due', 'senza', 'mio', 'mia', 'loro', 'ogni', 'tutto', 'tutti', 'tutta', 'tutte', 'fino', 'così', 'allora', 'qui', 'qua', 'lì', 'là', 'sotto', 'sopra', 'contro', 'verso', 'ora', 'mai', 'forse', 'quasi', 'niente', 'nulla', 'qualche', 'qualcosa', 'chi', 'cosa', 'dove', 'come', 'perché', 'quando', 'quanto', 'quale'
];

const COMMON_WORDS_PT = [
    'de', 'a', 'o', 'que', 'e', 'do', 'da', 'em', 'um', 'para', 'com', 'não', 'uma', 'os', 'no', 'na', 'por', 'mais', 'as', 'dos', 'como', 'mas', 'foi', 'ao', 'ele', 'das', 'tem', 'à', 'seu', 'sua', 'ou', 'ser', 'quando', 'muito', 'há', 'nos', 'já', 'está', 'eu', 'também', 'só', 'pelo', 'pela', 'até', 'isso', 'ela', 'entre', 'era', 'depois', 'sem', 'mesmo', 'aos', 'ter', 'seus', 'quem', 'nas', 'me', 'esse', 'eles', 'estão', 'você', 'tinha', 'foram', 'essa', 'num', 'nem', 'suas', 'meu', 'às', 'minha', 'numa', 'pelos', 'elas', 'havia', 'seja', 'qual', 'será', 'nós', 'tenho', 'lhe', 'deles', 'essas', 'esses', 'pelas', 'este', 'fosse', 'dele', 'tu', 'te'
];

const PRACTICE_WORDS_BY_LANG: Record<string, string[]> = {
    'en': COMMON_WORDS_EN,
    'es': COMMON_WORDS_ES,
    'fr': COMMON_WORDS_FR,
    'de': COMMON_WORDS_DE,
    'it': COMMON_WORDS_IT,
    'pt': COMMON_WORDS_PT,
};


const TYPING_TIPS = [
  "Focus on accuracy, not speed. Speed will naturally increase as your accuracy improves.",
  "Maintain a good posture. Sit up straight, keep your feet flat, and don't slouch.",
  "Use all your fingers, not just your index fingers. Proper hand positioning is key.",
  "Avoid looking at the keyboard. This will train your muscle memory.",
  "Practice consistently, even if it's just for 5-10 minutes a day.",
  "Take short breaks during long practice sessions to avoid fatigue.",
  "Use online typing tutors and games to make practice more fun.",
  "Press keys with a light touch to type faster and with less effort."
];

interface TypingTestProps {
  onOpenLoginDialog: () => void;
  onOpenSignupDialog: () => void;
  challenge: Challenge | null;
  onChallengeCompleted: () => void;
  triggerRefresh?: number;
  isOnline: boolean;
}

const TEST_DURATION_SECONDS = 60;
const ACCURACY_PENALTY_PER_BACKSPACE = 0.25;
const MAX_WPM_LIMIT = 300;


type WordWithKey = {
  word: string;
  key: string;
};

const Word = React.memo(function WordDisplay({
  word,
  wordIndex,
  isCurrent,
  status,
  userInputForWord,
  difficulty,
}: {
  word: string;
  wordIndex: number;
  isCurrent: boolean;
  status?: 'correct' | 'incorrect';
  userInputForWord: string;
  difficulty: Difficulty;
}) {

  const wordClasses = cn('p-1 rounded', {
      'word-correct': status === 'correct',
      'word-incorrect': status === 'incorrect',
      'word-current': isCurrent,
      'word-upcoming': !isCurrent && !status,
      'text-xl sm:text-2xl': difficulty === 'practice' || difficulty === 'beginner',
      'text-lg sm:text-xl': difficulty === 'intermediate',
      'text-base sm:text-lg': difficulty === 'expert',
  });

  if (status === 'correct' || status === 'incorrect' || !isCurrent) {
    return <span data-word-index={wordIndex} className={wordClasses}>{word}</span>;
  }

  // Current word styling
  return (
    <span data-word-index={wordIndex} className={wordClasses}>
      {word.split('').map((char, charIndex) => {
        let charStatus = 'upcoming';
        if (charIndex < userInputForWord.length) {
          charStatus = userInputForWord[charIndex] === char ? 'char-correct' : 'char-incorrect';
        }
        const isCursor = charIndex === userInputForWord.length;
        return (
          <span
            key={charIndex}
            className={cn({
              'text-muted-foreground': charStatus === 'upcoming',
              'char-correct': charStatus === 'char-correct',
              'char-incorrect': charStatus === 'char-incorrect',
              'cursor': isCursor,
            })}
          >
            {char}
          </span>
        );
      })}
      {/* Handle extra typed characters */}
      {userInputForWord.length > word.length && (
         <span className="char-incorrect">
           {userInputForWord.substring(word.length)}
         </span>
      )}
    </span>
  );
});
Word.displayName = 'Word';

const calculateComplexity = (text: string) => {
    if (!text) return 1.0;

    const weights = {
        uppercase: 0.15,      // Each uppercase letter
        number: 0.25,         // Each number
        symbol: 0.35,         // Symbols like $, %, &, etc.
        punctuation: 0.2,     // Common punctuation like " ' , . ; :
        uniqueWords: 0.005,   // For each unique word
        longWords: 0.1,       // For words longer than 7 characters
    };

    let complexityScore = 0;
    const words = text.split(/\s+/);
    const uniqueWords = new Set(words.map(w => w.toLowerCase()));

    // Character-level analysis
    for (const char of text) {
        if (/[A-Z]/.test(char)) complexityScore += weights.uppercase;
        else if (/[0-9]/.test(char)) complexityScore += weights.number;
        else if (/[!"#$%&'()*+,-./:;<=>?@[\\\]^_`{|}~]/.test(char)) {
            if (/[',.;:]/.test(char)) {
                complexityScore += weights.punctuation;
            } else {
                complexityScore += weights.symbol;
            }
        }
    }

    // Word-level analysis
    complexityScore += uniqueWords.size * weights.uniqueWords;
    words.forEach(word => {
        if (word.length > 7) complexityScore += weights.longWords;
    });

    // Normalize score and convert to a multiplier
    const normalizedScore = complexityScore / text.length;
    // Multiplier starts at 1.0 and goes up. Capped at 1.5 to prevent extreme values.
    const multiplier = 1.0 + (normalizedScore * 2); // The '2' is a scaling factor, adjustable
    return Math.min(Math.max(multiplier, 1.0), 1.5); // Ensure it's between 1.0 and 1.5
};

export default function TypingTest({ onOpenLoginDialog, onOpenSignupDialog, challenge, onChallengeCompleted, triggerRefresh, isOnline }: TypingTestProps) {
  const [words, setWords] = useState<WordWithKey[]>([]);
  const originalChallengeText = useRef<string>("");
  
  // State for practice mode (single word input)
  const [userInput, setUserInput] = useState<string>("");
  const [currentWordIndex, setCurrentWordIndex] = useState(0);
  const wordStatusMap = useRef(new Map<string, 'correct' | 'incorrect'>());
  const [correctedErrors, setCorrectedErrors] = useState(0);
  const previousInput = useRef("");

  // State for standard modes (full text input)
  const [fullInput, setFullInput] = useState("");

  const [timeRemaining, setTimeRemaining] = useState(TEST_DURATION_SECONDS);
  const [elapsedTime, setElapsedTime] = useState(0);

  const [testStarted, setTestStarted] = useState<boolean>(false);
  const [testFinished, setTestFinished] = useState<boolean>(false);
  const [testStartTime, setTestStartTime] = useState<number | null>(null);

  const [wpm, setWpm] = useState<number>(0);
  const [accuracy, setAccuracy] = useState<number>(100);
  const [score, setScore] = useState<number>(0);
  const [finalStats, setFinalStats] = useState<{ correct: number, incorrect: number, correctChars: number, incorrectChars: number, complexity: number } | null>(null);
  const [isCheating, setIsCheating] = useState(false);
  const [isShareCopied, setIsShareCopied] = useState(false);

  const [isLoadingText, setIsLoadingText] = useState<boolean>(false);
  const [isScoreboardOpen, setIsScoreboardOpen] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState<string>("en");
  const [selectedDifficulty, setSelectedDifficulty] = useState<Difficulty>('intermediate');
  const [typingTip, setTypingTip] = useState<string>('');

  const [isPostingScore, setIsPostingScore] = useState(false);
  const [postScoreDialogOpen, setPostScoreDialogOpen] = useState(false);
  const latestScoreData = useRef<NewScoreData | null>(null);

  const [canStartNewTest, setCanStartNewTest] = useState(false);
  const [newTestCountdown, setNewTestCountdown] = useState(5);

  const wordDisplayRef = useRef<HTMLDivElement>(null); // For word container
  const inputRef = useRef<HTMLInputElement>(null); // For standard mode focus
  const { currentUser, isGuest, guestName, guestAvatarUrl, isFirebaseConfigured } = useAuth();
  
  const isPracticeMode = selectedDifficulty === 'practice';
  const isChallengePractice = !!challenge;
  const isSubscribed = currentUser?.subscription?.status === 'active';
  const adsClientId = process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID;
  const adsSlotId = process.env.NEXT_PUBLIC_ADSENSE_AD_SLOT_ID;
  
  const resetTest = useCallback((isNewTest: boolean = false) => {
    setTestStarted(false);
    setTestFinished(false);
    setCurrentWordIndex(0);
    setUserInput("");
    setFullInput("");
    if (isNewTest) {
      originalChallengeText.current = "";
    }
    setWpm(0);
    setAccuracy(100);
    setScore(0);
    setFinalStats(null);
    setIsCheating(false);
    setIsShareCopied(false);
    setTimeRemaining(TEST_DURATION_SECONDS);
    setElapsedTime(0);
    setTestStartTime(null);
    wordStatusMap.current.clear();
    setPostScoreDialogOpen(false);
    latestScoreData.current = null;
    setCorrectedErrors(0);
    previousInput.current = "";
    setCanStartNewTest(false);
    setNewTestCountdown(5);


    if (isNewTest && challenge) {
      onChallengeCompleted();
    }
  }, [challenge, onChallengeCompleted]);
  
  const loadNewTest = useCallback(async (languageToLoad?: string, difficultyToLoad?: Difficulty) => {
    setIsLoadingText(true);
    resetTest(true);
    setWords([{ word: "Loading...", key: 'loading' }]);

    const lang = languageToLoad || selectedLanguage;
    const diff = difficultyToLoad || selectedDifficulty;
    setSelectedDifficulty(diff); // Ensure difficulty is set

    const focusCorrectElement = () => {
      setTimeout(() => {
        if (diff === 'practice') {
          if (wordDisplayRef.current) {
            wordDisplayRef.current.scrollTo({ top: 0, behavior: 'auto' });
            wordDisplayRef.current.focus();
          }
        } else {
          inputRef.current?.focus();
        }
      }, 100);
    };

    if (diff === 'practice') {
      const practiceWordList = PRACTICE_WORDS_BY_LANG[lang] || PRACTICE_WORDS_BY_LANG['en'];
      const practiceWords = [];
      for (let i = 0; i < 200; i++) {
        const randomIndex = Math.floor(Math.random() * practiceWordList.length);
        practiceWords.push(practiceWordList[randomIndex]);
      }
      const wordsWithKeys = practiceWords.map((word, index) => ({ word, key: `${index}-${word}` }));
      setWords(wordsWithKeys);
      setIsLoadingText(false);
      focusCorrectElement();
      return;
    }

    try {
        const result = await generateTypingText({ language: lang, difficulty: diff });
        if (!result.text || result.text.trim() === "") throw new Error("Received empty text from AI.");
        
        const cleanedWords = result.text.trim().split(/\s+/).filter(Boolean);
        const wordsWithKeys = cleanedWords.map((word, index) => ({ word, key: `${index}-${word}` }));
        setWords(wordsWithKeys);
        
        originalChallengeText.current = cleanedWords.join(' ');

    } catch (error) {
      console.error("Failed to load new text:", error);
      const errorMessage = [{ word: "Error: Could not load new text. Please check your connection and try again.", key: 'err' }];
      setWords(errorMessage);
    } finally {
      setIsLoadingText(false);
      focusCorrectElement();
    }
  }, [selectedLanguage, selectedDifficulty, resetTest]);

  useEffect(() => {
    // This effect now only runs if there is an incoming challenge
    const initChallenge = () => {
        if (challenge) {
            const challengeWords = challenge.text.trim().split(/\s+/).filter(Boolean);
            const wordsWithKeys = challengeWords.map((word, index) => ({ word, key: `${index}-${word}` }));
            setWords(wordsWithKeys);
            setSelectedDifficulty(challenge.difficulty);
            originalChallengeText.current = challengeWords.join(' ');
            setIsLoadingText(false);
            resetTest();
        } else {
            // Clear words if there is no challenge, so the user can select a difficulty
            setWords([]);
        }
    };
    initChallenge();
  }, [challenge, triggerRefresh]);


  useEffect(() => {
    let timerId: NodeJS.Timeout | undefined;
    if (testStarted && !testFinished && testStartTime) {
      timerId = setInterval(() => {
        const now = Date.now();
        const secondsPassed = (now - testStartTime) / 1000;
        
        if (isPracticeMode) {
          const timeLeft = TEST_DURATION_SECONDS - secondsPassed;
          setTimeRemaining(Math.max(0, timeLeft));
          if (timeLeft <= 0) {
            setTestFinished(true);
          }
          let correctChars = 0;
          words.slice(0, currentWordIndex).forEach((wordData) => {
            if (wordStatusMap.current.get(wordData.key) === 'correct') {
              correctChars += wordData.word.length + 1; // +1 for space
            }
          });
          const wpmValue = Math.round((correctChars / 5) / (secondsPassed / 60));
          setWpm(wpmValue > 0 ? wpmValue : 0);
        } else {
          setElapsedTime(secondsPassed);
        }
      }, 500);
    }
    return () => {
      if(timerId) clearInterval(timerId);
    };
  }, [testStarted, testFinished, testStartTime, isPracticeMode, words, currentWordIndex]);

  useEffect(() => {
    if (!testFinished || !testStartTime) return;

    const originalWords = originalChallengeText.current.split(/\s+/).filter(Boolean);
    if (originalWords.length === 0 && !isPracticeMode) {
        console.warn("Test finished with no words in the challenge. Cannot calculate score.");
        return;
    }

    let elapsedTimeSeconds = 0;
    let correctWords = 0;
    let incorrectWords = 0;
    let correctCharsForWPM = 0;
    
    if (isPracticeMode) {
        elapsedTimeSeconds = TEST_DURATION_SECONDS;
        const typedWords = words.slice(0, currentWordIndex);
        typedWords.forEach((wordWithKey) => {
            if (wordStatusMap.current.get(wordWithKey.key) === 'correct') {
                correctWords++;
                correctCharsForWPM += wordWithKey.word.length + 1;
            } else {
                incorrectWords++;
            }
        });

    } else { // Standard modes final calculation
        elapsedTimeSeconds = elapsedTime;
        const finalTypedWords = fullInput.trim().split(/\s+/).filter(Boolean);
        
        originalWords.forEach((targetWord, index) => {
            const typedWord = finalTypedWords[index];
            if (typedWord !== undefined) {
                if (typedWord === targetWord) {
                    correctWords++;
                    correctCharsForWPM += targetWord.length + 1;
                } else {
                    incorrectWords++;
                }
            } else {
                incorrectWords++;
            }
        });
        
        if (finalTypedWords.length > originalWords.length) {
            incorrectWords += finalTypedWords.length - originalWords.length;
        }
    }
    
    const elapsedTimeMinutes = Math.max(elapsedTimeSeconds / 60, 1 / 60); 
    
    const finalWpm = Math.floor(Math.max(0, (correctCharsForWPM / 5) / elapsedTimeMinutes));
    const totalWordsForAccuracy = isPracticeMode ? correctWords + incorrectWords : originalWords.length;
    const baseAccuracy = totalWordsForAccuracy > 0 ? (correctWords / totalWordsForAccuracy) * 100 : 0;
    
    // Apply penalty for corrected errors (backspaces)
    const penalty = correctedErrors * ACCURACY_PENALTY_PER_BACKSPACE;
    const finalAccuracy = Math.max(0, Math.round(baseAccuracy - penalty));

    const complexityMultiplier = isPracticeMode || isChallengePractice ? 1.0 : calculateComplexity(originalChallengeText.current);
    const finalScore = Math.floor((finalWpm * (finalAccuracy / 100)) * complexityMultiplier * 100);

    setWpm(finalWpm);
    setAccuracy(finalAccuracy);
    setScore(finalScore);
    setFinalStats({ correct: correctWords, incorrect: incorrectWords, correctChars: correctCharsForWPM, incorrectChars: 0, complexity: complexityMultiplier });
    
    // Anti-cheat check
    if (finalWpm > MAX_WPM_LIMIT) {
        setIsCheating(true);
        // Don't save score if cheating is detected
    } else if (!isChallengePractice) {
        const currentUserPhotoUrl = currentUser?.photoURL || guestAvatarUrl || null;
        const scoreData: NewScoreData = {
          wpm: finalWpm,
          accuracy: finalAccuracy,
          score: finalScore,
          uncorrectedErrors: incorrectWords, 
          correctedErrors: correctedErrors,
          timeTaken: `${Math.round(elapsedTimeSeconds)}s`,
          challengeWordCount: originalWords.length,
          challengeText: originalChallengeText.current,
          difficulty: selectedDifficulty,
          complexityMultiplier: complexityMultiplier,
          userPhotoUrl: currentUserPhotoUrl,
        };
        
        if (currentUser) {
            addOnlineScore(scoreData, currentUser);
        } else {
            addLocalScore(scoreData, guestName || "Anonymous");
        }
  
        if (currentUser && isFirebaseConfigured && selectedDifficulty === 'expert') {
          const checkOnlineScore = async () => {
            const oldHighscore = await getOnlineHighscoreForUser(currentUser.uid);
            if (finalScore > (oldHighscore?.score || 0)) {
                latestScoreData.current = scoreData;
                setPostScoreDialogOpen(true);
            }
          };
          checkOnlineScore();
        }
    }
    
    if (challenge) {
      onChallengeCompleted();
    }
  }, [testFinished, testStartTime, elapsedTime, currentWordIndex, words, fullInput, isPracticeMode, isChallengePractice, selectedDifficulty, currentUser, guestName, guestAvatarUrl, isFirebaseConfigured, onChallengeCompleted, challenge, correctedErrors]);

  const handlePostScore = async () => {
    if (!latestScoreData.current || !currentUser) return;
    setIsPostingScore(true);
    await addOnlineScore(latestScoreData.current, currentUser);
    setIsPostingScore(false);
    setPostScoreDialogOpen(false);
  };


  useEffect(() => {
    if (testFinished) {
      const randomTip = TYPING_TIPS[Math.floor(Math.random() * TYPING_TIPS.length)];
      setTypingTip(randomTip);
    }
  }, [testFinished]);

  useEffect(() => {
    if (isPracticeMode && wordDisplayRef.current) {
        const currentWordElement = wordDisplayRef.current.querySelector(`[data-word-index='${currentWordIndex}']`) as HTMLElement;
        if (currentWordElement) {
            currentWordElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
    }
  }, [currentWordIndex, isPracticeMode]);
  

  useEffect(() => {
    // Only add the listener if the test is finished and the delay is over.
    if (!testFinished || !canStartNewTest) return;
  
    const handleKeyPress = (event: KeyboardEvent) => {
      // Check if the event target is an input field, if so, do nothing.
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        loadNewTest(selectedLanguage, selectedDifficulty);
      }
    };
  
    window.addEventListener('keydown', handleKeyPress);
  
    // This is the cleanup function.
    return () => {
      window.removeEventListener('keydown', handleKeyPress);
    };
  }, [testFinished, canStartNewTest, loadNewTest, selectedLanguage, selectedDifficulty]);

  useEffect(() => {
    // This effect handles the 5-second delay after a test finishes.
    if (testFinished) {
      setCanStartNewTest(false); // Ensure it's false initially
      setNewTestCountdown(5);
      
      const countdownInterval = setInterval(() => {
          setNewTestCountdown(prev => prev - 1);
      }, 1000);

      const enableTimeout = setTimeout(() => {
        setCanStartNewTest(true);
        clearInterval(countdownInterval);
      }, 5000);

      return () => {
          clearTimeout(enableTimeout);
          clearInterval(countdownInterval);
      };
    }
  }, [testFinished]);
  
  const handlePracticeKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (testFinished || isLoadingText || words[0]?.word.startsWith("Error:") || currentWordIndex >= words.length) return;
    
    if (!testStarted) {
        setTestStarted(true);
        setTestStartTime(Date.now());
    }

    if (event.key === ' ') {
        event.preventDefault();
        const wordToProcess = userInput.trim();
        if (wordToProcess !== '') {
          const currentWord = words[currentWordIndex].word;
          const currentWordKey = words[currentWordIndex].key;
          const isCorrect = wordToProcess === currentWord;
          wordStatusMap.current.set(currentWordKey, isCorrect ? 'correct' : 'incorrect');
          
          setCurrentWordIndex(prev => prev + 1);
          setUserInput("");
        }
    } else if (event.key === 'Backspace') {
        event.preventDefault();
        if (userInput.length > 0) {
            setCorrectedErrors(prev => prev + 1);
        }
        setUserInput(prev => prev.slice(0, -1));
    } else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
        event.preventDefault();
        setUserInput(prev => prev + event.key);
    }
  };

  const handleStandardInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (testFinished || isLoadingText || words[0]?.word.startsWith("Error:")) return;
    const value = e.target.value;

    let startTime = testStartTime;
    if (!testStarted && value.length > 0) {
      setTestStarted(true);
      const now = Date.now();
      setTestStartTime(now);
      startTime = now;
    }

    if (value.length < previousInput.current.length) {
        setCorrectedErrors(prev => prev + (previousInput.current.length - value.length));
    }
    previousInput.current = value;

    if (startTime) {
      const typedWordsArray = value.trim().split(/\s+/).filter(Boolean);
      const originalWords = originalChallengeText.current.split(/\s+/).filter(Boolean);

      let correctWordCount = 0;
      let correctCharCountForWPM = 0;

      typedWordsArray.forEach((typedWord, index) => {
        if (index < originalWords.length && typedWord === originalWords[index]) {
          correctWordCount++;
          correctCharCountForWPM += originalWords[index].length + 1;
        }
      });
      
      const currentElapsedTimeSeconds = (Date.now() - startTime) / 1000;
      if (currentElapsedTimeSeconds > 0) {
        const netWpm = (correctCharCountForWPM / 5) / (currentElapsedTimeSeconds / 60);
        setWpm(Math.round(netWpm > 0 ? netWpm : 0));
      }
      
      const totalTypedWords = typedWordsArray.length;
      if (totalTypedWords > 0) {
        const liveAccuracy = Math.round((correctWordCount / totalTypedWords) * 100);
        setAccuracy(liveAccuracy);
      } else {
        setAccuracy(100);
      }
    }
      
    setFullInput(value);
      
    if (value === originalChallengeText.current) {
      setTestFinished(true);
      return;
    }
  };

  const handleShareScore = async () => {
    if (!testFinished) return;
    const shareText = `I just scored ${score} points with ${wpm} WPM and ${accuracy}% accuracy on TypeDash! Can you beat my score?`;
    const shareUrl = window.location.href;

    const shareData = {
        title: 'My TypeDash Score!',
        text: shareText,
        url: shareUrl,
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(`${shareText}\n${shareUrl}`);
        setIsShareCopied(true);
        setTimeout(() => setIsShareCopied(false), 2000);
      }
    } catch (err: any) {
      // Don't show an error if the user cancels the share dialog
      if (err.name === 'AbortError') {
        console.log('Share was cancelled by the user.');
        return;
      }
      console.error('Error sharing score:', err);
      // Fallback for other errors or if sharing fails.
      try {
            await navigator.clipboard.writeText(`${shareText}\n${shareUrl}`);
            setIsShareCopied(true);
            setTimeout(() => setIsShareCopied(false), 2000);
      } catch (copyErr) {
        console.error('Error copying to clipboard after share failed:', copyErr);
      }
    }
  };


  const handleDifficultyChange = (newDifficulty: Difficulty) => {
    setSelectedDifficulty(newDifficulty);
    try {
      localStorage.setItem("typedash-difficulty", newDifficulty);
    } catch (e) { console.warn("Could not save difficulty to localStorage", e); }
    loadNewTest(selectedLanguage, newDifficulty);
  };

  const handleLanguageChange = (newLanguage: string) => {
    setSelectedLanguage(newLanguage);
    if(words.length > 0) { // Only auto-load if a test is already present
      loadNewTest(newLanguage, selectedDifficulty);
    }
  };
  
  const handleTryAgain = () => {
    resetTest();
    const currentWords = [...words];
    setWords([]); // Force re-render
    setTimeout(() => {
        setWords(currentWords);
        if (isPracticeMode) {
          wordDisplayRef.current?.focus();
        } else {
          inputRef.current?.focus();
        }
    }, 0);
  };

  const timeDisplayValue = (isPracticeMode && !isChallengePractice) ? timeRemaining : elapsedTime;
  const minutes = String(Math.floor(timeDisplayValue / 60)).padStart(2, '0');
  const seconds = String(Math.floor(timeDisplayValue % 60)).padStart(2, '0');

  const typedWords = fullInput.split(' ');
  const standardCurrentWordIndex = typedWords.length - 1;

  useEffect(() => {
    if (isPracticeMode || !wordDisplayRef.current) return;

    const currentWordElement = wordDisplayRef.current.querySelector<HTMLElement>(`[data-word-index='${standardCurrentWordIndex}']`);
    
    if (currentWordElement) {
         currentWordElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [standardCurrentWordIndex, isPracticeMode, fullInput]);

  return (
    <>
      <Card className="w-full shadow-xl">
        <CardHeader>
          <div className="flex flex-col sm:flex-row justify-between items-center gap-2">
            <div className="flex flex-col items-center sm:items-start">
              <CardTitle className="text-center text-2xl sm:text-3xl md:text-4xl font-headline text-primary">Typing Challenge</CardTitle>
              {!isLoadingText && !words[0]?.word.startsWith("Error:") && !testFinished && words.length > 0 && (
                <p className="text-sm text-muted-foreground mt-1">
                  {isChallengePractice ? `${words.length} words (Practice - No Saving)` : `${words.length} words`}
                </p>
              )}
            </div>
            <div className="flex gap-2 w-full sm:w-auto">
              <Select value={selectedLanguage} onValueChange={handleLanguageChange} disabled={isChallengePractice}>
                <SelectTrigger className="w-full sm:w-[130px] text-xs sm:text-sm" aria-label="Select language">
                  <Languages className="h-4 w-4 mr-2 text-muted-foreground" />
                  <SelectValue placeholder="Language" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="en">English</SelectItem>
                  <SelectItem value="es">Español</SelectItem>
                  <SelectItem value="fr">Français</SelectItem>
                  <SelectItem value="it">Italiano</SelectItem>
                  <SelectItem value="de">Deutsch</SelectItem>
                  <SelectItem value="pt">Português</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-2 sm:space-y-3">
          <div className="grid grid-cols-3 gap-2 sm:gap-4 text-center">
            <div className="rounded-lg border bg-card p-3 shadow">
              <p className="text-sm font-medium text-muted-foreground">WPM</p>
              <p className="text-xl sm:text-2xl md:text-3xl font-bold text-accent">{wpm}</p>
            </div>
            <div className="rounded-lg border bg-card p-3 shadow">
              <p className="text-sm font-medium text-muted-foreground">Accuracy</p>
              <p className="text-xl sm:text-2xl md:text-3xl font-bold text-accent">{accuracy}%</p>
            </div>
            <div className="rounded-lg border bg-card p-3 shadow">
              <p className="text-sm font-medium text-muted-foreground">Time</p>
              <p className="text-xl sm:text-2xl md:text-3xl font-bold text-accent flex items-center justify-center">
                <TimerIcon className="h-5 w-5 mr-1 sm:h-6 sm:w-6" />
                {minutes}:{seconds}
              </p>
            </div>
          </div>

          {!testFinished ? (
            words.length === 0 || isLoadingText ? (
                <div className={cn(
                    "flex flex-col items-center justify-center leading-relaxed p-2 sm:p-3 border rounded-md bg-input",
                    "h-[160px] sm:h-[180px] landscape:h-[120px]"
                )}>
                  {isLoadingText ? (
                     <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  ) : (
                    <div className="flex flex-col items-center gap-4">
                        <p className="text-lg font-semibold text-muted-foreground">Choose a difficulty to begin</p>
                        <div className="flex flex-wrap justify-center gap-2">
                           <Button onClick={() => loadNewTest(selectedLanguage, 'practice')} variant="outline">Practice</Button>
                           <Button onClick={() => loadNewTest(selectedLanguage, 'beginner')} variant="outline">Beginner</Button>
                           <Button onClick={() => loadNewTest(selectedLanguage, 'intermediate')} variant="outline">Intermediate</Button>
                           <Button onClick={() => loadNewTest(selectedLanguage, 'expert')} variant="outline">Expert</Button>
                        </div>
                    </div>
                  )}
                </div>
            ) : isPracticeMode && !isChallengePractice ? (
              <>
                <div
                  ref={wordDisplayRef}
                  tabIndex={0}
                  onKeyDown={handlePracticeKeyDown}
                  className={cn(
                    "flex flex-wrap items-center justify-center leading-relaxed p-2 sm:p-3 border rounded-md bg-input font-mono select-none cursor-text",
                    "h-[160px] sm:h-[180px] landscape:h-[120px]",
                    "overflow-y-auto outline-none focus:ring-2 focus:ring-ring",
                    words[0]?.word.startsWith("Error:") && "text-muted-foreground"
                  )}
                >
                  {words[0]?.word.startsWith("Error:") ? (
                      <span className="text-destructive">{words[0].word}</span>
                  ) : (
                    words.map((wordWithKey, index) => (
                      <React.Fragment key={wordWithKey.key}>
                        <Word
                          word={wordWithKey.word}
                          wordIndex={index}
                          isCurrent={index === currentWordIndex}
                          userInputForWord={userInput}
                          status={wordStatusMap.current.get(wordWithKey.key)}
                          difficulty={selectedDifficulty}
                        />
                        {' '}
                      </React.Fragment>
                    ))
                  )}
                </div>
                 <div className="flex justify-center items-center gap-4 mt-2">
                    <Button
                      onClick={() => {
                        loadNewTest(selectedLanguage, selectedDifficulty);
                        if (wordDisplayRef.current) {
                          wordDisplayRef.current.scrollTo({ top: 0, behavior: 'auto' });
                        }
                      }}
                      variant="outline"
                      size="sm"
                      disabled={isLoadingText}
                      className="text-primary border-primary hover:bg-primary/10"
                    >
                      {isLoadingText ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCcw className="mr-2 h-4 w-4" />}
                      New Words
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground text-center pt-2">
                    <WifiOff className="inline-block h-3 w-3 mr-1" /> Practice mode is available offline.
                  </p>
              </>
            ) : (
              // UI for Standard Modes (and Challenge Practice)
              <>
                <div 
                  ref={wordDisplayRef}
                  onClick={() => inputRef.current?.focus()}
                  className={cn(
                    "flex flex-wrap items-center leading-relaxed p-2 sm:p-3 border rounded-md bg-input font-mono select-none cursor-text",
                    "h-[160px] sm:h-[180px] landscape:h-[120px]",
                    "overflow-y-auto outline-none",
                    words[0]?.word.startsWith("Error:") && "text-muted-foreground"
                  )}
                >
                    {words[0]?.word.startsWith("Error:") ? (
                        <span className="text-destructive">{words.map(w => w.word).join(' ')}</span>
                    ) : (
                       words.map((wordData, index) => {
                          const isCurrent = index === standardCurrentWordIndex;
                          let status;
                          if (index < standardCurrentWordIndex) {
                            status = typedWords[index] === wordData.word ? 'correct' : 'incorrect';
                          }
                          return (
                            <React.Fragment key={wordData.key}>
                              <Word
                                word={wordData.word}
                                wordIndex={index}
                                isCurrent={isCurrent}
                                status={status}
                                userInputForWord={isCurrent ? typedWords[standardCurrentWordIndex] : ''}
                                difficulty={selectedDifficulty}
                              />
                              {' '}
                            </React.Fragment>
                          )
                       })
                    )}
                </div>
                <Input
                  ref={inputRef}
                  type="text"
                  value={fullInput}
                  onChange={handleStandardInputChange}
                  disabled={isLoadingText || words[0]?.word.startsWith("Error:") || testFinished}
                  className="w-full font-mono text-lg"
                  placeholder={!testStarted ? 'Start typing here...' : ''}
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="off"
                  spellCheck="false"
                />
                 <div className="flex justify-center items-center gap-4 mt-4">
                    <Button
                      onClick={handleTryAgain}
                      variant="outline"
                      size="sm"
                      className="text-primary border-primary hover:bg-primary/10"
                    >
                      <RefreshCcw className="mr-2 h-4 w-4" />
                      Retry
                    </Button>
                    <Button
                      onClick={() => loadNewTest(selectedLanguage, selectedDifficulty)}
                      variant="outline"
                      size="sm"
                      disabled={isLoadingText}
                    >
                      {isLoadingText ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <SkipForward className="mr-2 h-4 w-4" />}
                      Skip
                    </Button>
                </div>
              </>
            )
          ) : (
            <Card className="text-center p-3 sm:p-4 bg-green-500/10 dark:bg-green-800/20 border-green-500/50 rounded-lg shadow-md">
                <CardHeader className="p-0 mb-1 sm:mb-2">
                    <CardTitle className="text-lg sm:text-xl text-primary">
                        {isCheating ? 'Cheating Detected' : 'Test Completed!'}
                    </CardTitle>
                </CardHeader>
                <CardContent className="mt-2 space-y-3 text-xs sm:text-sm">
                    {isCheating ? (
                        <div className="flex flex-col items-center justify-center space-y-3 py-4">
                            <Ban className="h-12 w-12 text-destructive" />
                            <p className="text-base font-semibold text-destructive">
                                Nice try, cheater!
                            </p>
                            <p className="text-sm text-muted-foreground">
                                This app is for fair use. Your score was not saved.
                            </p>
                        </div>
                    ) : (
                      <>
                        <div className="text-center">
                            <p className="text-sm text-muted-foreground">Words Per Minute</p>
                            <p className="text-4xl font-bold text-primary drop-shadow-sm">{wpm}</p>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-2 sm:gap-x-4 gap-y-0.5 text-left mx-auto max-w-xs text-xs md:text-sm">
                          <div><span className="font-semibold">Score:</span> <span className="text-primary float-right">{score.toLocaleString()}</span></div>
                          <div><span className="font-semibold">Accuracy:</span> <span className="text-primary float-right">{accuracy}%</span></div>
                           {finalStats?.complexity && finalStats.complexity > 1 && (
                            <div><span className="font-semibold">Complexity Bonus:</span> <span className="text-accent float-right">x{finalStats.complexity.toFixed(2)}</span></div>
                          )}
                          <div><span className="font-semibold">Correct words:</span> <span className="text-green-600 dark:text-green-400 float-right">{finalStats?.correct ?? 0}</span></div>
                          <div><span className="font-semibold">Incorrect words:</span> <span className="text-destructive float-right">{finalStats?.incorrect ?? 0}</span></div>
                        </div>
                        
                        {adsClientId && adsSlotId && selectedDifficulty !== 'practice' && !isSubscribed && (
                            <AdBanner
                                data-ad-client={adsClientId}
                                data-ad-slot={adsSlotId}
                            />
                        )}

                        <div className="mt-4 flex flex-col sm:flex-row justify-center items-center gap-2 sm:gap-3">
                          {!isChallengePractice && (
                            <>
                            <Button onClick={() => setIsScoreboardOpen(true)} variant="outline" size="sm" className="text-primary border-primary hover:bg-primary/10 w-full sm:w-auto">
                              <Trophy className="mr-1.5 h-4 w-4" /> View Leaderboards
                            </Button>
                             <Button onClick={handleShareScore} variant="outline" size="sm" className="bg-accent/10 border-accent/20 w-full sm:w-auto">
                               {isShareCopied ? <Check className="mr-2 h-4 w-4" /> : <Share2 className="mr-2 h-4 w-4" />}
                               {isShareCopied ? "Copied!" : "Share Score"}
                            </Button>
                            </>
                          )}
                        </div>
                      </>
                    )}
                    <div className="flex items-center justify-center gap-3 pt-4 border-t border-border/50">
                        <Button onClick={handleTryAgain} variant="outline" size="lg" disabled={!canStartNewTest}>
                            <RefreshCcw className="mr-2 h-5 w-5" />
                            Try Again
                        </Button>
                        <Button 
                          onClick={() => loadNewTest(selectedLanguage, selectedDifficulty)} 
                          variant="default" 
                          size="lg" 
                          className="bg-primary hover:bg-primary/90 relative"
                          disabled={isLoadingText || !canStartNewTest}
                        >
                            {!canStartNewTest && (
                                <div 
                                    className="absolute inset-0 bg-primary/50" 
                                    style={{ width: `${(1 - newTestCountdown / 5) * 100}%` }}
                                />
                            )}
                            <span className="relative z-10 flex items-center">
                                {isLoadingText ? (
                                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                                ) : (
                                    <RefreshCcw className="mr-2 h-5 w-5" />
                                )}
                                {canStartNewTest ? 'New Test' : `Next in ${newTestCountdown}`}
                            </span>
                        </Button>
                    </div>
                     <p className="text-xs text-muted-foreground pt-4">
                        Press <kbd>Spacebar</kbd> or <kbd>Enter</kbd> to start the next test.
                    </p>
                    {!isCheating && typingTip && (
                        <div className="flex flex-col items-center gap-2 text-center text-sm text-muted-foreground mt-4 pt-4 border-t border-border/50">
                            <div className="flex items-center gap-2">
                                <Lightbulb className="h-5 w-5 text-yellow-400" />
                                <p className="font-semibold">Typing Tip:</p>
                            </div>
                            <p className="px-2">{typingTip}</p>
                        </div>
                    )}
                </CardContent>
            </Card>
          )}
        </CardContent>
      </Card>
      <ScoreboardDialog 
        isOpen={isScoreboardOpen} 
        onOpenChange={setIsScoreboardOpen} 
        onStartPractice={(text, difficulty) => {
          onChallengeCompleted();
          setChallenge({ text, difficulty });
          setIsScoreboardOpen(false);
        }}
        isOnline={isOnline}
      />
      <AlertDialog open={postScoreDialogOpen} onOpenChange={setPostScoreDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>New Personal Best!</AlertDialogTitle>
            <AlertDialogDescription>
              You've set a new high score on Expert difficulty. This will be updated on the global leaderboard. All test results are automatically saved to your personal score history.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPostingScore} onClick={() => setPostScoreDialogOpen(false)}>OK</AlertDialogCancel>
            <AlertDialogAction onClick={handlePostScore} disabled={isPostingScore}>
              {isPostingScore ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <UploadCloud className="mr-2 h-4 w-4" />}
              Post to Leaderboard
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
