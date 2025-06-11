
"use client";

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RefreshCcw, SkipForward, Loader2, TimerIcon, Trophy, Languages } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { generateTypingText } from "@/ai/flows/generate-typing-text-flow";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/context/AuthContext";
import { addScore } from "@/services/scoreService";
import type { NewScoreData } from "@/types";
import ScoreboardDialog from "./ScoreboardDialog";
import { db } from "@/lib/firebase"; 


interface CharStatus {
  char: string;
  status: 'upcoming' | 'correct' | 'incorrect' | 'current';
}

const LOADING_TEXT_PLACEHOLDER = "Loading new text...";
const ERROR_TEXT_PLACEHOLDER = "Error: Could not load text. Click Skip or Reset to try again.";

export default function TypingTest() {
  const [currentTextToType, setCurrentTextToType] = useState<string>("");
  const [userInput, setUserInput] = useState<string>("");
  const [startTime, setStartTime] = useState<number | null>(null);
  const [testStarted, setTestStarted] = useState<boolean>(false);
  const [testFinished, setTestFinished] = useState<boolean>(false);
  const [wpm, setWpm] = useState<number>(0);
  const [accuracy, setAccuracy] = useState<number>(100);
  const [renderedChars, setRenderedChars] = useState<CharStatus[]>([]);
  const [isLoadingText, setIsLoadingText] = useState<boolean>(true);
  const [errorCount, setErrorCount] = useState<number>(0); 
  const [correctedErrorCount, setCorrectedErrorCount] = useState<number>(0); 
  const [timerDisplay, setTimerDisplay] = useState<string>("00:00");
  const [challengeWordCount, setChallengeWordCount] = useState<number>(0);
  const [isScoreboardOpen, setIsScoreboardOpen] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState<string>("en");
  
  const inputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const { currentUser } = useAuth();

  const isErrorPlaceholder = currentTextToType === ERROR_TEXT_PLACEHOLDER || currentTextToType === "";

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
    } else if (chars.length === 0 && text.length > 0) {
        return text.split("").map(char => ({char, status: 'upcoming'}));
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
    setErrorCount(0);
    setCorrectedErrorCount(0);
    setTimerDisplay("00:00");
  }

  const resetCurrentAttempt = useCallback(() => {
    resetCommonStates();
    setRenderedChars(prepareRenderedChars(currentTextToType, ""));
    if (inputRef.current) {
      inputRef.current.disabled = false;
      inputRef.current.focus();
    }
  }, [currentTextToType]);


  const loadNewTest = useCallback(async (languageToLoad?: string) => {
    const lang = languageToLoad || selectedLanguage;
    setIsLoadingText(true);
    resetCommonStates();
    setRenderedChars(LOADING_TEXT_PLACEHOLDER.split("").map(char => ({ char, status: 'upcoming' })));
    setCurrentTextToType(LOADING_TEXT_PLACEHOLDER); 
    setChallengeWordCount(0);

    try {
      const result = await generateTypingText({ language: lang });
      const newText = result.text;
      if (!newText || newText.trim() === "") {
        throw new Error("Received empty text from AI.");
      }
      setCurrentTextToType(newText);
      setRenderedChars(prepareRenderedChars(newText, ""));
      setChallengeWordCount(calculateWordCount(newText));
    } catch (error) {
      console.error("Failed to load new text:", error);
      toast({
        title: "Error Loading Text",
        description: "Could not fetch new typing text. Please try again.",
        variant: "destructive",
      });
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
  }, [toast, selectedLanguage]);

  useEffect(() => {
    loadNewTest();
  }, [loadNewTest]); // loadNewTest is memoized and will call with selectedLanguage

  useEffect(() => {
    let intervalId: NodeJS.Timeout | undefined;

    if (testStarted && !testFinished && startTime && !isLoadingText && !isErrorPlaceholder) {
      intervalId = setInterval(() => {
        const currentTime = Date.now();
        const elapsedTimeInSeconds = (currentTime - startTime) / 1000;
        
        const minutes = Math.floor(elapsedTimeInSeconds / 60);
        const seconds = Math.floor(elapsedTimeInSeconds % 60);
        setTimerDisplay(`${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`);

        let currentUncorrectedErrors = 0;
        for (let i = 0; i < userInput.length; i++) {
          if (currentTextToType && userInput[i] !== currentTextToType[i]) {
            currentUncorrectedErrors++;
          }
        }
        
        const correctChars = userInput.length - currentUncorrectedErrors;
        const elapsedTimeInMinutes = elapsedTimeInSeconds / 60;
        
        if (elapsedTimeInMinutes > 0) {
          const currentWpm = Math.round((correctChars / 5) / elapsedTimeInMinutes);
          setWpm(currentWpm > 0 ? currentWpm : 0);
        } else {
          setWpm(0);
        }

        if (userInput.length > 0) {
          const currentAccuracy = Math.round((correctChars / userInput.length) * 100);
          setAccuracy(currentAccuracy);
        } else {
          setAccuracy(100);
        }
      }, 1000); 
    }
    
    return () => clearInterval(intervalId);

  }, [testStarted, testFinished, startTime, userInput, isLoadingText, currentTextToType, isErrorPlaceholder]);


  const handleInputChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    if (testFinished || isLoadingText || isErrorPlaceholder) return;

    const newValue = event.target.value;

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
      const finalTime = Date.now();
      let finalWpm = 0;
      let finalAccuracy = 100;
      let finalUncorrectedErrors = 0;

      if (startTime) {
        const elapsedTimeInSeconds = (finalTime - startTime) / 1000;
        const elapsedTimeInMinutes = elapsedTimeInSeconds / 60;
        
        for (let i = 0; i < newValue.length; i++) {
          if (newValue[i] !== currentTextToType[i]) {
            finalUncorrectedErrors++;
          }
        }
        setErrorCount(finalUncorrectedErrors);

        const correctChars = newValue.length - finalUncorrectedErrors;
        if (elapsedTimeInMinutes > 0) {
          finalWpm = Math.round((correctChars / 5) / elapsedTimeInMinutes);
          setWpm(finalWpm > 0 ? finalWpm : 0);
        }
        if (newValue.length > 0) {
          finalAccuracy = Math.round((correctChars / newValue.length) * 100);
          setAccuracy(finalAccuracy);
        }
      }

      if (currentUser && db) {
        const scoreData: NewScoreData = {
          wpm: finalWpm > 0 ? finalWpm : 0,
          accuracy: finalAccuracy,
          uncorrectedErrors: finalUncorrectedErrors,
          correctedErrors: correctedErrorCount,
          timeTaken: timerDisplay,
          challengeWordCount: challengeWordCount,
          challengeText: currentTextToType, 
        };
        try {
          await addScore(scoreData, currentUser.uid, currentUser.email);
        } catch (error) {
          console.error("Failed to save score from TypingTest:", error);
        }
      }
    }
  };

  const handleLanguageChange = (newLanguage: string) => {
    setSelectedLanguage(newLanguage);
    loadNewTest(newLanguage); // Pass the new language directly to loadNewTest
  };
  
  return (
    <>
    <Card className="w-full shadow-xl">
      <CardHeader>
        <div className="flex justify-between items-center">
            <CardTitle className="text-center text-3xl font-headline text-primary">Typing Challenge</CardTitle>
            <div className="w-48"> {/* Adjusted width for longer language names */}
              <Select value={selectedLanguage} onValueChange={handleLanguageChange}>
                <SelectTrigger className="w-full" aria-label="Select language">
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
                  {/* Add more languages here if needed */}
                </SelectContent>
              </Select>
            </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
          <div className="rounded-lg border bg-card p-3 sm:p-4 shadow">
            <p className="text-xs sm:text-sm font-medium text-muted-foreground">WPM</p>
            <p className="text-3xl sm:text-4xl font-bold text-accent">{wpm}</p>
          </div>
          <div className="rounded-lg border bg-card p-3 sm:p-4 shadow">
            <p className="text-xs sm:text-sm font-medium text-muted-foreground">Accuracy</p>
            <p className="text-3xl sm:text-4xl font-bold text-accent">{accuracy}%</p>
          </div>
          <div className="rounded-lg border bg-card p-3 sm:p-4 shadow">
            <p className="text-xs sm:text-sm font-medium text-muted-foreground">Time</p>
            <p className="text-3xl sm:text-4xl font-bold text-accent flex items-center justify-center">
              <TimerIcon className="h-6 w-6 mr-2 hidden sm:inline" />
              {timerDisplay}
            </p>
          </div>
        </div>
        
        {!isLoadingText && !isErrorPlaceholder && challengeWordCount > 0 && (
          <div className="text-center -mt-2 mb-2">
            <p className="text-sm text-muted-foreground">
              Challenge Length: {challengeWordCount} words
            </p>
          </div>
        )}


        {!testFinished ? (
          <>
            <div
              className={cn(
                "text-xl sm:text-2xl leading-relaxed p-4 border rounded-md bg-input font-mono select-none min-h-[100px] sm:min-h-[120px]",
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
                  <span
                    key={`${char}-${index}-${status}`}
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
                  >
                    {char}
                  </span>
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
              className="w-full text-lg p-3 text-center border-2 focus:border-primary"
              disabled={testFinished || isLoadingText || isErrorPlaceholder}
              autoFocus
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck="false"
            />
          </>
        ) : (
          <Card className="text-center p-6 bg-green-50 dark:bg-green-900/50 border-green-500/50 rounded-lg shadow-md">
            <CardHeader className="p-0 mb-3">
              <CardTitle className="text-2xl text-green-700 dark:text-green-300">Test Completed!</CardTitle>
            </CardHeader>
            <CardContent className="mt-2 space-y-1">
              <p className="text-lg text-muted-foreground">Your final score:</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-left mx-auto max-w-xs">
                <div><span className="font-semibold">WPM:</span> <span className="text-primary float-right">{wpm}</span></div>
                <div><span className="font-semibold">Accuracy:</span> <span className="text-primary float-right">{accuracy}%</span></div>
                <div><span className="font-semibold">Time:</span> <span className="text-muted-foreground float-right">{timerDisplay}</span></div>
                <div><span className="font-semibold">Words:</span> <span className="text-muted-foreground float-right">{challengeWordCount}</span></div>
                <div><span className="font-semibold">Uncorrected Errors:</span> <span className="text-destructive float-right">{errorCount}</span></div>
                <div><span className="font-semibold">Corrected Errors:</span> <span className="text-amber-600 dark:text-amber-400 float-right">{correctedErrorCount}</span></div>
              </div>
              {currentUser && (
                 <Button 
                    onClick={() => setIsScoreboardOpen(true)} 
                    variant="link" 
                    className="mt-3 text-primary"
                  >
                    <Trophy className="mr-2 h-4 w-4" /> View Scoreboard
                  </Button>
              )}
            </CardContent>
          </Card>
        )}

        <div className="flex flex-col sm:flex-row justify-center gap-3 sm:gap-4">
          <Button 
            onClick={resetCurrentAttempt} 
            variant="default" 
            size="lg" 
            className="bg-primary hover:bg-primary/90 flex-grow sm:flex-grow-0" 
            disabled={isLoadingText && !isErrorPlaceholder && !testFinished}
          >
            {(isLoadingText && currentTextToType === LOADING_TEXT_PLACEHOLDER && !isErrorPlaceholder) ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <RefreshCcw className="mr-2 h-5 w-5" />} 
            {testFinished ? "Try Same Again" : "Reset Test"}
          </Button>
          <Button 
            onClick={() => loadNewTest()} 
            variant="outline" 
            size="lg" 
            className="text-primary border-primary hover:bg-primary/10 flex-grow sm:flex-grow-0" 
            disabled={isLoadingText}
          >
            {isLoadingText && currentTextToType !== ERROR_TEXT_PLACEHOLDER ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <SkipForward className="mr-2 h-5 w-5" />}
            {testFinished ? "Next Challenge" : "Skip to Next"}
          </Button>
        </div>
         <p className="text-xs text-muted-foreground text-center pt-2 sm:pt-4">
            Tip: Focus on accuracy first, speed will follow. WPM is based on 5-character words.
          </p>
      </CardContent>
    </Card>
    {currentUser && <ScoreboardDialog isOpen={isScoreboardOpen} onOpenChange={setIsScoreboardOpen} />}
    </>
  );
}

