'use server';
/**
 * @fileOverview A Genkit flow to analyze a user's typing rhythm and provide feedback.
 *
 * - analyzeTypingRhythm - Analyzes keystroke timing to give feedback on pacing.
 * - AnalyzeTypingRhythmInput - The input type for the flow.
 * - AnalyzeTypingRhythmOutput - The return type for the flow.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const KeystrokeEventSchema = z.object({
  key: z.string().describe('The key that was pressed (e.g., "a", " ", "Backspace").'),
  timestamp: z.number().describe('The timestamp of the keystroke in milliseconds, relative to the start of the test.'),
});

export const AnalyzeTypingRhythmInputSchema = z.object({
  events: z.array(KeystrokeEventSchema).describe('A chronological array of keystroke events.'),
  originalText: z.string().describe('The full, original text of the typing challenge.'),
  durationSeconds: z.number().describe('The total duration of the typing test in seconds.'),
});
export type AnalyzeTypingRhythmInput = z.infer<typeof AnalyzeTypingRhythmInputSchema>;

export const AnalyzeTypingRhythmOutputSchema = z.object({
  rhythmFeedback: z.string().describe('A single, concise sentence providing constructive feedback on the user\'s typing rhythm. Focus on consistency, flow, and pauses. Be encouraging.'),
  positiveReinforcement: z.string().optional().describe('A very short, positive, and encouraging phrase about their performance (e.g., "Great focus!", "Nice and steady!").'),
});
export type AnalyzeTypingRhythmOutput = z.infer<typeof AnalyzeTypingRhythmOutputSchema>;


export async function analyzeTypingRhythm(input: AnalyzeTypingRhythmInput): Promise<AnalyzeTypingRhythmOutput> {
  // Basic validation to prevent calling the AI with empty or insufficient data.
  if (input.events.length < 10) {
    return { rhythmFeedback: "Complete a longer test to get detailed rhythm feedback." };
  }
  return analyzeTypingRhythmFlow(input);
}


const rhythmAnalysisPrompt = ai.definePrompt({
  name: 'rhythmAnalysisPrompt',
  input: {schema: AnalyzeTypingRhythmInputSchema},
  output: {schema: AnalyzeTypingRhythmOutputSchema},
  prompt: `You are a typing coach analyzing a user's performance in a typing test. Your goal is to provide feedback on their typing rhythm and consistency.

Analyze the provided JSON array of keystroke events. Each event has a 'key' and a 'timestamp' (in milliseconds since the test started). The total test duration was {{{durationSeconds}}} seconds.

Based on the timestamps, identify patterns in the user's typing rhythm. Consider the following:
- General consistency: Is the time between keystrokes relatively stable?
- Pauses: Are there significant pauses? Do they occur after specific punctuation (periods, commas), at the beginning/end of words, or after capital letters?
- Bursts of speed: Are there sections where the user types much faster, followed by periods of hesitation?
- Backspace usage: Do pauses correlate with pressing 'Backspace'?

Based on your analysis, generate:
1.  'rhythmFeedback': A single, concise, and constructive sentence. It should be encouraging and offer a clear, actionable insight.
    - Good example: "You have a solid, consistent pace but seem to pause briefly after typing commas."
    - Good example: "Your typing shows great rhythm, with very few hesitations between words."
    - Bad example: "Your speed is inconsistent and you pause a lot." (Not constructive)
2.  'positiveReinforcement': A very short, encouraging phrase. If there's nothing specific to praise, you can omit this.
    - Example: "Excellent flow!"
    - Example: "Kept a great pace!"

Do not mention specific millisecond values. Focus on observable patterns and actionable advice.

Analyze the following performance:
Original Text: "{{{originalText}}}"
Keystroke Events:
{{{jsonStringify events}}}
`,
  config: {
    temperature: 0.4,
  },
});

const analyzeTypingRhythmFlow = ai.defineFlow(
  {
    name: 'analyzeTypingRhythmFlow',
    inputSchema: AnalyzeTypingRhythmInputSchema,
    outputSchema: AnalyzeTypingRhythmOutputSchema,
  },
  async (input) => {
    // The prompt expects the events as a JSON string.
    const promptInput = {
      ...input,
      events: input.events,
    };
    
    try {
        const {output} = await rhythmAnalysisPrompt(promptInput);

        if (!output) {
            throw new Error("The AI model did not return any output.");
        }

        return output;
    } catch (error) {
        console.error("Error in rhythm analysis flow:", error);
        // Return a safe, neutral feedback in case of an error.
        return { rhythmFeedback: "Keep practicing to improve your typing consistency and speed!" };
    }
  }
);
