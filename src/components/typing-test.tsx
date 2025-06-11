
"use client";

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RefreshCcw, SkipForward, Loader2 } from "lucide-react";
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
  
  const inputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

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
    // Ensure the first char is 'current' if input is empty and text is present
    if (currentInput.length === 0 && chars.length > 0) {
        // This is handled by the logic above, index === currentInput.length (0) will be 'current'
    } else if (chars.length === 0 && text.length > 0) {
        // If text exists but chars is empty (e.g. placeholder text), render it.
        return text.split("").map(char => ({char, status: 'upcoming'}));
    }
    return chars;
  };

  const resetCurrentAttempt = useCallback(() => {
    setUserInput("");
    setStartTime(null);
    setTestStarted(false);
    setTestFinished(false);
    setWpm(0);
    setAccuracy(100);
    setRenderedChars(prepareRenderedChars(currentTextToType, ""));
    if (inputRef.current) {
      inputRef.current.focus();
    }
  }, [currentTextToType]);


  const loadNewTest = useCallback(async () => {
    setIsLoadingText(true);
    setUserInput("");
    setStartTime(null);
    setTestStarted(false);
    setTestFinished(false);
    setWpm(0);
    setAccuracy(100);
    // Temporarily set renderedChars to show loading
    setRenderedChars(LOADING_TEXT_PLACEHOLDER.split("").map(char => ({ char, status: 'upcoming' })));


    try {
      const result = await generateTypingText({});
      const newText = result.text;
      if (!newText || newText.trim() === "") {
        throw new Error("Received empty text from AI.");
      }
      setCurrentTextToType(newText);
      setRenderedChars(prepareRenderedChars(newText, ""));
    } catch (error) {
      console.error("Failed to load new text:", error);
      toast({
        title: "Error Loading Text",
        description: "Could not fetch new typing text. Please try again.",
        variant: "destructive",
      });
      setCurrentTextToType(ERROR_TEXT_PLACEHOLDER);
      setRenderedChars(ERROR_TEXT_PLACEHOLDER.split("").map(char => ({ char, status: 'upcoming' })));
    } finally {
      setIsLoadingText(false);
      if (inputRef.current) {
         inputRef.current.disabled = false; // Ensure input is enabled
         inputRef.current.focus();
      }
    }
  }, [toast]);

  useEffect(() => {
    loadNewTest();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Initial load

  useEffect(() => {
    if (!testStarted || testFinished || isLoadingText || !currentTextToType || currentTextToType === LOADING_TEXT_PLACEHOLDER || currentTextToType === ERROR_TEXT_PLACEHOLDER) return;

    const calculateMetrics = () => {
      if (!startTime) return;

      const currentTime = Date.now();
      const elapsedTimeInSeconds = (currentTime - startTime) / 1000;
      const elapsedTimeInMinutes = elapsedTimeInSeconds / 60;

      let errors = 0;
      for (let i = 0; i < userInput.length; i++) {
        if (userInput[i] !== currentTextToType[i]) {
          errors++;
        }
      }
      
      const correctChars = userInput.length - errors;
      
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
    };

    const intervalId = setInterval(calculateMetrics, 1000);
    return () => clearInterval(intervalId);

  }, [testStarted, testFinished, startTime, userInput, isLoadingText, currentTextToType]);


  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (testFinished || isLoadingText || !currentTextToType || currentTextToType === LOADING_TEXT_PLACEHOLDER || currentTextToType === ERROR_TEXT_PLACEHOLDER) return;

    const value = event.target.value;

    if (!testStarted && value.length > 0) {
      setTestStarted(true);
      setStartTime(Date.now());
    }
    
    // If user deletes all input, reset start time and test started flag
    if (testStarted && value.length === 0) {
        setTestStarted(false);
        setStartTime(null);
        setWpm(0); // Reset WPM as test is effectively paused/reset
        setAccuracy(100); // Reset accuracy
    }


    setUserInput(value);
    setRenderedChars(prepareRenderedChars(currentTextToType, value));

    if (value.length === currentTextToType.length) {
      setTestFinished(true);
      // Final calculation already handled by the useEffect interval, but can be done here for immediate feedback
      if (startTime) {
        const currentTime = Date.now();
        const elapsedTimeInSeconds = (currentTime - startTime) / 1000;
        const elapsedTimeInMinutes = elapsedTimeInSeconds / 60;
        let errors = 0;
        for (let i = 0; i < value.length; i++) {
          if (value[i] !== currentTextToType[i]) {
            errors++;
          }
        }
        const correctChars = value.length - errors;
        if (elapsedTimeInMinutes > 0) {
          const finalWpm = Math.round((correctChars / 5) / elapsedTimeInMinutes);
          setWpm(finalWpm > 0 ? finalWpm : 0);
        }
        if (value.length > 0) {
          const finalAccuracy = Math.round((correctChars / value.length) * 100);
          setAccuracy(finalAccuracy);
        }
      }
    }
  };
  
  return (
    <Card className="w-full shadow-xl">
      <CardHeader>
        <CardTitle className="text-center text-3xl font-headline text-primary">Typing Challenge</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-2 gap-4 text-center">
          <div className="rounded-lg border bg-card p-4 shadow">
            <p className="text-sm font-medium text-muted-foreground">WPM</p>
            <p className="text-4xl font-bold text-accent">{wpm}</p>
          </div>
          <div className="rounded-lg border bg-card p-4 shadow">
            <p className="text-sm font-medium text-muted-foreground">Accuracy</p>
            <p className="text-4xl font-bold text-accent">{accuracy}%</p>
          </div>
        </div>

        {!testFinished ? (
          <>
            <div
              className={cn(
                "text-2xl leading-relaxed p-4 border rounded-md bg-input font-mono select-none min-h-[100px]",
                isLoadingText && "flex items-center justify-center text-muted-foreground"
              )}
              onClick={() => !isLoadingText && inputRef.current?.focus()}
              role="textbox"
              aria-readonly="true"
              tabIndex={-1}
            >
              {isLoadingText ? (
                <span className="animate-pulse">{LOADING_TEXT_PLACEHOLDER}</span>
              ) : renderedChars.length > 0 ? (
                renderedChars.map(({ char, status }, index) => (
                  <span
                    key={`${char}-${index}-${status}`} // Add status to key for better re-renders if char is repeated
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
                <span className="text-muted-foreground">{currentTextToType || "No text loaded."}</span> 
              )}
            </div>
            <Input
              ref={inputRef}
              type="text"
              value={userInput}
              onChange={handleInputChange}
              placeholder={isLoadingText ? "Loading..." : "Start typing here..."}
              className="w-full text-lg p-3 text-center border-2 focus:border-primary"
              disabled={testFinished || isLoadingText || currentTextToType === ERROR_TEXT_PLACEHOLDER || currentTextToType === ""}
              autoFocus
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck="false"
            />
          </>
        ) : (
          <Card className="text-center p-6 bg-green-50 dark:bg-green-900 border-green-500">
            <CardTitle className="text-2xl text-green-700 dark:text-green-300">Test Completed!</CardTitle>
            <CardContent className="mt-4">
              <p className="text-xl">Your final score:</p>
              <p className="text-3xl font-bold text-primary">WPM: {wpm}</p>
              <p className="text-3xl font-bold text-primary">Accuracy: {accuracy}%</p>
            </CardContent>
          </Card>
        )}

        <div className="flex justify-center gap-4">
          <Button onClick={resetCurrentAttempt} variant="default" size="lg" className="bg-primary hover:bg-primary/90" disabled={isLoadingText}>
            {isLoadingText && currentTextToType !== ERROR_TEXT_PLACEHOLDER ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <RefreshCcw className="mr-2 h-5 w-5" />} 
            Reset Test
          </Button>
          <Button onClick={loadNewTest} variant="outline" size="lg" className="text-primary border-primary hover:bg-primary/10" disabled={isLoadingText}>
            {isLoadingText ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <SkipForward className="mr-2 h-5 w-5" />}
            Skip to Next
          </Button>
        </div>
         <p className="text-xs text-muted-foreground text-center pt-4">
            Tip: Focus on accuracy first, speed will follow. The WPM is calculated based on correct characters per 5 keystrokes.
          </p>
      </CardContent>
    </Card>
  );
}
