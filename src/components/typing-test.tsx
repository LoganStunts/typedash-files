"use client";

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RefreshCcw, SkipForward, Loader2, TimerIcon, Trophy, Languages, Share2, Lightbulb, TestTube2, Repeat } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { generateTypingText } from "@/ai/flows/generate-typing-text-flow";
import { useAuth } from "@/context/AuthContext";
import { addLocalScore, addOnlineScore } from "@/services/scoreService";
import type { NewScoreData, Difficulty } from "@/types";
import ScoreboardDialog from "./ScoreboardDialog";
import { PREFETCHED_CHALLENGE_CACHE, PREFETCHED_CHALLENGE_URL } from '@/lib/pwa-constants';

interface TypingTestProps {
  onOpenLoginDialog: () => void;
  onOpenSignupDialog: () => void;
  practiceChallenge: string | null;
  onPracticeTestCompleted: () => void;
}

interface CharStatus {
  char: string;
  status: 'upcoming' | 'correct' | 'incorrect' | 'current';
}

const LOADING_TEXT_PLACEHOLDER = "Loading new text...";
const ERROR_TEXT_PLACEHOLDER = "Error: Could not load text. Click Skip or Reset to try again.";

const typingTips = [
  "Keep your wrists straight and fingers curved over the keys.",
  "Use all your fingers, not just your index fingers. Each finger has its designated keys.",
  "Practice regularly, even if it's just for 10-15 minutes a day. Consistency is key.",
  "Focus on accuracy first. Speed will naturally increase as your accuracy improves.",
  "Try not to look at the keyboard while typing. This helps build muscle memory.",
  "Take short breaks during long typing sessions to avoid fatigue and strain.",
  "Maintain good posture: sit up straight, feet flat on the floor, and elbows at a 90-degree angle.",
  "Use online typing tutors and games to make practice more engaging.",
  "Learn common keyboard shortcuts for your operating system and favorite apps to boost overall productivity.",
  "The home row (ASDF JKL;) is your anchor. Always return your fingers there.",
  "Stretch your fingers, wrists, and shoulders occasionally, especially during long sessions.",
  "Minimize unnecessary hand and finger movements to type more efficiently.",
  "Listen to the rhythm of your typing. Aim for a steady, consistent pace rather than bursts of speed.",
  "Warm up your fingers with some light typing exercises before starting a speed test or long document.",
  "Customize your workspace for comfort. An ergonomic keyboard and mouse can make a big difference.",
  "Don't get discouraged by mistakes. Everyone makes them. Learn and move on!",
  "Challenge yourself with different types of texts: prose, code, or even random characters.",
  "Pay attention to punctuation and capitalization. They are part of accurate typing.",
  "The 'Shift' key should be pressed with the pinky finger of the opposite hand from the letter being capitalized.",
  "Practice typing words or phrases that you frequently misspell or find difficult."
];

const encouragingPhrases = [
  "Practice makes progress.",
  "Consistency is key.",
  "Every keystroke counts.",
  "Focus on accuracy, speed will follow.",
  "You've got this!",
  "Keep up the great work!",
  "One test at a time.",
  "Don't forget to breathe!",
];

// Word lists for Practice Mode
const COMMON_WORDS = [
  'the', 'be', 'to', 'of', 'and', 'a', 'in', 'that', 'have', 'I', 'it', 'for', 'not', 'on', 'with', 'he', 'as', 'you', 'do', 'at',
  'this', 'but', 'his', 'by', 'from', 'they', 'we', 'say', 'her', 'she', 'or', 'an', 'will', 'my', 'one', 'all', 'would', 'there',
  'their', 'what', 'so', 'up', 'out', 'if', 'about', 'who', 'get', 'which', 'go', 'me', 'when', 'make', 'can', 'like', 'time',
  'no', 'just', 'him', 'know', 'take', 'person', 'into', 'year', 'your', 'good', 'some', 'could', 'them', 'see', 'other', 'than',
  'then', 'now', 'look', 'only', 'come', 'its', 'over', 'think', 'also', 'back', 'after', 'use', 'two', 'how', 'our', 'work',
  'first', 'well', 'way', 'even', 'new', 'want', 'because', 'any', 'these', 'give', 'day', 'most', 'us'
];

const CHALLENGE_WORDS = [
  'understanding', 'being', 'levels', 'though', 'thought', 'popular', 'examine', 'quantum', 'balance', 'journey', 'knowledge',
  'science', 'philosophy', 'adventure', 'development', 'community', 'experience', 'technology', 'structure', 'character',
  'important', 'different', 'question', 'business', 'government', 'process', 'system', 'believe', 'however', 'another'
];

// Generates text for practice mode by shuffling word lists.
const generatePracticeText = () => {
  const targetLength = 300; // Approximate character length for the test
  let text = '';
  // Create shuffled copies of the word lists for variety
  const shuffledCommon = [...COMMON_WORDS].sort(() => 0.5 - Math.random());
  const shuffledChallenge = [...CHALLENGE_WORDS].sort(() => 0.5 - Math.random());
  
  let commonIndex = 0;
  let challengeIndex = 0;

  while (text.length < targetLength) {
    // Add 4 common words, then 1 challenge word, to create a mixed-difficulty practice text
    for (let i = 0; i < 4 && commonIndex < shuffledCommon.length; i++) {
      text += shuffledCommon[commonIndex++] + ' ';
    }
    if (challengeIndex < shuffledChallenge.length) {
      text += shuffledChallenge[challengeIndex++] + ' ';
    }
    // If we run out of words, reset indices to continue building the text to the target length
    if (commonIndex >= shuffledCommon.length) commonIndex = 0;
    if (challengeIndex >= shuffledChallenge.length) challengeIndex = 0;
  }
  
  return text.trim(); // Remove any trailing space
};


// Memoized character component to prevent unnecessary re-renders of the entire text.
const Character = React.memo(function Character({ char, status }: { char: string; status: CharStatus['status'] }) {
  return (
    <span
      className={cn(
        {
          'char-correct': status === 'correct',
          'char-incorrect': status === 'incorrect' && char !== ' ',
          'char-space-incorrect': status === 'incorrect' && char === ' ',
          'char-current': status === 'current',
          'char-upcoming': status === 'upcoming',
        },
        'transition-colors duration-100 ease-in-out'
      )}
      data-is-current={status === 'current' ? 'true' : undefined}
    >
      {char}
    </span>
  );
});

const TYPEDASH_DIFFICULTY_KEY = "typedash-difficulty";

export default function TypingTest({ onOpenLoginDialog, onOpenSignupDialog, practiceChallenge, onPracticeTestCompleted }: TypingTestProps) {
  const [currentTextToType, setCurrentTextToType] = useState<string>("");
  const [userInput, setUserInput] = useState<string>("");
  const [startTime, setStartTime] = useState<number | null>(null);
  const [testStarted, setTestStarted] = useState<boolean>(false);
  const [testFinished, setTestFinished] = useState<boolean>(false);
  const [wpm, setWpm] = useState<number>(0);
  const [accuracy, setAccuracy] = useState<number>(100);
  const [score, setScore] = useState<number>(0);
  const [renderedChars, setRenderedChars] = useState<CharStatus[]>([]);
  const [isLoadingText, setIsLoadingText] = useState<boolean>(true);
  const [uncorrectedErrors, setUncorrectedErrors] = useState<number>(0); 
  const [correctedErrorCount, setCorrectedErrorCount] = useState<number>(0); 
  const [timerDisplay, setTimerDisplay] = useState<string>("00:00");
  const [challengeWordCount, setChallengeWordCount] = useState<number>(0);
  const [isScoreboardOpen, setIsScoreboardOpen] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState<string>("en");
  const [selectedDifficulty, setSelectedDifficulty] = useState<Difficulty>('intermediate');
  const [currentTip, setCurrentTip] = useState<string>("");
  const [encouragingPhrase, setEncouragingPhrase] = useState<string>("");
  
  const inputRef = useRef<HTMLInputElement>(null);
  const scrollableTextContainerRef = useRef<HTMLDivElement>(null); 
  const { currentUser, isGuest, guestName, guestAvatarUrl, isFirebaseConfigured } = useAuth();

  const isErrorPlaceholder = currentTextToType === ERROR_TEXT_PLACEHOLDER || currentTextToType === "";

  useEffect(() => {
    const savedDifficulty = localStorage.getItem(TYPEDASH_DIFFICULTY_KEY) as Difficulty | null;
    if (savedDifficulty && ['beginner', 'intermediate', 'expert', 'practice'].includes(savedDifficulty)) {
      setSelectedDifficulty(savedDifficulty);
    }
  }, []);

  const calculateWordCount = (text: string): number => {
    return text.split(/\s+/).filter(Boolean).length;
  };

  const prepareRenderedChars = (text: string, currentInput: string = "") => {
    if (!text) return [];
    const chars = text.split("").map((char, index) => {
      let status: CharStatus['status'] = 'upcoming';
      if (index < currentInput.length) {
        status = currentInput[index] === char ? 'correct' : 'incorrect';
      } else if (index === currentInput.length) {
        status = 'current';
      }
      return { char, status };
    });
    if (currentInput.length === 0 && chars.length > 0 && !isErrorPlaceholder && chars[0].status !== 'current') {
       chars[0].status = 'current';
    }
    return chars;
  };
  

  const resetCommonStates = () => {
    setUserInput("");
    setStartTime(null);
    setTestStarted(false);
    setTestFinished(false);
    setWpm(0);
    setAccuracy(100);
    setScore(0);
    setUncorrectedErrors(0);
    setCorrectedErrorCount(0);
    setTimerDisplay("00:00");
    setCurrentTip(""); // Clear the tip on reset
  }

  const resetCurrentAttempt = useCallback(() => {
    resetCommonStates();
    setEncouragingPhrase(""); // Don't show a stale phrase
    setRenderedChars(prepareRenderedChars(currentTextToType, ""));
    if (inputRef.current) {
      inputRef.current.disabled = false;
      inputRef.current.focus();
    }
  }, [currentTextToType]);


  const loadNewTest = useCallback(async (languageToLoad?: string, difficultyToLoad?: Difficulty) => {
    // If we were in practice mode, this call signifies we're done with it.
    if (practiceChallenge) {
      onPracticeTestCompleted();
    }
    
    const lang = languageToLoad || selectedLanguage;
    let diff = difficultyToLoad || selectedDifficulty; // diff can be updated from cache
    setIsLoadingText(true);
    resetCommonStates();
    const randomPhrase = encouragingPhrases[Math.floor(Math.random() * encouragingPhrases.length)];
    setEncouragingPhrase(randomPhrase);
    setRenderedChars(LOADING_TEXT_PLACEHOLDER.split("").map(char => ({ char, status: 'upcoming' })));
    setCurrentTextToType(LOADING_TEXT_PLACEHOLDER); 
    setChallengeWordCount(0);

    // If practice mode, generate text locally and bypass AI/cache logic
    if (diff === 'practice') {
        const newText = generatePracticeText();
        setCurrentTextToType(newText);
        setRenderedChars(prepareRenderedChars(newText, ""));
        setChallengeWordCount(calculateWordCount(newText));
        setIsLoadingText(false);
        if (inputRef.current) {
            inputRef.current.disabled = false;
            inputRef.current.focus();
        }
        return; // Exit here, don't call AI
    }

    // Check for a prefetched challenge first (for AI-generated difficulties)
    try {
      if ('caches' in window) {
        const cache = await caches.open(PREFETCHED_CHALLENGE_CACHE);
        const cachedResponse = await cache.match(PREFETCHED_CHALLENGE_URL);
        if (cachedResponse) {
          console.log("Found a prefetched challenge in cache. Using it.");
          const data = await cachedResponse.json();
          setCurrentTextToType(data.text);
          setRenderedChars(prepareRenderedChars(data.text, ""));
          setChallengeWordCount(calculateWordCount(data.text));
          
          if (data.difficulty) {
            setSelectedDifficulty(data.difficulty);
            diff = data.difficulty;
            localStorage.setItem(TYPEDASH_DIFFICULTY_KEY, data.difficulty);
          }
          
          await cache.delete(PREFETCHED_CHALLENGE_URL);
          setIsLoadingText(false);
          if (inputRef.current) {
             inputRef.current.disabled = false; 
             inputRef.current.focus();
          }
          return; // Exit after using cached data
        }
      }
    } catch (error) {
        console.warn("Could not read from prefetched challenge cache. Fetching new text normally.", error);
    }
    
    // If no cached text, fetch from AI as usual
    try {
      const result = await generateTypingText({ language: lang, difficulty: diff });
      const newText = result.text;
      if (!newText || newText.trim() === "") {
        throw new Error("Received empty text from AI.");
      }
      setCurrentTextToType(newText);
      setRenderedChars(prepareRenderedChars(newText, ""));
      setChallengeWordCount(calculateWordCount(newText));
    } catch (error) {
      console.error("Failed to load new text:", error);
      setCurrentTextToType(ERROR_TEXT_PLACEHOLDER);
      setRenderedChars(ERROR_TEXT_PLACEHOLDER.split("").map(char => ({ char, status: 'upcoming' })));
      setChallengeWordCount(0);
    } finally {
      setIsLoadingText(false);
      if (inputRef.current) {
         inputRef.current.disabled = false; 
         inputRef.current.focus();
      }
    }
  }, [selectedLanguage, selectedDifficulty, practiceChallenge, onPracticeTestCompleted]);

  // Effect to handle switching to/from practice mode and initial load
  useEffect(() => {
    if (practiceChallenge) {
      // A practice challenge is active. Set it up.
      resetCommonStates();
      setCurrentTextToType(practiceChallenge);
      setRenderedChars(prepareRenderedChars(practiceChallenge));
      setChallengeWordCount(calculateWordCount(practiceChallenge));
      setIsLoadingText(false);
      if (inputRef.current) {
        inputRef.current.disabled = false;
        inputRef.current.focus();
      }
    } else {
      // On initial mount when there's no practice challenge, load a test.
      // This condition ensures it only runs when the component is first created.
      if (currentTextToType === "") {
         loadNewTest();
      }
    }
  // We only want this effect to re-run if the practiceChallenge prop changes,
  // or on the initial load which is handled by the `loadNewTest` dependency.
  }, [practiceChallenge, loadNewTest]);

  // Effect for Timer Display
  useEffect(() => {
    let intervalId: NodeJS.Timeout | undefined;
    if (testStarted && !testFinished && startTime) {
      intervalId = setInterval(() => {
        const currentTime = Date.now();
        const elapsedTimeInSeconds = (currentTime - startTime) / 1000;
        const minutes = Math.floor(elapsedTimeInSeconds / 60);
        const seconds = Math.floor(elapsedTimeInSeconds % 60);
        setTimerDisplay(`${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`);
      }, 1000);
    }
    return () => clearInterval(intervalId);
  }, [testStarted, testFinished, startTime]);

  // Effect for Live Stats Calculation (WPM, Accuracy) - runs on every input change for responsiveness
  useEffect(() => {
    if (!testStarted || testFinished || !startTime) return;

    let currentUncorrectedErrors = 0;
    for (let i = 0; i < userInput.length; i++) {
      if (currentTextToType && userInput[i] !== currentTextToType[i]) {
        currentUncorrectedErrors++;
      }
    }
    setUncorrectedErrors(currentUncorrectedErrors);

    const correctChars = userInput.length - currentUncorrectedErrors;
    if (userInput.length > 0) {
      const currentAccuracy = Math.round((correctChars / userInput.length) * 100);
      setAccuracy(currentAccuracy);
    } else {
      setAccuracy(100);
    }

    // WPM Calculation
    const currentTime = Date.now();
    const elapsedTimeInSeconds = (currentTime - startTime) / 1000;
    const elapsedTimeInMinutes = elapsedTimeInSeconds / 60;

    if (elapsedTimeInMinutes > 0) {
      // WPM is calculated based on correct characters typed
      const currentWpm = Math.round((correctChars / 5) / elapsedTimeInMinutes);
      setWpm(currentWpm >= 0 ? currentWpm : 0);
    } else {
      setWpm(0);
    }
  }, [userInput, currentTextToType, testStarted, testFinished, startTime]);

  // Effect for Scrolling the current character into view
  useEffect(() => {
    if (scrollableTextContainerRef.current) {
      const container = scrollableTextContainerRef.current;
      const currentCharElement = container.querySelector<HTMLElement>('span[data-is-current="true"]');
      if (currentCharElement) {
        currentCharElement.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
          inline: 'nearest',
        });
      }
    }
  }, [userInput]); // Trigger scroll on every input change for smoothness

  // Handle key presses after test completion
  useEffect(() => {
    if (!testFinished) return;
    const handlePostTestKeydown = (event: globalThis.KeyboardEvent) => {
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            loadNewTest();
        }
    };
    window.addEventListener('keydown', handlePostTestKeydown);
    return () => {
        window.removeEventListener('keydown', handlePostTestKeydown);
    };
  }, [testFinished, loadNewTest]);


  const handleInputChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    if (testFinished || isLoadingText || isErrorPlaceholder) return;

    const newValue = event.target.value;

    // Prevent user from typing more characters than the challenge text
    if (newValue.length > currentTextToType.length) return;

    if (!testStarted && newValue.length > 0) {
      setTestStarted(true);
      setStartTime(Date.now());
    }
    
    if (testStarted && newValue.length < userInput.length) { 
      const deletedCharIndex = newValue.length; 
      if (userInput[deletedCharIndex] !== currentTextToType[deletedCharIndex]) {
        setCorrectedErrorCount((prev) => prev + 1);
      }
    }

    if (testStarted && newValue.length === 0) {
        resetCommonStates(); 
        setRenderedChars(prepareRenderedChars(currentTextToType, "")); 
        return; 
    }


    setUserInput(newValue);
    setRenderedChars(prepareRenderedChars(currentTextToType, newValue));

    if (newValue.length === currentTextToType.length && !isErrorPlaceholder) {
      setTestFinished(true);
      setEncouragingPhrase("");
      const finalTime = Date.now();
      let finalWpm = 0;
      let finalAccuracy = 100;
      let finalScore = 0;

      if (startTime) {
        const elapsedTimeInSeconds = (finalTime - startTime) / 1000;
        const elapsedTimeInMinutes = elapsedTimeInSeconds / 60;
        
        const correctChars = newValue.length - uncorrectedErrors;
        if (elapsedTimeInMinutes > 0) {
          finalWpm = Math.round((correctChars / 5) / elapsedTimeInMinutes);
          setWpm(finalWpm > 0 ? finalWpm : 0);
        }
        if (newValue.length > 0) {
          finalAccuracy = Math.round((correctChars / newValue.length) * 100);
          setAccuracy(finalAccuracy);
        }
      }
      
      const baseScore = (finalWpm > 0 ? finalWpm : 0) * (finalAccuracy / 100);
      
      let difficultyMultiplier = 1.0;
      if (selectedDifficulty === 'intermediate') {
        difficultyMultiplier = 1.15;
      } else if (selectedDifficulty === 'expert') {
        difficultyMultiplier = 1.3;
      } else if (selectedDifficulty === 'practice') {
        difficultyMultiplier = 1.0; // Practice mode has no multiplier
      }

      // Small penalty for each corrected error (backspace). 0.25% reduction per correction.
      const correctionPenalty = correctedErrorCount * 0.0025;
      const penaltyMultiplier = Math.max(0, 1 - correctionPenalty); // Ensures score doesn't become negative

      finalScore = Math.round(baseScore * difficultyMultiplier * penaltyMultiplier);
      setScore(finalScore);

      const currentUserPhotoUrl = currentUser?.photoURL || guestAvatarUrl || null;
      const scoreData: NewScoreData = {
        wpm: finalWpm > 0 ? finalWpm : 0,
        accuracy: finalAccuracy,
        score: finalScore,
        uncorrectedErrors: uncorrectedErrors,
        correctedErrors: correctedErrorCount,
        timeTaken: timerDisplay,
        challengeWordCount: challengeWordCount,
        challengeText: currentTextToType,
        difficulty: selectedDifficulty,
        userPhotoUrl: currentUserPhotoUrl,
      };
      
      const currentUserNameForDisplay = currentUser?.displayName || guestName || "Anonymous";
      try {
        await addLocalScore(scoreData, currentUserNameForDisplay);
      } catch (error) {
        console.error("Failed to save score locally from TypingTest:", error);
      }

      // Only 'expert' scores from random (non-practice) challenges go to the online leaderboard.
      if (currentUser && isFirebaseConfigured && selectedDifficulty === 'expert' && !practiceChallenge) {
        try {
          await addOnlineScore(scoreData, currentUser);
        } catch (error) {
          console.error("Failed to save score online from TypingTest:", error);
        }
      }
      
      const randomIndex = Math.floor(Math.random() * typingTips.length);
      setCurrentTip(typingTips[randomIndex]);
    }
  };

  const handleLanguageChange = (newLanguage: string) => {
    setSelectedLanguage(newLanguage);
    loadNewTest(newLanguage, selectedDifficulty);
  };
  
  const handleDifficultyChange = (newDifficulty: Difficulty) => {
    setSelectedDifficulty(newDifficulty);
    localStorage.setItem(TYPEDASH_DIFFICULTY_KEY, newDifficulty);
    loadNewTest(selectedLanguage, newDifficulty);
  };

  const handleShareScore = async () => {
    const shareText = `I just scored ${score} points (${wpm} WPM at ${accuracy}% accuracy) on TypeDash! Try to beat my score at ${window.location.href}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'My TypeDash Score',
          text: shareText,
        });
      } catch (error) {
        console.error('Error sharing score:', error);
      }
    } else {
      console.warn("Share API not supported in this browser.");
    }
  };
  
  return (
    <>
    <Card className="w-full shadow-xl">
      <CardHeader>
        <div className="flex flex-col sm:flex-row justify-between items-center gap-2">
            <CardTitle className="text-center text-2xl sm:text-3xl md:text-4xl font-headline text-primary">Typing Challenge</CardTitle>
            <div className="flex gap-2 w-full sm:w-auto">
              <Select value={selectedDifficulty} onValueChange={(value) => handleDifficultyChange(value as Difficulty)} disabled={!!practiceChallenge}>
                <SelectTrigger className="w-full sm:w-[140px] text-xs sm:text-sm" aria-label="Select difficulty">
                  <SelectValue placeholder="Difficulty" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="practice">Practice</SelectItem>
                  <SelectItem value="beginner">Beginner</SelectItem>
                  <SelectItem value="intermediate">Intermediate</SelectItem>
                  <SelectItem value="expert">Expert</SelectItem>
                </SelectContent>
              </Select>
              <Select value={selectedLanguage} onValueChange={handleLanguageChange} disabled={!!practiceChallenge || selectedDifficulty === 'practice'}>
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
              {timerDisplay}
            </p>
          </div>
        </div>
        
        {!!practiceChallenge && !testFinished && (
            <div className="text-center -mt-1 mb-1 md:mb-2 md:text-sm text-xs text-blue-600 dark:text-blue-400 p-2 bg-blue-50 dark:bg-blue-900/40 rounded-md">
                <p className='flex items-center justify-center'>
                    <TestTube2 className="h-4 w-4 mr-2"/>
                    <strong>Practice Mode:</strong> Retrying a specific challenge.
                </p>
            </div>
        )}

        {selectedDifficulty === 'practice' && !testFinished && !practiceChallenge && (
           <div className="text-center -mt-1 mb-1 md:mb-2 md:text-sm text-xs text-green-600 dark:text-green-400 p-2 bg-green-50 dark:bg-green-900/40 rounded-md">
                <p className='flex items-center justify-center'>
                    <Repeat className="h-4 w-4 mr-2"/>
                    <strong>Practice Mode:</strong> Repeating common words to build muscle memory.
                </p>
            </div>
        )}

        {!isLoadingText && !isErrorPlaceholder && challengeWordCount > 0 && !practiceChallenge && (
          <div className="text-center -mt-1 mb-1 md:mb-2 md:text-sm text-xs text-muted-foreground">
            <p>
              Challenge Length: {challengeWordCount} words
            </p>
          </div>
        )}


        {!testFinished ? (
          <>
            <div
              ref={scrollableTextContainerRef}
              className={cn(
                "leading-relaxed p-2 sm:p-3 border rounded-md bg-input font-mono select-none",
                "text-lg h-[200px] sm:text-xl sm:h-[240px] md:text-2xl md:h-[280px] lg:text-3xl lg:h-[320px]",
                "overflow-y-auto", 
                (isLoadingText || isErrorPlaceholder) && "flex items-center justify-center text-muted-foreground"
              )}
              onClick={() => !(isLoadingText || isErrorPlaceholder) && inputRef.current?.focus()}
              role="textbox"
              aria-readonly="true"
              tabIndex={-1}
            >
              {isLoadingText ? (
                <span className="animate-pulse">{LOADING_TEXT_PLACEHOLDER}</span>
              ) : isErrorPlaceholder ? (
                <span>{ERROR_TEXT_PLACEHOLDER}</span>
              ) : renderedChars.length > 0 ? (
                renderedChars.map(({ char, status }, index) => (
                   <Character
                    key={index}
                    char={char}
                    status={status}
                  />
                ))
              ) : (
                <span className="text-muted-foreground">No text loaded. Check console for errors.</span> 
              )}
            </div>
            <Input
              ref={inputRef}
              type="text"
              value={userInput}
              onChange={handleInputChange}
              placeholder={isLoadingText ? "Loading..." : (isErrorPlaceholder ? "Cannot type, error in text." : "Start typing here...")}
              className="w-full text-lg sm:text-xl md:text-2xl lg:text-3xl p-2 text-center border-2 focus:border-primary"
              disabled={testFinished || isLoadingText || isErrorPlaceholder}
              autoFocus
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck="false"
            />
          </>
        ) : (
          <Card className="text-center p-3 sm:p-4 bg-green-50 dark:bg-green-900/50 border-green-500/50 rounded-lg shadow-md">
            <CardHeader className="p-0 mb-1 sm:mb-2">
              <CardTitle className="text-lg sm:text-xl text-green-700 dark:text-green-300">Test Completed!</CardTitle>
            </CardHeader>
            <CardContent className="mt-2 space-y-3 text-xs sm:text-sm">
                <div className="text-center">
                    <p className="text-sm text-muted-foreground">Words Per Minute</p>
                    <p className="text-4xl font-bold text-primary drop-shadow-sm">{wpm}</p>
                </div>
              {currentTip && (
                <div className="mb-3 pt-2 text-sm sm:text-base text-muted-foreground text-left border-t border-green-500/20 pb-3">
                  <p className="flex items-start">
                    <Lightbulb className="h-5 w-5 mr-2 mt-0.5 flex-shrink-0 text-yellow-500" />
                    <span><strong>Typing Tip:</strong> {currentTip}</span>
                  </p>
                </div>
              )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-2 sm:gap-x-4 gap-y-0.5 text-left mx-auto max-w-xs text-xs md:text-sm">
                    <div><span className="font-semibold">Score:</span> <span className="text-primary float-right">{score}</span></div>
                    <div><span className="font-semibold">Accuracy:</span> <span className="text-primary float-right">{accuracy}%</span></div>
                    <div><span className="font-semibold">Time:</span> <span className="text-muted-foreground float-right">{timerDisplay}</span></div>
                    <div><span className="font-semibold">Words:</span> <span className="text-muted-foreground float-right">{challengeWordCount}</span></div>
                    <div><span className="font-semibold">Uncorrected Errors:</span> <span className="text-destructive float-right">{uncorrectedErrors}</span></div>
                    <div><span className="font-semibold">Corrected Errors:</span> <span className="text-amber-600 dark:text-amber-400 float-right">{correctedErrorCount}</span></div>
                </div>

              {selectedDifficulty !== 'expert' && !practiceChallenge && (
                <div className="mt-3 p-2 text-xs sm:text-sm text-center bg-blue-50 dark:bg-blue-900/40 border border-blue-200 dark:border-blue-700 rounded-md">
                  <p className="font-semibold text-primary">Ready for a real challenge?</p>
                  <p className="text-muted-foreground mt-1">
                    Scores from 'Expert' difficulty are posted to the online leaderboards. Give it a try!
                  </p>
                </div>
              )}
               {!!practiceChallenge && (
                <div className="mt-3 p-2 text-xs sm:text-sm text-center bg-blue-50 dark:bg-blue-900/40 border border-blue-200 dark:border-blue-700 rounded-md">
                  <p className="font-semibold text-primary">Practice Complete!</p>
                  <p className="text-muted-foreground mt-1">
                    Online leaderboards only accept scores from random 'Expert' challenges.
                  </p>
                </div>
              )}
              
              <div className="mt-4 flex flex-col sm:flex-row justify-center items-center gap-2 sm:gap-3">
                  <Button 
                    onClick={() => setIsScoreboardOpen(true)} 
                    variant="outline"
                    size="sm" 
                    className="text-primary border-primary hover:bg-primary/10 w-full sm:w-auto"
                  >
                    <Trophy className="mr-1.5 h-4 w-4" /> View Leaderboards
                  </Button>
                  <Button 
                    onClick={handleShareScore} 
                    variant="outline" 
                    size="sm"
                    className="w-full sm:w-auto"
                  >
                    <Share2 className="mr-1.5 h-4 w-4" /> Share Score
                  </Button>
              </div>

              {isGuest && (
                <p className="text-xs text-muted-foreground">
                  Playing as {guestName || "Guest"}. Scores saved locally.{" "}
                  <Button onClick={onOpenSignupDialog} variant="link" className="p-0 h-auto text-xs ml-1 inline-flex items-center">
                    Sign up
                  </Button> or {" "}
                  <Button onClick={onOpenLoginDialog} variant="link" className="p-0 h-auto text-xs ml-1 inline-flex items-center">
                    Log in
                  </Button>
                  {" "}to join the online leaderboard!
                </p>
              )}
               {!isGuest && !currentUser && isFirebaseConfigured && ( 
                 <p className="text-xs text-muted-foreground">
                  <Button onClick={onOpenLoginDialog} variant="link" className="p-0 h-auto text-xs inline-flex items-center">Log in</Button> or {" "}
                  <Button onClick={onOpenSignupDialog} variant="link" className="p-0 h-auto text-xs ml-1 inline-flex items-center">Sign up</Button> to save to online leaderboards!
                </p>
              )}
            </CardContent>
          </Card>
        )}

        <div className="flex flex-col sm:flex-row justify-center gap-2 sm:gap-3">
          {testFinished ? (
            <>
              <Button 
                onClick={() => loadNewTest()} 
                variant="default" 
                size="sm" 
                className="bg-primary hover:bg-primary/90 flex-grow sm:flex-grow-0 text-xs sm:text-sm" 
                disabled={isLoadingText}
              >
                {isLoadingText ? <Loader2 className="mr-1.5 h-4 w-4 sm:mr-2 sm:h-5 sm:w-5 animate-spin" /> : <SkipForward className="mr-1.5 h-4 w-4 sm:mr-2 sm:h-5 sm:w-5" />}
                Next Challenge
              </Button>
            </>
          ) : (
            <>
              <Button 
                onClick={resetCurrentAttempt} 
                variant="default" 
                size="sm" 
                className="bg-primary hover:bg-primary/90 flex-grow sm:flex-grow-0 text-xs sm:text-sm" 
                disabled={isLoadingText && !isErrorPlaceholder}
              >
                {(isLoadingText && currentTextToType === LOADING_TEXT_PLACEHOLDER && !isErrorPlaceholder) ? <Loader2 className="mr-1.5 h-4 w-4 sm:mr-2 sm:h-5 sm:w-5 animate-spin" /> : <RefreshCcw className="mr-1.5 h-4 w-4 sm:mr-2 sm:h-5 sm:w-5" />} 
                Reset
              </Button>
              <Button 
                onClick={() => loadNewTest()} 
                variant="outline" 
                size="sm" 
                className="text-primary border-primary hover:bg-primary/10 flex-grow sm:flex-grow-0 text-xs sm:text-sm" 
                disabled={isLoadingText}
              >
                {isLoadingText && currentTextToType !== ERROR_TEXT_PLACEHOLDER ? <Loader2 className="mr-1.5 h-4 w-4 sm:mr-2 sm:h-5 sm:w-5 animate-spin" /> : <SkipForward className="mr-1.5 h-4 w-4 sm:mr-2 sm:h-5 sm:w-5" />}
                Skip
              </Button>
            </>
          )}
        </div>
        {!testFinished && (
            <div className="text-center text-sm text-muted-foreground pt-2 space-y-1">
                {encouragingPhrase && <p>Tip: {encouragingPhrase}</p>}
                <p>
                    Press <kbd>Enter</kbd> after a test for the next challenge.
                </p>
            </div>
        )}
      </CardContent>
    </Card>
    <ScoreboardDialog 
      isOpen={isScoreboardOpen} 
      onOpenChange={setIsScoreboardOpen} 
      onStartPractice={(text) => {
        setPracticeChallenge(text);
        setIsScoreboardOpen(false);
      }}
    />
    </>
  );
}
