
"use client";

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RefreshCcw, SkipForward } from "lucide-react";
import { cn } from "@/lib/utils";

const TEXT_TO_TYPE = "The quick brown fox jumps over the lazy dog. Pack my box with five dozen liquor jugs. How vexingly quick daft zebras jump! It was the best of times, it was the worst of times, it was the age of wisdom, it was the age of foolishness.";

interface CharStatus {
  char: string;
  status: 'upcoming' | 'correct' | 'incorrect' | 'current';
}

export default function TypingTest() {
  const [userInput, setUserInput] = useState<string>("");
  const [startTime, setStartTime] = useState<number | null>(null);
  const [testStarted, setTestStarted] = useState<boolean>(false);
  const [testFinished, setTestFinished] = useState<boolean>(false);
  const [wpm, setWpm] = useState<number>(0);
  const [accuracy, setAccuracy] = useState<number>(100);
  const [renderedChars, setRenderedChars] = useState<CharStatus[]>([]);
  
  const inputRef = useRef<HTMLInputElement>(null);

  const resetTest = useCallback(() => {
    setUserInput("");
    setStartTime(null);
    setTestStarted(false);
    setTestFinished(false);
    setWpm(0);
    setAccuracy(100);
    const initialChars = TEXT_TO_TYPE.split("").map(char => ({ char, status: 'upcoming' as const }));
    setRenderedChars(initialChars);
    if (inputRef.current) {
      inputRef.current.focus();
    }
  }, []);

  useEffect(() => {
    const initialChars = TEXT_TO_TYPE.split("").map(char => ({ char, status: 'upcoming' as const }));
    setRenderedChars(initialChars);
    if (inputRef.current) {
        inputRef.current.focus();
    }
  }, []);

  useEffect(() => {
    if (!testStarted || testFinished) return;

    const calculateMetrics = () => {
      if (!startTime) return;

      const currentTime = Date.now();
      const elapsedTimeInSeconds = (currentTime - startTime) / 1000;
      const elapsedTimeInMinutes = elapsedTimeInSeconds / 60;

      let errors = 0;
      for (let i = 0; i < userInput.length; i++) {
        if (userInput[i] !== TEXT_TO_TYPE[i]) {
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

    const intervalId = setInterval(calculateMetrics, 1000); // Update metrics every second
    return () => clearInterval(intervalId);

  }, [testStarted, testFinished, startTime, userInput]);


  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (testFinished) return;

    const value = event.target.value;

    if (!testStarted) {
      setTestStarted(true);
      setStartTime(Date.now());
    }

    setUserInput(value);

    const newRenderedChars = TEXT_TO_TYPE.split("").map((char, index) => {
      let status: CharStatus['status'] = 'upcoming';
      if (index < value.length) {
        status = value[index] === char ? 'correct' : 'incorrect';
      } else if (index === value.length) {
        status = 'current';
      }
      return { char, status };
    });
    setRenderedChars(newRenderedChars);

    if (value.length === TEXT_TO_TYPE.length) {
      setTestFinished(true);
      if (startTime) {
        const currentTime = Date.now();
        const elapsedTimeInSeconds = (currentTime - startTime) / 1000;
        const elapsedTimeInMinutes = elapsedTimeInSeconds / 60;
        let errors = 0;
        for (let i = 0; i < value.length; i++) {
          if (value[i] !== TEXT_TO_TYPE[i]) {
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
              className="text-2xl leading-relaxed p-4 border rounded-md bg-input font-mono select-none"
              onClick={() => inputRef.current?.focus()}
              role="textbox"
              aria-readonly="true"
              tabIndex={-1}
            >
              {renderedChars.map(({ char, status }, index) => (
                <span
                  key={`${char}-${index}`}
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
              ))}
            </div>
            <Input
              ref={inputRef}
              type="text"
              value={userInput}
              onChange={handleInputChange}
              placeholder={testStarted ? "" : "Start typing here..."}
              className="w-full text-lg p-3 text-center border-2 focus:border-primary"
              disabled={testFinished}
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
          <Button onClick={resetTest} variant="default" size="lg" className="bg-primary hover:bg-primary/90">
            <RefreshCcw className="mr-2 h-5 w-5" /> Reset Test
          </Button>
          <Button onClick={resetTest} variant="outline" size="lg" className="text-primary border-primary hover:bg-primary/10">
            <SkipForward className="mr-2 h-5 w-5" /> Skip to Next
          </Button>
        </div>
         <p className="text-xs text-muted-foreground text-center pt-4">
            Tip: Focus on accuracy first, speed will follow. The WPM is calculated based on correct characters per 5 keystrokes.
          </p>
      </CardContent>
    </Card>
  );
}
