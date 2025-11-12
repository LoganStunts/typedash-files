
import { useState, useEffect, useCallback, useRef } from 'react';
import { generateTypingText } from '@/ai/flows/generate-typing-text-flow';
import type { Difficulty, Challenge } from '@/types';

const PRACTICE_WORDS_BY_LANG: Record<string, string[]> = {
    'en': ['the', 'be', 'to', 'of', 'and', 'a', 'in', 'that', 'have', 'I'],
    'es': ['de', 'la', 'que', 'el', 'en', 'y', 'a', 'los', 'se', 'del'],
    'fr': ['de', 'la', 'le', 'et', 'les', 'des', 'est', 'un', 'une', 'en'],
    'de': ['der', 'die', 'das', 'und', 'in', 'den', 'von', 'zu', 'mit', 'sich'],
    'it': ['di', 'e', 'il', 'la', 'che', 'un', 'a', 'in', 'per', 'non'],
    'pt': ['de', 'a', 'o', 'que', 'e', 'do', 'da', 'em', 'um', 'para'],
};

type WordWithKey = {
  word: string;
  key: string;
};

export function useTypingTest(challenge: Challenge | null, triggerRefresh?: number) {
  const [words, setWords] = useState<WordWithKey[]>([]);
  const originalChallengeText = useRef<string>("");
  
  const [userInput, setUserInput] = useState<string>("");
  const [currentWordIndex, setCurrentWordIndex] = useState(0);
  const wordStatusMap = useRef(new Map<string, 'correct' | 'incorrect'>());
  const [correctedErrors, setCorrectedErrors] = useState(0);
  const previousInput = useRef("");

  const [fullInput, setFullInput] = useState("");

  const [testStarted, setTestStarted] = useState<boolean>(false);
  const [testFinished, setTestFinished] = useState<boolean>(false);

  const [isLoadingText, setIsLoadingText] = useState<boolean>(true);
  const [selectedLanguage, setSelectedLanguage] = useState<string>("en");
  const [selectedDifficulty, setSelectedDifficulty] = useState<Difficulty>('intermediate');

  const [canStartNewTest, setCanStartNewTest] = useState(false);
  const [newTestCountdown, setNewTestCountdown] = useState(5);

  const wordDisplayRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const isPracticeMode = selectedDifficulty === 'practice';

  const resetTest = useCallback((isNewTest: boolean = false) => {
    setTestStarted(false);
    setTestFinished(false);
    setCurrentWordIndex(0);
    setUserInput("");
    setFullInput("");
    if (isNewTest) {
      originalChallengeText.current = "";
    }
    wordStatusMap.current.clear();
    setCorrectedErrors(0);
    previousInput.current = "";
    setCanStartNewTest(false);
    setNewTestCountdown(5);
  }, []);
  
  const loadNewTest = useCallback(async (languageToLoad?: string, difficultyToLoad?: Difficulty) => {
    setIsLoadingText(true);
    resetTest(true);
    setWords([{ word: "Loading...", key: 'loading' }]);

    const lang = languageToLoad || selectedLanguage;
    const diff = difficultyToLoad || selectedDifficulty;
    setSelectedDifficulty(diff);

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
    }
  }, [selectedLanguage, selectedDifficulty, resetTest]);

  useEffect(() => {
    const initTest = () => {
        if (challenge) {
            const challengeWords = challenge.text.trim().split(/\s+/).filter(Boolean);
            const wordsWithKeys = challengeWords.map((word, index) => ({ word, key: `${index}-${word}` }));
            setWords(wordsWithKeys);
            setSelectedDifficulty(challenge.difficulty);
            originalChallengeText.current = challengeWords.join(' ');
            setIsLoadingText(false);
            resetTest();
        } else if (!originalChallengeText.current) { 
            const savedDifficulty = localStorage.getItem("typedash-difficulty") as Difficulty | null;
            loadNewTest(selectedLanguage, savedDifficulty || 'intermediate');
        }
    };
    initTest();
  }, [challenge, triggerRefresh, loadNewTest, selectedLanguage, resetTest]);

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

    if (!testStarted && value.length > 0) {
      setTestStarted(true);
    }

    if (value.length < previousInput.current.length) {
        setCorrectedErrors(prev => prev + (previousInput.current.length - value.length));
    }
    previousInput.current = value;
      
    setFullInput(value);
      
    if (value === originalChallengeText.current) {
      setTestFinished(true);
      return;
    }
  };

  return {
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
    originalChallengeText: originalChallengeText.current,
    wordDisplayRef,
    inputRef,
  };
}
