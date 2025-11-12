
"use client";

import React, { useState, useEffect, useRef } from 'react';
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
import { useAuth } from "@/context/AuthContext";
import { addLocalScore, addOnlineScore, getOnlineHighscoreForUser } from "@/services/scoreService";
import type { NewScoreData, Difficulty, Challenge } from "@/types";
import ScoreboardDialog from "./ScoreboardDialog";
import { Input } from './ui/input';
import AdBanner from './AdBanner';
import { useTimer } from '@/hooks/useTimer';
import { useScoring } from '@/hooks/useScoring';
import { useTypingTest } from '@/hooks/useTypingTest';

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
  onTestComplete: (result: any) => void;
  triggerRefresh?: number;
  isOnline: boolean;
}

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

export default function TypingTest({ onOpenLoginDialog, onOpenSignupDialog, challenge, onChallengeCompleted, onTestComplete, triggerRefresh, isOnline }: TypingTestProps) {
  const {
    words,
    userInput,
    currentWordIndex,
    wordStatusMap,
    correctedErrors,
    fullInput,
    testStarted,
    testFinished,
    isLoadingText,
    selectedLanguage,
    selectedDifficulty,
    isPracticeMode,
    canStartNewTest,
    newTestCountdown,
    resetTest,
    loadNewTest,
    handlePracticeKeyDown,
    handleStandardInputChange,
    setSelectedLanguage,
    setSelectedDifficulty,
    originalChallengeText,
    wordDisplayRef,
    inputRef,
  } = useTypingTest(challenge, triggerRefresh);

  const { currentUser, isGuest, guestName, guestAvatarUrl, isFirebaseConfigured } = useAuth();
  
  const { timeRemaining, elapsedTime, resetTimer } = useTimer(testStarted, testFinished, isPracticeMode);
  const { wpm, accuracy, score, isCheating, finalScoreData, resetScoring } = useScoring(
    originalChallengeText,
    fullInput,
    elapsedTime,
    correctedErrors,
    testFinished,
    selectedDifficulty,
    currentUser?.photoURL || guestAvatarUrl || null
  );

  const [isScoreboardOpen, setIsScoreboardOpen] = useState(false);
  const [typingTip, setTypingTip] = useState<string>('');
  const [isPostingScore, setIsPostingScore] = useState(false);
  const [postScoreDialogOpen, setPostScoreDialogOpen] = useState(false);
  const latestScoreData = useRef<NewScoreData | null>(null);
  const [isShareCopied, setIsShareCopied] = useState(false);
  
  const isChallengePractice = !!challenge;
  const isSubscribed = currentUser?.subscription?.status === 'active';
  const adsClientId = process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID;
  const adsSlotId = process.env.NEXT_PUBLIC_ADSENSE_AD_SLOT_ID;

  const handleFullReset = (isNewTest: boolean = false) => {
    resetTest(isNewTest);
    resetTimer();
    resetScoring();
    if (isNewTest && challenge) {
      onChallengeCompleted();
    }
  };

  useEffect(() => {
    if (testFinished && finalScoreData) {
      onTestComplete(finalScoreData);

      // Temporarily commented out Firebase-related score saving/posting logic for debugging
      // if (!isCheating && !isChallengePractice) {
      //     if (currentUser) {
      //         addOnlineScore(finalScoreData, currentUser);
      //     } else {
      //         addLocalScore(finalScoreData, guestName || "Anonymous");
      //     }
    
      //     if (currentUser && isFirebaseConfigured && selectedDifficulty === 'expert') {
      //       const checkOnlineScore = async () => {
      //         const oldHighscore = await getOnlineHighscoreForUser(currentUser.uid);
      //         if (finalScoreData.score > (oldHighscore?.score || 0)) {
      //             latestScoreData.current = finalScoreData;
      //             setPostScoreDialogOpen(true);
      //         }
      //       };
      //       checkOnlineScore();
      //     }
      // }
      
      if (challenge) {
        onChallengeCompleted();
      }
    }
  }, [testFinished, finalScoreData, onTestComplete, isCheating, isChallengePractice, currentUser, guestName, isFirebaseConfigured, selectedDifficulty, challenge, onChallengeCompleted]);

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
    if (!testFinished || !canStartNewTest) return;
  
    const handleKeyPress = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        loadNewTest(selectedLanguage, selectedDifficulty);
      }
    };
  
    window.addEventListener('keydown', handleKeyPress);
  
    return () => {
      window.removeEventListener('keydown', handleKeyPress);
    };
  }, [testFinished, canStartNewTest, loadNewTest, selectedLanguage, selectedDifficulty]);

  useEffect(() => {
    const handleEscKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        handleFullReset();
      }
    };

    window.addEventListener('keydown', handleEscKey);

    return () => {
      window.removeEventListener('keydown', handleEscKey);
    };
  }, [handleFullReset]);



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
      if (err.name === 'AbortError') {
        return;
      }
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
    if(words.length > 0) {
      loadNewTest(newLanguage, selectedDifficulty);
    }
  };
  
  const handleTryAgain = () => {
    handleFullReset();
    const currentWords = [...words];
    // A bit of a hack to force a re-render of the words
    // setWords([]);
    // setTimeout(() => {
    //     setWords(currentWords);
    //     if (isPracticeMode) {
    //       wordDisplayRef.current?.focus();
    //     } else {
    //       inputRef.current?.focus();
    //     }
    // }, 0);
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
          <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
            <div className="flex flex-col items-center sm:items-start flex-grow">
              <CardTitle className="text-center text-2xl sm:text-3xl md:text-4xl font-headline text-primary">Typing Challenge</CardTitle>
              {!isLoadingText && !words[0]?.word.startsWith("Error:") && !testFinished && words.length > 0 && (
                <p className="text-sm text-muted-foreground mt-1">
                  {isChallengePractice ? `${words.length} words (Practice - No Saving)` : `${words.length} words`}
                </p>
              )}
            </div>
            <div className="flex flex-col items-center gap-2 w-full sm:w-auto">
              <Select value={selectedLanguage} onValueChange={handleLanguageChange} disabled={isChallengePractice}>
                <SelectTrigger className="w-full sm:w-auto text-xs sm:text-sm" aria-label="Select language">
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
               <div className="flex flex-wrap justify-center gap-2">
                 <Button onClick={() => handleDifficultyChange('practice')} variant={selectedDifficulty === 'practice' ? 'default' : 'outline'} size="sm" disabled={isChallengePractice}>Practice</Button>
                 <Button onClick={() => handleDifficultyChange('beginner')} variant={selectedDifficulty === 'beginner' ? 'default' : 'outline'} size="sm" disabled={isChallengePractice}>Beginner</Button>
                 <Button onClick={() => handleDifficultyChange('intermediate')} variant={selectedDifficulty === 'intermediate' ? 'default' : 'outline'} size="sm" disabled={isChallengePractice}>Intermediate</Button>
                 <Button onClick={() => handleDifficultyChange('expert')} variant={selectedDifficulty === 'expert' ? 'default' : 'outline'} size="sm" disabled={isChallengePractice}>Expert</Button>
                 <Button variant="outline" size="sm" disabled>{"</>"}</Button> {/* Placeholder for Coding Test Mode */}
              </div>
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
             <div className={cn(
                "flex flex-col items-center justify-center leading-relaxed p-2 sm:p-3 border rounded-md bg-input",
                isPracticeMode ? 'h-[180px]' : 'min-h-[180px]'
             )}>
                  {isLoadingText ? (
                     <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  ) : isPracticeMode && !isChallengePractice ? (
                    <>
                      <div
                        ref={wordDisplayRef}
                        tabIndex={0}
                        onKeyDown={handlePracticeKeyDown}
                        className={cn(
                          "flex flex-wrap items-center justify-center leading-relaxed font-mono select-none cursor-text w-full h-full",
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
                    </>
                  ) : (
                    <>
                      <div 
                        ref={wordDisplayRef}
                        onClick={() => inputRef.current?.focus()}
                        className={cn(
                          "flex flex-wrap items-center leading-relaxed font-mono select-none cursor-text w-full h-full",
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
                        className="w-full font-mono text-lg mt-2"
                        placeholder={!testStarted ? 'Start typing here...' : ''}
                        autoComplete="off"
                        autoCorrect="off"
                        autoCapitalize="off"
                        spellCheck="false"
                      />
                    </>
                  )}
                </div>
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
                          {/* <div><span className="font-semibold">Complexity Bonus:</span> <span className="text-accent float-right">x{finalStats.complexity.toFixed(2)}</span></div> */}
                          {/* <div><span className="font-semibold">Correct words:</span> <span className="text-green-600 dark:text-green-400 float-right">{finalStats?.correct ?? 0}</span></div> */}
                          {/* <div><span className="font-semibold">Incorrect words:</span> <span className="text-destructive float-right">{finalStats?.incorrect ?? 0}</span></div> */}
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
          // setChallenge({ text, difficulty });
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
