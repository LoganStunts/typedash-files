
import { useState, useEffect, useRef } from 'react';

const TEST_DURATION_SECONDS = 60;

export function useTimer(testStarted: boolean, testFinished: boolean, isPracticeMode: boolean) {
  const [timeRemaining, setTimeRemaining] = useState(TEST_DURATION_SECONDS);
  const [elapsedTime, setElapsedTime] = useState(0);
  const testStartTime = useRef<number | null>(null);

  useEffect(() => {
    if (testStarted && !testFinished) {
      if (!testStartTime.current) {
        testStartTime.current = Date.now();
      }

      const timerId = setInterval(() => {
        const now = Date.now();
        const secondsPassed = (now - (testStartTime.current || now)) / 1000;

        if (isPracticeMode) {
          const timeLeft = TEST_DURATION_SECONDS - secondsPassed;
          setTimeRemaining(Math.max(0, timeLeft));
          if (timeLeft <= 0) {
            // The parent component will set testFinished to true
          }
        } else {
          setElapsedTime(secondsPassed);
        }
      }, 100); // Update every 100ms

      return () => {
        clearInterval(timerId);
      };
    } else if (!testStarted) {
      testStartTime.current = null;
      setTimeRemaining(TEST_DURATION_SECONDS);
      setElapsedTime(0);
    }
  }, [testStarted, testFinished, isPracticeMode]);

  const resetTimer = () => {
    testStartTime.current = null;
    setTimeRemaining(TEST_DURATION_SECONDS);
    setElapsedTime(0);
  };

  return { timeRemaining, elapsedTime, resetTimer };
}
