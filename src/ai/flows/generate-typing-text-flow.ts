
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

// Input schema for the exported flow function
const GenerateTypingTextInputSchema = z.object({
  language: z.string().optional().describe('The language for the typing text (e.g., "en", "es", "fr", "it", "de", "pt"). Defaults to English if not provided.'),
});
export type GenerateTypingTextInput = z.infer<typeof GenerateTypingTextInputSchema>;

// Output schema for the flow function
const GenerateTypingTextOutputSchema = z.object({
  text: z.string().describe('A single paragraph of text suitable for a typing test, between 250 and 350 characters long, sourced from a wide variety of public domain texts, encyclopedia excerpts, classic literature, or factual articles in the specified language, with varied punctuation and no markdown formatting.'),
});
export type GenerateTypingTextOutput = z.infer<typeof GenerateTypingTextOutputSchema>;

// Internal schema for the prompt's direct input, including the topic hint
const PromptInputSchema = z.object({
  language: z.string().optional(),
  topicHint: z.string().optional().describe('A randomly selected word to inspire thematic diversity in the generated text, without being explicitly part of the output.'),
});

const DIVERSE_TOPIC_HINTS = [
  "technology", "history", "nature", "philosophy", "art", "space", "ocean", 
  "adventure", "mystery", "innovation", "culture", "language", "music", 
  "dreams", "journey", "discovery", "science", "literature", "mythology",
  "architecture", "cinema", "sports", "food", "travel", "comedy", "poetry",
  "biology", "chemistry", "physics", "mathematics", "economics", "psychology",
  "sociology", "astronomy", "botany", "zoology", "geography", "exploration",
  "invention", "freedom", "justice", "community", "silence", "sound", "color",
  "future", "past", "memory", "friendship", "challenge", "growth", "wisdom",
  "ecology", "genetics", "robotics", "cybersecurity", "democracy", "myth",
  "folklore", "sustainability", "energy", "communication", "education", "health"
];

export async function generateTypingText(input: GenerateTypingTextInput): Promise<GenerateTypingTextOutput> {
  return generateTypingTextFlow(input);
}

const typingTextPrompt = ai.definePrompt({
  name: 'generateTypingTextPrompt',
  input: {schema: PromptInputSchema}, // Prompt uses the internal schema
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

CRITICALLY IMPORTANT: You MUST ensure that EACH generated text is unique and significantly different from any text you have generated in previous requests, even if the language and topic hint are the same. Avoid repetition at all costs. Strive for novelty in every response.

If a topic hint is provided (Topic Hint: {{{topicHint}}}), use it as a subtle source of inspiration to guide the theme or subject matter of the text. DO NOT explicitly mention the topic hint in your output. The hint is to encourage variety. Prioritize all other constraints (length, character variety, overall uniqueness). If no hint is provided, generate from a general pool.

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
Topic Hint: {{{topicHint}}}
`,
  config: {
    temperature: 0.95, // Slightly increased temperature for more diversity
  }
});

const generateTypingTextFlow = ai.defineFlow(
  {
    name: 'generateTypingTextFlow',
    inputSchema: GenerateTypingTextInputSchema, // External flow input
    outputSchema: GenerateTypingTextOutputSchema,
  },
  async (input) => {
    // Ensure language defaults to 'en' if not provided.
    const language = input.language || 'en';
    
    // Randomly select a topic hint
    const randomTopicHint = DIVERSE_TOPIC_HINTS[Math.floor(Math.random() * DIVERSE_TOPIC_HINTS.length)];

    const promptInputForLLM = { 
      language: language,
      topicHint: randomTopicHint 
    };
    
    const {output} = await typingTextPrompt(promptInputForLLM);
    if (!output) {
      throw new Error("Failed to generate typing text. No output from AI.");
    }
    return output;
  }
);

