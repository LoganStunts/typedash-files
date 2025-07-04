
"use client";

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RefreshCcw, Loader2, TimerIcon, Trophy, Languages, Share2, Lightbulb } from "lucide-react";
import { Input } from "@/components/ui/input";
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

interface TypingTestProps {
  onOpenLoginDialog: () => void;
  onOpenSignupDialog: () => void;
  practiceChallenge: string | null;
  onPracticeTestCompleted: () => void;
}

const TEST_DURATION_SECONDS = 60;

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
];

const PRACTICE_WORD_POOL = [
  'the', 'be', 'to', 'of', 'and', 'a', 'in', 'that', 'have', 'I', 'it', 'for', 'not', 'on', 'with', 'he', 'as', 'you', 'do', 'at',
  'this', 'but', 'his', 'by', 'from', 'they', 'we', 'say', 'her', 'she', 'or', 'an', 'will', 'my', 'one', 'all', 'would', 'there',
  'their', 'what', 'so', 'up', 'out', 'if', 'about', 'who', 'get', 'which', 'go', 'me', 'when', 'make', 'can', 'like', 'time',
  'no', 'just', 'him', 'know', 'take', 'person', 'into', 'year', 'your', 'good', 'some', 'could', 'them', 'see', 'other', 'than',
  'then', 'now', 'look', 'only', 'come', 'its', 'over', 'think', 'also', 'back', 'after', 'use', 'two', 'how', 'our', 'work',
  'first', 'well', 'way', 'even', 'new', 'want', 'because', 'any', 'these', 'give', 'day', 'most', 'us', 'people', 'may', 'water',
  'long', 'little', 'very', 'after', 'words', 'called', 'just', 'where', 'most', 'know', 'get', 'through', 'much', 'before', 'go',
  'good', 'man', 'right', 'old', 'mean', 'part', 'live', 'great', 'same', 'tell', 'boy', 'follow', 'came', 'want', 'show', 'around',
  'form', 'three', 'small', 'set', 'put', 'end', 'does', 'another', 'well', 'large', 'must', 'big', 'even', 'such', 'because',
  'turn', 'here', 'why', 'ask', 'went', 'men', 'read', 'need', 'land', 'different', 'home', 'us', 'move', 'try', 'kind', 'hand',
  'picture', 'again', 'change', 'off', 'play', 'spell', 'air', 'away', 'animal', 'house', 'point', 'page', 'letter', 'mother',
  'answer', 'found', 'study', 'still', 'learn', 'should', 'America', 'world', 'high', 'every', 'near', 'add', 'food', 'between',
  'own', 'below', 'country', 'plant', 'last', 'school', 'father', 'keep', 'tree', 'never', 'start', 'city', 'earth', 'eye', 'light',
  'thought', 'head', 'under', 'story', 'saw', 'left', 'don\'t', 'few', 'while', 'along', 'might', 'close', 'something', 'seem',
  'next', 'hard', 'open', 'example', 'begin', 'life', 'always', 'those', 'both', 'paper', 'together', 'got', 'group', 'often',
  'run', 'important', 'until', 'children', 'side', 'feet', 'car', 'mile', 'night', 'walk', 'white', 'sea', 'began', 'grow',
  'took', 'river', 'four', 'carry', 'state', 'once', 'book', 'hear', 'stop', 'without', 'second', 'late', 'miss', 'idea',
  'enough', 'eat', 'face', 'watch', 'far', 'Indian', 'real', 'almost', 'let', 'above', 'girl', 'sometimes', 'mountain',
  'cut', 'young', 'talk', 'soon', 'list', 'song', 'being', 'leave', 'family', 'it\'s'
];

const generatePracticeWords = (count: number = 250): string[] => {
  const words = [];
  for (let i = 0; i < count; i++) {
    words.push(PRACTICE_WORD_POOL[Math.floor(Math.random() * PRACTICE_WORD_POOL.length)]);
  }
  return words;
};

// Use a Map with the word's index as the key to handle duplicate words correctly.
let wordStatusMap = new Map<number, 'correct' | 'incorrect'>();

const Word = React.memo(function WordDisplay({ 
  word, 
  wordIndex, 
  currentWordIndex, 
  userInput, 
  isPracticeMode 
}: { 
  word: string; 
  wordIndex: number; 
  currentWordIndex: number;
  userInput: string; 
  isPracticeMode: boolean; 
}) {
  const isCurrent = wordIndex === currentWordIndex;
  const status = wordStatusMap.get(wordIndex);

  // "Follow-along" style for the current word in practice mode
  if (isCurrent && isPracticeMode) {
    const wordChars = word.split('');
    const typedChars = userInput.split('');
    return (
      <span className="mx-1" data-word-index={wordIndex} data-is-current={true}>
        {wordChars.map((char, index) => {
          let charStatusClass = "text-muted-foreground"; // Untyped character
          const isCursorPosition = index === typedChars.length;
          
          if (index < typedChars.length) {
            charStatusClass = typedChars[index] === char ? "text-primary" : "text-destructive bg-destructive/20 rounded";
          }
          
          return (
            <span key={index} className={cn(charStatusClass, isCursorPosition && "border-l-2 border-primary animate-blink-caret")}>
              {char}
            </span>
          );
        })}
        {typedChars.length > wordChars.length && (
          <>
            <span className="text-destructive bg-destructive/20 rounded">
              {userInput.substring(wordChars.length)}
            </span>
            <span className="border-l-2 border-primary animate-blink-caret">&nbsp;</span>
          </>
        )}
      </span>
    );
  }

  // Styling for all other words (completed, upcoming, or current in standard mode)
  return (
    <span
      data-word-index={wordIndex}
      data-is-current={isCurrent}
      className={cn(
        'mx-1 transition-colors duration-150',
        {
          'word-current': isCurrent && !isPracticeMode, // Simple underline for standard mode
          'word-correct': status === 'correct',
          'word-incorrect': status === 'incorrect',
          'word-upcoming': !status && !isCurrent,
        }
      )}
    >
      {word}
    </span>
  );
});
Word.displayName = 'Word';


export default function TypingTest({ onOpenLoginDialog, onOpenSignupDialog, practiceChallenge, onPracticeTestCompleted }: TypingTestProps) {
  const [words, setWords] = useState<string[]>([]);
  const [userInput, setUserInput] = useState<string>("");
  const [currentWordIndex, setCurrentWordIndex] = useState(0);

  const [timeRemaining, setTimeRemaining] = useState(TEST_DURATION_SECONDS);
  const [testStarted, setTestStarted] = useState<boolean>(false);
  const [testFinished, setTestFinished] = useState<boolean>(false);
  const [testStartTime, setTestStartTime] = useState<number | null>(null);

  const [wpm, setWpm] = useState<number>(0);
  const [accuracy, setAccuracy] = useState<number>(100);
  const [score, setScore] = useState<number>(0);
  const [finalStats, setFinalStats] = useState<{ correct: number, incorrect: number, correctChars: number, incorrectChars: number } | null>(null);

  const [isLoadingText, setIsLoadingText] = useState<boolean>(true);
  const [isScoreboardOpen, setIsScoreboardOpen] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState<string>("en");
  const [selectedDifficulty, setSelectedDifficulty] = useState<Difficulty>('intermediate');
  const [currentTip, setCurrentTip] = useState<string>("");
  
  const mainContainerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const { currentUser, isGuest, guestName, guestAvatarUrl, isFirebaseConfigured } = useAuth();
  
  const isErrorState = words.length > 0 && words[0].startsWith("Error:");
  const isPracticeMode = selectedDifficulty === 'practice';

  const resetTest = useCallback((isNewTest: boolean = false) => {
    setTestStarted(false);
    setTestFinished(false);
    setCurrentWordIndex(0);
    setUserInput("");
    setWpm(0);
    setAccuracy(100);
    setScore(0);
    setFinalStats(null);
    setTimeRemaining(TEST_DURATION_SECONDS);
    setTestStartTime(null);
    setCurrentTip("");
    wordStatusMap.clear();
    
    if (isNewTest && practiceChallenge) {
      onPracticeTestCompleted();
    }
    
    if (selectedDifficulty === 'practice') {
        mainContainerRef.current?.focus();
    } else {
        inputRef.current?.focus();
    }
  }, [practiceChallenge, onPracticeTestCompleted, selectedDifficulty]);

  const loadNewTest = useCallback(async (languageToLoad?: string, difficultyToLoad?: Difficulty) => {
    setIsLoadingText(true);
    resetTest(true);
    setWords(["Loading..."]);
    
    const lang = languageToLoad || selectedLanguage;
    const diff = difficultyToLoad || selectedDifficulty;

    let newWords: string[] = [];
    try {
      if (diff === 'practice') {
        newWords = generatePracticeWords();
      } else {
        const result = await generateTypingText({ language: lang, difficulty: diff });
        if (!result.text || result.text.trim() === "") throw new Error("Received empty text from AI.");
        newWords = result.text.split(/\s+/).filter(Boolean);
      }
      setWords(newWords);
    } catch (error) {
      console.error("Failed to load new text:", error);
      setWords(["Error:", "Could", "not", "load", "text.", "Click", "Reset."]);
    } finally {
      setIsLoadingText(false);
      // Focus the correct input method after loading
       if (diff === 'practice') {
        mainContainerRef.current?.focus();
      } else {
        inputRef.current?.focus();
      }
    }
  }, [selectedLanguage, selectedDifficulty, resetTest]);

  useEffect(() => {
    let initialDifficulty: Difficulty = 'intermediate';
    try {
        const savedDifficulty = localStorage.getItem("typedash-difficulty") as Difficulty | null;
        if (savedDifficulty && ['beginner', 'intermediate', 'expert', 'practice'].includes(savedDifficulty)) {
            initialDifficulty = savedDifficulty;
        }
    } catch (e) { console.warn("Could not read difficulty from localStorage", e); }
    
    if (practiceChallenge) {
      const practiceWords = practiceChallenge.split(/\s+/).filter(Boolean);
      setWords(practiceWords);
      setSelectedDifficulty('practice');
      setIsLoadingText(false);
      resetTest();
    } else {
      setSelectedDifficulty(initialDifficulty);
      loadNewTest(selectedLanguage, initialDifficulty);
    }
  }, [practiceChallenge, resetTest, selectedLanguage]);


  useEffect(() => {
    let timerId: NodeJS.Timeout | undefined;
    if (testStarted && testStartTime) {
      timerId = setInterval(() => {
        const elapsedTimeSeconds = (Date.now() - testStartTime) / 1000;
        if (elapsedTimeSeconds >= TEST_DURATION_SECONDS) {
          setTimeRemaining(0);
          setTestFinished(true);
          setTestStarted(false);
          clearInterval(timerId);
        } else {
          setTimeRemaining(TEST_DURATION_SECONDS - Math.floor(elapsedTimeSeconds));
        }
      }, 500);
    }
    return () => clearInterval(timerId);
  }, [testStarted, testStartTime]);

  useEffect(() => {
    if (!testFinished) return;

    const elapsedTimeMs = testStartTime ? (Date.now() - testStartTime) : (TEST_DURATION_SECONDS * 1000);
    const elapsedTimeMinutes = Math.max(elapsedTimeMs / 1000 / 60, 1 / 60);

    let correctChars = 0;
    let incorrectChars = 0;
    let correctWords = 0;
    let incorrectWords = 0;

    for(let i = 0; i < currentWordIndex; i++) {
        const word = words[i];
        const status = wordStatusMap.get(i);
        if (status === 'correct') {
            correctWords++;
            correctChars += word.length + 1; // +1 for space
        } else if (status === 'incorrect') {
            incorrectWords++;
            incorrectChars += word.length + 1;
        }
    }
    
    const finalWpm = Math.floor((correctChars / 5) / elapsedTimeMinutes);
    const finalAccuracy = (correctWords + incorrectWords > 0) ? Math.floor((correctWords / (correctWords + incorrectWords)) * 100) : 100;
    const finalScore = Math.floor(Math.max(0, finalWpm) * (finalAccuracy / 100));

    setWpm(Math.max(0, finalWpm));
    setAccuracy(finalAccuracy);
    setScore(finalScore);
    setFinalStats({ correct: correctWords, incorrect: incorrectWords, correctChars, incorrectChars });
    
    const currentUserPhotoUrl = currentUser?.photoURL || guestAvatarUrl || null;
    const scoreData: NewScoreData = {
      wpm: Math.max(0, finalWpm),
      accuracy: finalAccuracy,
      score: finalScore,
      uncorrectedErrors: incorrectWords, 
      correctedErrors: 0,
      timeTaken: `${TEST_DURATION_SECONDS}s`,
      challengeWordCount: correctWords + incorrectWords,
      challengeText: words.slice(0, currentWordIndex).join(' '),
      difficulty: selectedDifficulty,
      userPhotoUrl: currentUserPhotoUrl,
    };

    addLocalScore(scoreData, currentUser?.displayName || guestName || "Anonymous");
    if (currentUser && isFirebaseConfigured && !isPracticeMode && !practiceChallenge) {
        addOnlineScore(scoreData, currentUser);
    }
    setCurrentTip(typingTips[Math.floor(Math.random() * typingTips.length)]);

  }, [testFinished, testStartTime, currentWordIndex, words, currentUser, guestName, guestAvatarUrl, isFirebaseConfigured, selectedDifficulty, isPracticeMode, practiceChallenge]);


  useEffect(() => {
    if (mainContainerRef.current) {
      const currentWordElement = mainContainerRef.current.querySelector<HTMLElement>(`span[data-word-index="${currentWordIndex}"]`);
      if (currentWordElement) {
        currentWordElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  }, [currentWordIndex]);

  useEffect(() => {
    if (!testFinished) return;

    const handleEnterPress = (event: KeyboardEvent) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        loadNewTest(selectedLanguage, selectedDifficulty);
      }
    };

    window.addEventListener('keydown', handleEnterPress);

    return () => {
      window.removeEventListener('keydown', handleEnterPress);
    };
  }, [testFinished, loadNewTest, selectedLanguage, selectedDifficulty]);


  const processWord = () => {
    if (userInput.trim() === "" && isPracticeMode) return; // Prevent empty space submission in practice mode

    const currentWord = words[currentWordIndex];
    const isCorrect = userInput.trim() === currentWord;
    wordStatusMap.set(currentWordIndex, isCorrect ? 'correct' : 'incorrect');

    setCurrentWordIndex(prev => prev + 1);
    setUserInput("");
  }
  
  const handlePracticeKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (testFinished || isLoadingText || isErrorState || currentWordIndex >= words.length) return;

    if (!testStarted && timeRemaining > 0) {
      setTestStarted(true);
      setTestStartTime(Date.now());
    }
    
    if (event.key === ' ') {
      event.preventDefault();
      processWord();
      return;
    }

    if (event.key === 'Backspace') {
      event.preventDefault();
      setUserInput(prev => prev.slice(0, -1));
      return;
    }

    if (event.key.length === 1 && !event.ctrlKey && !event.metaKey) {
      event.preventDefault();
      setUserInput(prev => prev + event.key);
    }
  };

  const handleStandardKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (testFinished || isLoadingText || isErrorState || currentWordIndex >= words.length) return;

    if (!testStarted && timeRemaining > 0) {
      setTestStarted(true);
      setTestStartTime(Date.now());
    }

    if (event.key === ' ') {
        event.preventDefault();
        processWord();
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
    loadNewTest(newLanguage, selectedDifficulty);
  };
  
  const handleShareScore = async () => {
    const shareText = `I just scored ${score} points (${wpm} WPM at ${accuracy}% accuracy) on TypeDash! Try to beat my score at ${window.location.href}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: 'My TypeDash Score', text: shareText });
      } catch (error) { console.error('Error sharing score:', error); }
    } else {
      console.warn("Share API not supported in this browser.");
    }
  };

  const handleTryAgain = () => {
    resetTest();
    // After reset, we need to re-initiate the text based on current words
    const currentWords = [...words];
    setWords([]); // Force re-render of words
    setTimeout(() => setWords(currentWords), 0);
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
              <Select value={selectedLanguage} onValueChange={handleLanguageChange} disabled={!!practiceChallenge || isPracticeMode}>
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
                {String(Math.floor(timeRemaining / 60)).padStart(2, '0')}:{String(timeRemaining % 60).padStart(2, '0')}
              </p>
            </div>
          </div>
          
          {!testFinished ? (
            <>
              {isPracticeMode && !practiceChallenge && (
                 <div className="text-center text-sm text-muted-foreground mb-2">
                    Practice Mode: Type the most common words for 60 seconds.
                </div>
              )}
              <div
                ref={mainContainerRef}
                className={cn(
                  "flex flex-wrap items-center justify-center leading-relaxed p-2 sm:p-3 border rounded-md bg-input font-mono select-none",
                  selectedDifficulty === 'expert'
                    ? "text-base h-[120px] sm:text-lg sm:h-[140px] md:text-xl md:h-[160px]"
                    : "text-lg h-[140px] sm:text-xl sm:h-[160px] md:text-2xl md:h-[180px]",
                  "overflow-y-auto outline-none focus:ring-2 focus:ring-ring",
                  (isLoadingText || isErrorState) && "text-muted-foreground",
                  isPracticeMode && "cursor-text",
                )}
                onClick={() => { if(isPracticeMode) mainContainerRef.current?.focus(); else inputRef.current?.focus(); }}
                onKeyDown={isPracticeMode ? handlePracticeKeyDown : undefined}
                role={isPracticeMode ? "textbox" : undefined}
                aria-readonly="true"
                tabIndex={isPracticeMode ? 0 : -1}
              >
                {isLoadingText ? (
                  <span className="animate-pulse">Loading...</span>
                ) : isErrorState ? (
                   <span className="text-destructive">{words.join(' ')}</span>
                ) : (
                  words.map((word, index) => (
                    <Word
                      key={`${word}-${index}`}
                      word={word}
                      wordIndex={index}
                      currentWordIndex={currentWordIndex}
                      userInput={userInput}
                      isPracticeMode={isPracticeMode}
                    />
                  ))
                )}
                 {currentWordIndex >= words.length && !isLoadingText && !isErrorState && (
                    <div className="w-full text-center text-primary font-semibold">
                        <p>All words typed!</p>
                        <p className="text-sm text-muted-foreground">Wait for the timer to finish to see your final score.</p>
                    </div>
                 )}
              </div>

              {!isPracticeMode && (
                <div className="mt-4 flex items-center justify-center gap-4">
                  <Input 
                    ref={inputRef}
                    type="text"
                    className="w-full text-center text-lg font-mono"
                    placeholder="Start typing here..."
                    value={userInput}
                    onChange={(e) => setUserInput(e.target.value)}
                    onKeyDown={handleStandardKeyDown}
                    disabled={testFinished || isLoadingText || isErrorState || currentWordIndex >= words.length}
                    autoFocus
                  />
                </div>
              )}

              <div className="flex items-center justify-center gap-4 mt-2">
                <Button onClick={() => loadNewTest(selectedLanguage, selectedDifficulty)} variant="outline" size="sm" disabled={isLoadingText}>
                  <RefreshCcw className="h-4 w-4 mr-2" />
                   Skip Test
                </Button>
              </div>
            </>
          ) : (
            <Card className="text-center p-3 sm:p-4 bg-green-500/10 dark:bg-green-800/20 border-green-500/50 rounded-lg shadow-md">
              <CardHeader className="p-0 mb-1 sm:mb-2">
                <CardTitle className="text-lg sm:text-xl text-primary">Test Completed!</CardTitle>
              </CardHeader>
              <CardContent className="mt-2 space-y-3 text-xs sm:text-sm">
                <div className="text-center">
                    <p className="text-sm text-muted-foreground">Words Per Minute</p>
                    <p className="text-4xl font-bold text-primary drop-shadow-sm">{wpm}</p>
                </div>
                {currentTip && (
                  <div className="mb-3 pt-2 text-sm sm:text-base text-muted-foreground text-left border-t border-border/50 pb-3">
                    <p className="flex items-start">
                      <Lightbulb className="h-5 w-5 mr-2 mt-0.5 flex-shrink-0 text-yellow-500" />
                      <span><strong>Typing Tip:</strong> {currentTip}</span>
                    </p>
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-2 sm:gap-x-4 gap-y-0.5 text-left mx-auto max-w-xs text-xs md:text-sm">
                  <div><span className="font-semibold">Score:</span> <span className="text-primary float-right">{score}</span></div>
                  <div><span className="font-semibold">Accuracy:</span> <span className="text-primary float-right">{accuracy}%</span></div>
                  <div><span className="font-semibold">Correct words:</span> <span className="text-green-600 dark:text-green-400 float-right">{finalStats?.correct ?? 0}</span></div>
                  <div><span className="font-semibold">Incorrect words:</span> <span className="text-destructive float-right">{finalStats?.incorrect ?? 0}</span></div>
                </div>

                <div className="mt-4 flex flex-col sm:flex-row justify-center items-center gap-2 sm:gap-3">
                    <Button onClick={() => setIsScoreboardOpen(true)} variant="outline" size="sm" className="text-primary border-primary hover:bg-primary/10 w-full sm:w-auto">
                      <Trophy className="mr-1.5 h-4 w-4" /> View Leaderboards
                    </Button>
                    <Button onClick={handleShareScore} variant="outline" size="sm" className="w-full sm:w-auto">
                      <Share2 className="mr-1.5 h-4 w-4" /> Share Score
                    </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {testFinished && (
            <div className="flex flex-col items-center gap-4 mt-4">
              {(isPracticeMode || practiceChallenge) && (
                <div className="flex flex-col sm:flex-row items-center gap-2 text-center">
                    <p className="text-sm text-muted-foreground">Ready for a real challenge?</p>
                    <div className="flex items-center gap-2">
                        <Button onClick={() => handleDifficultyChange('beginner')} variant="outline" size="sm">Beginner</Button>
                        <Button onClick={() => handleDifficultyChange('intermediate')} variant="outline" size="sm">Intermediate</Button>
                        <Button onClick={() => handleDifficultyChange('expert')} variant="outline" size="sm">Expert</Button>
                    </div>
                </div>
              )}
              <div className="flex items-center justify-center gap-3">
                {!isPracticeMode && (
                  <Button onClick={handleTryAgain} variant="outline" size="lg">
                      <RefreshCcw className="mr-2 h-5 w-5" />
                      Try Again
                  </Button>
                )}
                <Button 
                  onClick={() => loadNewTest(selectedLanguage, selectedDifficulty)} 
                  variant="default" 
                  size="lg" 
                  className="bg-primary hover:bg-primary/90"
                >
                    {isLoadingText ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <RefreshCcw className="mr-2 h-5 w-5" />}
                    New Test
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
      <ScoreboardDialog 
        isOpen={isScoreboardOpen} 
        onOpenChange={setIsScoreboardOpen} 
        onStartPractice={(text) => {
          onPracticeTestCompleted(); // Clear any existing practice context
          const practiceWords = text.split(/\s+/).filter(Boolean);
          setWords(practiceWords);
          setSelectedDifficulty('practice');
          setIsLoadingText(false);
          resetTest();
          setIsScoreboardOpen(false);
        }}
      />
    </>
  );
}
