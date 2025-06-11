"use client";

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RefreshCcw, SkipForward, Loader2, TimerIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { generateTypingText } from "@/ai/flows/generate-typing-text-flow";
import { useToast } from "@/hooks/use-toast";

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
  const [timerDisplay, setTimerDisplay] = useState<string>("00:00");
  const [challengeWordCount, setChallengeWordCount] = useState<number>(0);
  
  const inputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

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
    if (currentInput.length === 0 && chars.length > 0 && !isErrorPlaceholder) {
      // This ensures the first char is marked 'current' if input is empty
      // and it's not an error/loading placeholder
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
    setTimerDisplay("00:00");
  }

  const resetCurrentAttempt = useCallback(() => {
    resetCommonStates();
    setRenderedChars(prepareRenderedChars(currentTextToType, ""));
    if (inputRef.current) {
      inputRef.current.focus();
    }
  }, [currentTextToType]);


  const loadNewTest = useCallback(async () => {
    setIsLoadingText(true);
    resetCommonStates();
    setRenderedChars(LOADING_TEXT_PLACEHOLDER.split("").map(char => ({ char, status: 'upcoming' })));
    setCurrentTextToType(LOADING_TEXT_PLACEHOLDER); // Show loading text
    setChallengeWordCount(0);

    try {
      const result = await generateTypingText({});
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
  }, [toast]);

  useEffect(() => {
    loadNewTest();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); 

  useEffect(() => {
    if (!testStarted || testFinished || isLoadingText || !currentTextToType || isErrorPlaceholder || !startTime) {
        // If test not active or startTime is null (e.g. after clearing input), ensure timer doesn't run or is reset.
        if(!testStarted && !testFinished) { // reset timer if test is paused/reset by clearing input
           // setTimerDisplay("00:00"); // This is handled by resetCommonStates
        }
        return;
    }

    const intervalId = setInterval(() => {
      const currentTime = Date.now();
      const elapsedTimeInSeconds = (currentTime - startTime) / 1000;
      
      const minutes = Math.floor(elapsedTimeInSeconds / 60);
      const seconds = Math.floor(elapsedTimeInSeconds % 60);
      setTimerDisplay(`${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`);

      let currentErrors = 0;
      for (let i = 0; i < userInput.length; i++) {
        if (userInput[i] !== currentTextToType[i]) {
          currentErrors++;
        }
      }
      setErrorCount(currentErrors);
      
      const correctChars = userInput.length - currentErrors;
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

    return () => clearInterval(intervalId);

  }, [testStarted, testFinished, startTime, userInput, isLoadingText, currentTextToType, isErrorPlaceholder]);


  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (testFinished || isLoadingText || isErrorPlaceholder) return;

    const value = event.target.value;

    if (!testStarted && value.length > 0) {
      setTestStarted(true);
      setStartTime(Date.now());
    }
    
    if (testStarted && value.length === 0) {
        // User cleared input, effectively pausing/resetting the current attempt's stats
        setTestStarted(false);
        setStartTime(null);
        setWpm(0); 
        setAccuracy(100);
        setErrorCount(0);
        setTimerDisplay("00:00"); 
    }

    setUserInput(value);
    setRenderedChars(prepareRenderedChars(currentTextToType, value));

    if (value.length === currentTextToType.length && !isErrorPlaceholder) {
      setTestFinished(true);
      if (startTime) {
        const currentTime = Date.now();
        const elapsedTimeInSeconds = (currentTime - startTime) / 1000;
        const elapsedTimeInMinutes = elapsedTimeInSeconds / 60;
        
        let finalErrors = 0;
        for (let i = 0; i < value.length; i++) {
          if (value[i] !== currentTextToType[i]) {
            finalErrors++;
          }
        }
        setErrorCount(finalErrors);

        const correctChars = value.length - finalErrors;
        if (elapsedTimeInMinutes > 0) {
          const finalWpm = Math.round((correctChars / 5) / elapsedTimeInMinutes);
          setWpm(finalWpm > 0 ? finalWpm : 0);
        }
        if (value.length > 0) {
          const finalAccuracy = Math.round((correctChars / value.length) * 100);
          setAccuracy(finalAccuracy);
        }
        // Final timer display is set by the last interval or kept as is
      }
    }
  };
  
  return (
    <Card className="w-full shadow-xl">
      <CardHeader>
        <CardTitle className="text-center text-3xl font-headline text-primary">Typing Challenge</CardTitle>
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
                <span className="text-muted-foreground">No text loaded.</span> 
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
              <p className="text-3xl font-bold text-primary">WPM: {wpm}</p>
              <p className="text-3xl font-bold text-primary">Accuracy: {accuracy}%</p>
              <p className="text-2xl font-semibold text-destructive">Errors: {errorCount}</p>
            </CardContent>
          </Card>
        )}

        <div className="flex flex-col sm:flex-row justify-center gap-3 sm:gap-4">
          <Button 
            onClick={resetCurrentAttempt} 
            variant="default" 
            size="lg" 
            className="bg-primary hover:bg-primary/90 flex-grow sm:flex-grow-0" 
            disabled={isLoadingText && !isErrorPlaceholder}
          >
            {(isLoadingText && currentTextToType === LOADING_TEXT_PLACEHOLDER && !isErrorPlaceholder) ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <RefreshCcw className="mr-2 h-5 w-5" />} 
            Reset Test
          </Button>
          <Button 
            onClick={loadNewTest} 
            variant="outline" 
            size="lg" 
            className="text-primary border-primary hover:bg-primary/10 flex-grow sm:flex-grow-0" 
            disabled={isLoadingText}
          >
            {isLoadingText ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <SkipForward className="mr-2 h-5 w-5" />}
            Skip to Next
          </Button>
        </div>
         <p className="text-xs text-muted-foreground text-center pt-2 sm:pt-4">
            Tip: Focus on accuracy first, speed will follow. WPM is based on 5-character words.
          </p>
      </CardContent>
    </Card>
  );
