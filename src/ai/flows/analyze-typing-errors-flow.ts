'use server';
/**
 * @fileOverview A Genkit flow to analyze a user's typing errors and generate personalized practice.
 *
 * - analyzeTypingErrors - Analyzes keystroke data to find error patterns and creates practice material.
 * - AnalyzeTypingErrorsInput - The input type for the flow.
 * - AnalyzeTypingErrorsOutput - The return type for the flow.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const KeystrokeErrorSchema = z.object({
  expectedChar: z.string().describe('The character the user was supposed to type.'),
  actualChar: z.string().describe('The character the user actually typed.'),
  word: z.string().describe('The word in which the error occurred.'),
  position: z.number().describe('The character index within the word where the error occurred.'),
});

export const AnalyzeTypingErrorsInputSchema = z.object({
  errors: z.array(KeystrokeErrorSchema).describe('An array of specific errors made by the user.'),
  originalText: z.string().describe('The full, original text of the typing challenge.'),
  wpm: z.number().describe('The final words-per-minute score.'),
});
export type AnalyzeTypingErrorsInput = z.infer<typeof AnalyzeTypingErrorsInputSchema>;

export const AnalyzeTypingErrorsOutputSchema = z.object({
  errorAnalysis: z.string().describe("A single, concise, and constructive sentence analyzing the user's primary error pattern. Focus on the most common type of mistake. Be encouraging."),
  customPracticeSentence: z.string().describe("A short, custom-generated sentence specifically designed to help the user practice their most common mistake. This sentence should be rich with the letters or patterns they struggle with."),
});
export type AnalyzeTypingErrorsOutput = z.infer<typeof AnalyzeTypingErrorsOutputSchema>;


export async function analyzeTypingErrors(input: AnalyzeTypingErrorsInput): Promise<AnalyzeTypingErrorsOutput | null> {
  // Basic validation to prevent calling the AI with no errors.
  if (input.errors.length < 2) {
    return null;
  }
  return analyzeTypingErrorsFlow(input);
}


const errorAnalysisPrompt = ai.definePrompt({
  name: 'errorAnalysisPrompt',
  input: {schema: AnalyzeTypingErrorsInputSchema},
  output: {schema: AnalyzeTypingErrorsOutputSchema},
  prompt: `You are a typing coach. Your task is to analyze a user's typing errors from a test and provide personalized feedback and a custom practice sentence. The user's WPM was {{{wpm}}}.

Analyze the provided JSON array of error events. Each event details a specific mistake.
Based on this data, identify the most significant and frequent error pattern. Common patterns include:
- Transposition: Swapping adjacent letters (e.g., typing 'teh' for 'the').
- Homophone/Similar-sounding: Typing a word that sounds similar (e.g., 'their' for 'there').
- Specific letter confusion: Consistently mistyping one letter for another (e.g., 'e' for 'i').
- Punctuation/Capitalization: Missing or incorrectly adding punctuation or shifts.
- Hand/Finger fatigue: Errors concentrated on one side of the keyboard (e.g., mistyping 'o' for 'p').

Based on the most prominent pattern, you will generate:
1. 'errorAnalysis': A single, concise, and encouraging sentence that identifies the main weakness without being overly critical.
   - Good example: "You're typing at a great pace, and it looks like you most frequently swap the letters 'i' and 'o'."
   - Good example: "It seems your fingers sometimes get ahead of themselves, leading to swapped letters like in 'from' vs. 'form'."
   - Bad example: "You make a lot of mistakes with vowels." (Not specific enough)
2. 'customPracticeSentence': A new, short sentence (around 10-15 words) that is specifically crafted to drill the user on their main weakness. For example, if they confuse 'e' and 'i', the sentence should be rich in words containing 'e' and 'i'. If they struggle with capitalization, include several capitalized words.

Analyze the following performance:
Original Text: "{{{originalText}}}"
Keystroke Errors:
{{{jsonStringify errors}}}
`,
  config: {
    temperature: 0.5,
  },
});

const analyzeTypingErrorsFlow = ai.defineFlow(
  {
    name: 'analyzeTypingErrorsFlow',
    inputSchema: AnalyzeTypingErrorsInputSchema,
    outputSchema: z.nullable(AnalyzeTypingErrorsOutputSchema),
  },
  async (input) => {    
    try {
        const {output} = await errorAnalysisPrompt(input);
        return output || null;
    } catch (error) {
        console.error("Error in error analysis flow:", error);
        // Return null in case of an error to indicate no feedback is available.
        return null;
    }
  }
);
