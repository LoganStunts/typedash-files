
'use server';
/**
 * @fileOverview A Genkit flow to generate text for typing tests.
 *
 * - generateTypingText - A function that generates a paragraph of text.
 * - GenerateTypingTextInput - The input type, optionally takes a language.
 * - GenerateTypingTextOutput - The return type, containing the generated text.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

// Input schema
const GenerateTypingTextInputSchema = z.object({
  language: z.string().optional().describe('The language for the typing text (e.g., "en", "es", "fr", "it", "de", "pt"). Defaults to English if not provided.'),
});
export type GenerateTypingTextInput = z.infer<typeof GenerateTypingTextInputSchema>;

// Output schema
const GenerateTypingTextOutputSchema = z.object({
  text: z.string().describe('A single paragraph of text suitable for a typing test, between 250 and 350 characters long, sourced from a wide variety of public domain texts, encyclopedia excerpts, classic literature, or factual articles in the specified language, with varied punctuation and no markdown formatting.'),
});
export type GenerateTypingTextOutput = z.infer<typeof GenerateTypingTextOutputSchema>;

export async function generateTypingText(input: GenerateTypingTextInput): Promise<GenerateTypingTextOutput> {
  return generateTypingTextFlow(input);
}

const typingTextPrompt = ai.definePrompt({
  name: 'generateTypingTextPrompt',
  input: {schema: GenerateTypingTextInputSchema},
  output: {schema: GenerateTypingTextOutputSchema},
  prompt: `You are an assistant that provides text for typing speed tests.
Your goal is to generate a single paragraph of text suitable for a typing test.

The text should be sourced from a VERY WIDE and DIVERSE range of materials. Act as if you have access to a vast library of texts.
Consider drawing inspiration from:
- Excerpts from classic literature (e.g., novels, short stories in the public domain)
- Snippets from factual articles (e.g., science, history, nature, technology)
- Passages from famous historical speeches
- Informative content from encyclopedia-like sources
- Short, accessible excerpts from philosophical writings
- Brief, readable selections from historical documents or manifestos

CRITICALLY IMPORTANT: You MUST ensure that EACH generated text is unique and significantly different from any text you have generated in previous requests, even if the language is the same. Avoid repetition at all costs. Strive for novelty in every response.

It must be between 250 and 350 characters long.
It should contain a mix of common and less common words for the specified language.
It should include varied punctuation such as commas, periods, and potentially semicolons, exclamation marks, or question marks, appropriate for the language.
Do not use any markdown or special formatting (like bolding, italics, or lists).
You must return the generated text in the 'text' field of your JSON output.

Generate the text in the language specified by the 'language' input. If 'language' is not provided or is 'en', generate text in English.
Ensure you use appropriate accents, special characters, and punctuation for the requested language. Examples:
- For Spanish (es): ñ, á, é, í, ó, ú, ¿, ¡
- For French (fr): ç, é, à, è, ù, â, ê, î, ô, û, ë, ï, ü, œ
- For German (de): ä, ö, ü, ß
- For Italian (it): à, è, é, ì, ò, ó, ù
- For Portuguese (pt): ç, á, â, ã, à, é, ê, í, ó, ô, õ, ú

Language: {{{language}}}
`,
  config: {
    temperature: 0.9, // Higher temperature for more diverse outputs
  }
});

const generateTypingTextFlow = ai.defineFlow(
  {
    name: 'generateTypingTextFlow',
    inputSchema: GenerateTypingTextInputSchema,
    outputSchema: GenerateTypingTextOutputSchema,
  },
  async (input) => {
    // Ensure language defaults to 'en' if not provided, for the prompt logic.
    const promptInput = { ...input, language: input.language || 'en' };
    const {output} = await typingTextPrompt(promptInput);
    if (!output) {
      throw new Error("Failed to generate typing text. No output from AI.");
    }
    return output;
  }
);

