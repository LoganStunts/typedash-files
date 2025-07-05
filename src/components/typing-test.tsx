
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

let wordStatusMap = new Map<number, 'correct' | 'incorrect'>();

const Word = React.memo(function WordDisplay({
  word,
  wordIndex,
  currentWordIndex,
  userInput,
  isPractice,
}: {
  word: string;
  wordIndex: number;
  currentWordIndex: number;
  userInput: string;
  isPractice: boolean;
}) {
  const isCurrent = wordIndex === currentWordIndex;
  const status = wordStatusMap.get(wordIndex);

  // "Follow-along" style for Practice Mode
  if (isPractice) {
    if (isCurrent) {
      return (
        <span className="mx-1 text-primary underline underline-offset-4 decoration-2 rounded">
          {word.split('').map((char, charIndex) => {
            let charStatus = 'upcoming';
            if (charIndex < userInput.length) {
              charStatus = userInput[charIndex] === char ? 'correct' : 'incorrect';
            }
            return (
              <span
                key={charIndex}
                className={cn({
                  'text-green-600 dark:text-green-400': charStatus === 'correct',
                  'text-destructive': charStatus === 'incorrect',
                  'text-primary': charStatus === 'upcoming', // Use primary for upcoming chars in current word
                })}
              >
                {char}
              </span>
            );
          })}
          <span className="animate-blink-caret border-l-2 border-primary h-full"></span>
        </span>
      );
    }
  }

  // Standard style for Beginner, Intermediate, Expert
  return (
    <span
      className={cn(
        'mx-1 transition-colors duration-150 p-1 rounded',
        {
          'bg-primary/20': isCurrent && !isPractice, // Highlight for standard test current word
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
  const [elapsedTime, setElapsedTime] = useState(0);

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
  
  const isErrorState = words.length > 0 && words[0] === "Error:";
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
    setElapsedTime(0);
    setTestStartTime(null);
    setCurrentTip("");
    wordStatusMap.clear();

    if (isNewTest && practiceChallenge) {
      onPracticeTestCompleted();
    }
  }, [practiceChallenge, onPracticeTestCompleted]);


  const loadNewTest = useCallback(async (languageToLoad?: string, difficultyToLoad?: Difficulty) => {
    setIsLoadingText(true);
    resetTest(true);
    setWords(["Loading..."]);

    const lang = languageToLoad || selectedLanguage;
    const diff = difficultyToLoad || selectedDifficulty;
    
    // The AI doesn't have a 'practice' difficulty. We'll use 'intermediate' text for practice mode.
    // The 'practice' setting only affects the UI (timer, input method).
    const difficultyForApi = diff === 'practice' ? 'intermediate' : diff;

    try {
        const result = await generateTypingText({ language: lang, difficulty: difficultyForApi });
        if (!result.text || result.text.trim() === "") throw new Error("Received empty text from AI.");
        const newWords = result.text.split(/\s+/).filter(Boolean);
        setWords(newWords);
    } catch (error) {
      console.error("Failed to load new text:", error);
      const errorMessage = "Error: Could not load text. Click Reset.";
      setWords(errorMessage.split(' '));
    } finally {
      setIsLoadingText(false);
      // Focus appropriate input based on mode
      if (diff === 'practice') {
        mainContainerRef.current?.focus();
      } else {
        inputRef.current?.focus();
      }
    }
  }, [selectedLanguage, selectedDifficulty, resetTest]);

  useEffect(() => {
    const init = async () => {
      let initialDifficulty: Difficulty = 'intermediate';
      try {
        const savedDifficulty = localStorage.getItem("typedash-difficulty") as Difficulty | null;
        if (savedDifficulty && ['beginner', 'intermediate', 'expert', 'practice'].includes(savedDifficulty)) {
          initialDifficulty = savedDifficulty;
        }
      } catch (e) {
        console.warn("Could not read difficulty from localStorage", e);
      }

      if (practiceChallenge) {
        const practiceWords = practiceChallenge.split(/\s+/).filter(Boolean);
        setWords(practiceWords);
        setSelectedDifficulty('practice');
        setIsLoadingText(false);
        resetTest();
      } else {
        setSelectedDifficulty(initialDifficulty);
        await loadNewTest(selectedLanguage, initialDifficulty);
      }
    };
    init();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [practiceChallenge]); // Removed dependencies to avoid re-running on language/loadNewTest/resetTest change


  useEffect(() => {
    let timerId: NodeJS.Timeout | undefined;
    if (testStarted && !testFinished && testStartTime) {
      const updateTimer = () => {
        const now = Date.now();
        const secondsPassed = (now - testStartTime) / 1000;
        
        if (isPracticeMode) {
          const timeLeft = TEST_DURATION_SECONDS - secondsPassed;
          setTimeRemaining(Math.max(0, timeLeft));
          if (timeLeft <= 0) {
            setTestFinished(true);
          }
        } else {
          setElapsedTime(secondsPassed);
        }
      };

      updateTimer(); // Initial call
      timerId = setInterval(updateTimer, 500); // Update twice a second
    }
    return () => {
      if(timerId) clearInterval(timerId);
    };
  }, [testStarted, testFinished, testStartTime, isPracticeMode]);

  // Effect to end the standard test when all words are typed
  useEffect(() => {
    if (!isPracticeMode && testStarted && words.length > 0 && currentWordIndex === words.length) {
      if (!testFinished) {
        setTestFinished(true);
      }
    }
  }, [currentWordIndex, words.length, isPracticeMode, testStarted, testFinished]);

  useEffect(() => {
    if (!testFinished || !testStartTime) return;

    let elapsedTimeSeconds;
    let wordCount;

    if (isPracticeMode) {
        elapsedTimeSeconds = TEST_DURATION_SECONDS;
        wordCount = currentWordIndex;
    } else {
        elapsedTimeSeconds = elapsedTime;
        wordCount = words.length;
    }
    
    const elapsedTimeMinutes = Math.max(elapsedTimeSeconds / 60, 1 / 60);

    let correctChars = 0;
    let incorrectChars = 0;
    let correctWords = 0;
    let incorrectWords = 0;
    
    for (let i = 0; i < wordCount; i++) {
      const word = words[i];
      if (wordStatusMap.get(i) === 'correct') {
        correctWords++;
        correctChars += word.length + 1; // +1 for space
      } else if (wordStatusMap.get(i) === 'incorrect') {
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

    setCurrentTip(typingTips[Math.floor(Math.random() * typingTips.length)]);
    
    const currentUserPhotoUrl = currentUser?.photoURL || guestAvatarUrl || null;
    const scoreData: NewScoreData = {
      wpm: Math.max(0, finalWpm),
      accuracy: finalAccuracy,
      score: finalScore,
      uncorrectedErrors: incorrectWords, 
      correctedErrors: 0,
      timeTaken: `${Math.round(elapsedTimeSeconds)}s`,
      challengeWordCount: correctWords + incorrectWords,
      challengeText: words.slice(0, wordCount).join(' '),
      difficulty: selectedDifficulty,
      userPhotoUrl: currentUserPhotoUrl,
    };

    addLocalScore(scoreData, currentUser?.displayName || guestName || "Anonymous");
    if (currentUser && isFirebaseConfigured && selectedDifficulty !== 'practice') {
        addOnlineScore(scoreData, currentUser);
    }

  }, [testFinished, testStartTime, elapsedTime, currentWordIndex, words, currentUser, guestName, guestAvatarUrl, isFirebaseConfigured, selectedDifficulty, isPracticeMode]);


  useEffect(() => {
    if (mainContainerRef.current) {
      const currentWordElement = mainContainerRef.current.querySelector<HTMLElement>(`span.bg-primary\\/20, span.underline`);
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

  const processWord = useCallback(() => {
    if (testFinished || currentWordIndex >= words.length) return;

    const currentWord = words[currentWordIndex];
    const isCorrect = userInput.trim() === currentWord;
    wordStatusMap.set(currentWordIndex, isCorrect ? 'correct' : 'incorrect');

    setCurrentWordIndex(prev => prev + 1);
    setUserInput("");
  }, [userInput, currentWordIndex, words, testFinished]);

  const handleStandardInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (testFinished || currentWordIndex >= words.length) return;
    if (!testStarted) {
      setTestStarted(true);
      setTestStartTime(Date.now());
    }
    const value = e.target.value;
    if (value.endsWith(' ')) {
      processWord();
    } else {
      setUserInput(value);
    }
  };
  
  const handlePracticeKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (testFinished || isLoadingText || isErrorState || currentWordIndex >= words.length) return;
    
    if (!testStarted) {
        setTestStarted(true);
        setTestStartTime(Date.now());
    }

    if (event.key === ' ') {
        event.preventDefault();
        if (userInput.trim() !== '') {
          processWord();
        }
    } else if (event.key === 'Backspace') {
        event.preventDefault();
        setUserInput(prev => prev.slice(0, -1));
    } else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
        event.preventDefault();
        setUserInput(prev => prev + event.key);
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
    // This trick forces a re-render of the words to reset their state
    const currentWords = [...words];
    setWords([]);
    setTimeout(() => setWords(currentWords), 0);
    // Refocus the correct input
    if (isPracticeMode) {
      mainContainerRef.current?.focus();
    } else {
      inputRef.current?.focus();
    }
  };

  const timeDisplayValue = isPracticeMode ? timeRemaining : elapsedTime;
  const minutes = String(Math.floor(timeDisplayValue / 60)).padStart(2, '0');
  const seconds = String(Math.floor(timeDisplayValue % 60)).padStart(2, '0');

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
              <Select value={selectedLanguage} onValueChange={handleLanguageChange} disabled={!!practiceChallenge}>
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
            <>
              {isPracticeMode && (
                <div className="text-center text-sm text-muted-foreground mb-2">
                    Practice Mode: Type the words for 60 seconds.
                </div>
              )}
              <div
                ref={mainContainerRef}
                tabIndex={isPracticeMode ? 0 : -1}
                onKeyDown={isPracticeMode ? handlePracticeKeyDown : undefined}
                className={cn(
                  "flex flex-wrap items-center justify-center leading-relaxed p-2 sm:p-3 border rounded-md bg-input font-mono select-none",
                  (selectedDifficulty === 'practice' || selectedDifficulty === 'beginner')
                    ? "text-lg h-[140px] sm:text-xl sm:h-[160px] md:text-2xl md:h-[180px]"
                    : "text-base h-[120px] sm:text-lg sm:h-[140px]",
                  "overflow-y-auto outline-none focus:ring-2 focus:ring-ring",
                  (isLoadingText || isErrorState) && "text-muted-foreground",
                  !isPracticeMode && "cursor-text"
                )}
                onClick={() => { if (isPracticeMode) mainContainerRef.current?.focus(); else inputRef.current?.focus(); }}
              >
                {isLoadingText ? (
                  <span className="animate-pulse">Loading...</span>
                ) : isErrorState ? (
                   <span className="text-destructive">{words.join(' ')}</span>
                ) : (
                  words.map((word, index) => (
                    <Word
                      key={`${word}-${index}-${words.length}`} // More unique key to fix duplicate word issue
                      word={word}
                      wordIndex={index}
                      currentWordIndex={currentWordIndex}
                      userInput={userInput}
                      isPractice={isPracticeMode}
                    />
                  ))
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
                    onChange={handleStandardInputChange}
                    disabled={testFinished || isLoadingText || isErrorState || currentWordIndex >= words.length}
                    autoFocus
                  />
                </div>
              )}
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
               {isPracticeMode && (
                 <div className="flex flex-col items-center gap-2 text-center mb-4">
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
          onPracticeTestCompleted();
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
