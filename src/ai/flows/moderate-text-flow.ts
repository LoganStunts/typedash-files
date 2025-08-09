
'use server';
/**
 * @fileOverview A Genkit flow to moderate user-inputted text for profanity.
 *
 * - moderateText - Checks if a string contains inappropriate content.
 * - ModerateTextInput - The input type for the moderateText function.
 * - ModerateTextOutput - The return type for the moderateText function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

export const ModerateTextInputSchema = z.object({
  text: z.string().describe('The text to be moderated for profanity and appropriateness.'),
});
export type ModerateTextInput = z.infer<typeof ModerateTextInputSchema>;

export const ModerateTextOutputSchema = z.object({
  isAppropriate: z.boolean().describe('A boolean that is true if the text is appropriate and false if it contains profanity or is otherwise inappropriate.'),
  reason: z.string().optional().describe('If the text is inappropriate, a brief, user-friendly explanation of why (e.g., "Contains profane language.").'),
});
export type ModerateTextOutput = z.infer<typeof ModerateTextOutputSchema>;

export async function moderateText(input: ModerateTextInput): Promise<ModerateTextOutput> {
  return moderateTextFlow(input);
}

const moderateTextPrompt = ai.definePrompt({
  name: 'moderateTextPrompt',
  input: {schema: ModerateTextInputSchema},
  output: {schema: ModerateTextOutputSchema},
  prompt: `You are a content moderator for a typing game called TypeDash. Your task is to check if a proposed username or display name is appropriate for a general audience.

The name should be rejected if it contains any of the following:
- Profanity or swear words in any language.
- Hate speech, slurs, or discriminatory language.
- Sexually explicit content.
- References to violence or illegal activities.

Analyze the following text: "{{{text}}}"

If the text is appropriate, set 'isAppropriate' to true.
If the text is inappropriate, set 'isAppropriate' to false and provide a brief, family-friendly reason (e.g., "Please choose a name without profanity."). Do not repeat the inappropriate word in your reason.
`,
  config: {
    temperature: 0.2, // Low temperature for consistent moderation
    safetySettings: [
        { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_NONE' },
        { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_NONE' },
        { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_NONE' },
        { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_NONE' },
    ]
  },
});

const moderateTextFlow = ai.defineFlow(
  {
    name: 'moderateTextFlow',
    inputSchema: ModerateTextInputSchema,
    outputSchema: ModerateTextOutputSchema,
  },
  async (input) => {
    // A simple client-side check for empty or very short strings to save an API call.
    if (!input.text || input.text.trim().length < 2) {
      return { isAppropriate: false, reason: "Name must be at least 2 characters long." };
    }
    
    const {output} = await moderateTextPrompt(input);
    if (!output) {
      // In case the AI fails to respond, we default to flagging the name as inappropriate.
      return { isAppropriate: false, reason: "Could not verify the name. Please try another." };
    }

    return output;
  }
);
