
'use server';
/**
 * @fileOverview A Genkit flow to validate a user's chosen display name.
 * It checks for appropriateness and uniqueness.
 *
 * - validateUserName - The main function to validate a name.
 * - ValidateUserNameInput - The input type for the validation function.
 * - ValidateUserNameOutput - The return type for the validation function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { isDisplayNameUnique } from '@/services/userService';
import { moderateText } from './moderate-text-flow';

const ValidateUserNameInputSchema = z.object({
  name: z.string().describe('The display name to validate.'),
  userIdToExclude: z.string().optional().describe('A user ID to exclude from the uniqueness check, typically the current user.'),
});
export type ValidateUserNameInput = z.infer<typeof ValidateUserNameInputSchema>;

const ValidateUserNameOutputSchema = z.object({
  isValid: z.boolean().describe('A boolean that is true if the name is both appropriate and unique.'),
  reason: z.string().optional().describe('If the name is not valid, a brief, user-friendly explanation.'),
});
export type ValidateUserNameOutput = z.infer<typeof ValidateUserNameOutputSchema>;

export async function validateUserName(input: ValidateUserNameInput): Promise<ValidateUserNameOutput> {
  return validateUserNameFlow(input);
}

const validateUserNameFlow = ai.defineFlow(
  {
    name: 'validateUserNameFlow',
    inputSchema: ValidateUserNameInputSchema,
    outputSchema: ValidateUserNameOutputSchema,
  },
  async (input) => {
    // Step 1: Basic validation (length)
    if (!input.name || input.name.trim().length < 3) {
      return { isValid: false, reason: "Name must be at least 3 characters long." };
    }
    if (input.name.trim().length > 16) {
      return { isValid: false, reason: "Name must be 16 characters or less." };
    }

    // New validation: Check for allowed characters (now allows spaces)
    const nameRegex = /^[a-zA-Z0-9 _-]+$/;
    if (!nameRegex.test(input.name)) {
      return { isValid: false, reason: "Use only letters, numbers, spaces, hyphens, and underscores." };
    }

    // Step 2: Check for appropriateness (profanity, etc.)
    const moderationResult = await moderateText({ text: input.name });
    if (!moderationResult.isAppropriate) {
      return { isValid: false, reason: moderationResult.reason };
    }

    // Step 3: Check for uniqueness in the database
    const isUnique = await isDisplayNameUnique(input.name, input.userIdToExclude);
    if (!isUnique) {
      return { isValid: false, reason: "This name is already taken. Please choose another." };
    }

    // If all checks pass, the name is valid
    return { isValid: true };
  }
);
