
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

// Input and Output types can be exported as they are TypeScript types, not runtime objects.
export type ValidateGuestNameInput = { name: string; };
export type ValidateGuestNameOutput = { isValid: boolean; reason?: string; };

export async function validateGuestName(input: ValidateGuestNameInput): Promise<ValidateGuestNameOutput> {
  
  // Schemas are defined inside the function to avoid exporting them from a 'use server' file.
  const ValidateGuestNameInputSchema = z.object({
    name: z.string().describe('The display name to validate for appropriateness.'),
  });
  
  // Basic validation (length)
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

  // Use the schema to ensure the input for the next step is correct
  const parsedInput = ValidateGuestNameInputSchema.safeParse(input);
  if (!parsedInput.success) {
    return { isValid: false, reason: "Invalid input format." };
  }

  // Step 2: Check for appropriateness (profanity, etc.) using the existing moderation flow.
  const moderationResult = await moderateText({ text: parsedInput.data.name });
  if (!moderationResult.isAppropriate) {
    return { isValid: false, reason: moderationResult.reason };
  }

  // If all checks pass, the name is valid for a guest.
  return { isValid: true };
}
