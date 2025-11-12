
import { useState, useEffect, useCallback } from 'react';
import type { NewScoreData, Difficulty } from '@/types';

const ACCURACY_PENALTY_PER_BACKSPACE = 0.25;
const MAX_WPM_LIMIT = 300;

// The scoring philosophy is that "big numbers are just more fun", like in casinos and arcade games.
// The score is a multiplier of WPM and accuracy, with a complexity bonus to reward typing more difficult texts.
const calculateComplexity = (text: string) => {
    if (!text) return 1.0;

    const weights = {
        uppercase: 0.15,      // Each uppercase letter
        number: 0.25,         // Each number
        symbol: 0.35,         // Symbols like $, %, &, etc.
        punctuation: 0.2,     // Common punctuation like " ' , . ; :"
        uniqueWords: 0.005,   // For each unique word
        longWords: 0.1,       // For words longer than 7 characters
    };

    let complexityScore = 0;
    const words = text.split(/\s+/);
    const uniqueWords = new Set(words.map(w => w.toLowerCase()));

    // Character-level analysis
    for (const char of text) {
        if (/[A-Z]/.test(char)) complexityScore += weights.uppercase;
        else if (/[0-9]/.test(char)) complexityScore += weights.number;
        else if (/[!"#$%&'()*+,-./:;<=>?@[\]^_`{|}~]/.test(char)) {
            if (/[',.;:]/.test(char)) {
                complexityScore += weights.punctuation;
            } else {
                complexityScore += weights.symbol;
            }
        }
    }

    // Word-level analysis
    complexityScore += uniqueWords.size * weights.uniqueWords;
    words.forEach(word => {
        if (word.length > 7) complexityScore += weights.longWords;
    });

    // Normalize score and convert to a multiplier
    const normalizedScore = complexityScore / text.length;
    // Multiplier starts at 1.0 and goes up. Capped at 1.5 to prevent extreme values.
    const multiplier = 1.0 + (normalizedScore * 2); // The '2' is a scaling factor, adjustable
    return Math.min(Math.max(multiplier, 1.0), 1.5); // Ensure it's between 1.0 and 1.5
};

export function useScoring(
    originalText: string,
    typedText: string,
    elapsedTime: number,
    correctedErrors: number,
    isTestFinished: boolean,
    difficulty: Difficulty,
    userPhotoUrl: string | null
) {
    const [wpm, setWpm] = useState(0);
    const [accuracy, setAccuracy] = useState(100);
    const [score, setScore] = useState(0);
    const [isCheating, setIsCheating] = useState(false);
    const [finalScoreData, setFinalScoreData] = useState<NewScoreData | null>(null);

    const calculateLiveMetrics = useCallback(() => {
        const typedChars = typedText.length;
        const elapsedTimeMinutes = elapsedTime / 60;

        // Live WPM
        const liveWpm = elapsedTimeMinutes > 0 ? (typedChars / 5) / elapsedTimeMinutes : 0;
        setWpm(Math.round(liveWpm > 0 ? liveWpm : 0));

        // Live Accuracy (character-based)
        let correctChars = 0;
        for (let i = 0; i < typedChars; i++) {
            if (typedText[i] === originalText[i]) {
                correctChars++;
            }
        }
        const baseAccuracy = typedChars > 0 ? (correctChars / typedChars) * 100 : 100;
        const penalty = correctedErrors * ACCURACY_PENALTY_PER_BACKSPACE;
        const liveAccuracy = Math.max(0, baseAccuracy - penalty);
        setAccuracy(Math.round(liveAccuracy));

    }, [typedText, originalText, elapsedTime, correctedErrors]);

    const calculateFinalScore = useCallback(() => {
        const typedChars = typedText.length;
        const elapsedTimeMinutes = Math.max(elapsedTime / 60, 1 / 60);

        // Final WPM
        const finalWpm = (typedChars / 5) / elapsedTimeMinutes;
        setWpm(Math.round(finalWpm > 0 ? finalWpm : 0));

        // Final Accuracy (character-based)
        let correctChars = 0;
        let uncorrectedErrors = 0;
        for (let i = 0; i < originalText.length; i++) {
            if (typedText[i] === originalText[i]) {
                correctChars++;
            } else {
                uncorrectedErrors++;
            }
        }
        const baseAccuracy = typedChars > 0 ? (correctChars / originalText.length) * 100 : 0;
        const penalty = correctedErrors * ACCURACY_PENALTY_PER_BACKSPACE;
        const finalAccuracy = Math.max(0, Math.round(baseAccuracy - penalty));
        setAccuracy(finalAccuracy);

        // Final Score
        const complexityMultiplier = calculateComplexity(originalText);
        const finalScore = Math.floor((finalWpm * (finalAccuracy / 100)) * complexityMultiplier * 100);
        setScore(finalScore);

        // Anti-cheat check
        if (finalWpm > MAX_WPM_LIMIT) {
            setIsCheating(true);
        }

        setFinalScoreData({
            wpm: Math.round(finalWpm),
            accuracy: finalAccuracy,
            score: finalScore,
            uncorrectedErrors: uncorrectedErrors,
            correctedErrors: correctedErrors,
            timeTaken: `${Math.round(elapsedTime)}s`,
            challengeWordCount: originalText.split(/\s+/).filter(Boolean).length,
            challengeText: originalText,
            difficulty: difficulty,
            complexityMultiplier: complexityMultiplier,
            userPhotoUrl: userPhotoUrl,
        });

    }, [typedText, originalText, elapsedTime, correctedErrors, difficulty, userPhotoUrl]);

    useEffect(() => {
        if (isTestFinished) {
            calculateFinalScore();
        } else {
            calculateLiveMetrics();
        }
    }, [isTestFinished, calculateFinalScore, calculateLiveMetrics]);
    
    const resetScoring = () => {
        setWpm(0);
        setAccuracy(100);
        setScore(0);
        setIsCheating(false);
        setFinalScoreData(null);
    };

    return { wpm, accuracy, score, isCheating, finalScoreData, resetScoring };
}
