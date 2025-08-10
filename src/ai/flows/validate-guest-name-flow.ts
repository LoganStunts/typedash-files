
'use server';
/**
 * @fileOverview A Genkit flow to validate a guest's chosen display name.
 * It checks for appropriateness only, not uniqueness.
 *
 * - validateGuestName - The main function to validate a guest name.
 * - ValidateGuestNameInput - The input type for the validation function.
 * - ValidateGuestNameOutput - The return type for the validation function.
 */

import { z } from 'genkit';
import { moderateText } from './moderate-text-flow';

export const ValidateGuestNameInputSchema = z.object({
  name: z.string().describe('The display name to validate for appropriateness.'),
});
export type ValidateGuestNameInput = z.infer<typeof ValidateGuestNameInputSchema>;

export const ValidateGuestNameOutputSchema = z.object({
  isValid: z.boolean().describe('A boolean that is true if the name is appropriate.'),
  reason: z.string().optional().describe('If the name is not appropriate, a brief, user-friendly explanation.'),
});
export type ValidateGuestNameOutput = z.infer<typeof ValidateGuestNameOutputSchema>;

export async function validateGuestName(input: ValidateGuestNameInput): Promise<ValidateGuestNameOutput> {
  // Step 1: Basic validation (length)
  if (!input.name || input.name.trim().length < 3) {
    return { isValid: false, reason: "Name must be at least 3 characters long." };
  }
  if (input.name.trim().length > 20) {
    return { isValid: false, reason: "Name must be 20 characters or less." };
  }

  // Step 2: Check for appropriateness (profanity, etc.) using the existing moderation flow.
  const moderationResult = await moderateText({ text: input.name });
  if (!moderationResult.isAppropriate) {
    return { isValid: false, reason: moderationResult.reason };
  }

  // If all checks pass, the name is valid for a guest.
  return { isValid: true };
}
