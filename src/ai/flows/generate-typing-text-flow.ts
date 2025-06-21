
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
  difficulty: z.enum(['beginner', 'intermediate', 'expert']).optional().describe('The difficulty level of the text.'),
});
export type GenerateTypingTextInput = z.infer<typeof GenerateTypingTextInputSchema>;

// Output schema for the flow function
const GenerateTypingTextOutputSchema = z.object({
  text: z.string().describe('A single paragraph of text suitable for a typing test, based on the provided difficulty and language constraints, with varied punctuation and no markdown formatting.'),
});
export type GenerateTypingTextOutput = z.infer<typeof GenerateTypingTextOutputSchema>;

// Internal schema for the prompt's direct input, including the topic hint
const PromptInputSchema = z.object({
  language: z.string().optional(),
  topicHint: z.string().optional().describe('A randomly selected word to inspire thematic diversity in the generated text, without being explicitly part of the output.'),
  difficultyInstructions: z.string().describe('Detailed instructions for the AI based on the chosen difficulty.'),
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
  input: {schema: PromptInputSchema},
  output: {schema: GenerateTypingTextOutputSchema},
  prompt: `You are an assistant that provides text for typing speed tests.
Your goal is to generate a single paragraph of text suitable for a typing test based on the provided constraints.

{{{difficultyInstructions}}}

The text should be sourced from a VERY WIDE and DIVERSE range of materials. Act as if you have access to a vast library of texts.
Consider drawing inspiration from:
- Excerpts from classic literature (e.g., novels, short stories in the public domain)
- Snippets from factual articles (e.g., science, history, nature, technology)
- Passages from famous historical speeches
- Informative content from encyclopedia-like sources

CRITICALLY IMPORTANT: You MUST ensure that EACH generated text is unique and significantly different from any text you have generated in previous requests, even if the language and topic hint are the same. Avoid repetition at all costs. Strive for novelty in every response.

If a topic hint is provided (Topic Hint: {{{topicHint}}}), use it as a subtle source of inspiration to guide the theme or subject matter of the text. DO NOT explicitly mention the topic hint in your output. The hint is to encourage variety. Prioritize all other constraints first.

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
    const difficulty = input.difficulty || 'intermediate';

    let difficultyInstructions = '';
    switch (difficulty) {
      case 'beginner':
        difficultyInstructions = 'Generate a SIMPLE text. It must be between 150 and 200 characters long. Use common vocabulary and short sentences. Only use basic punctuation like commas and periods.';
        break;
      case 'expert':
        difficultyInstructions = 'Generate a COMPLEX and CHALLENGING text. It must be between 350 and 450 characters. Use sophisticated vocabulary, complex sentence structures, and a wide array of punctuation including colons, semicolons, and quotation marks.';
        break;
      case 'intermediate':
      default:
        difficultyInstructions = 'Generate a text of moderate complexity. It must be between 250 and 350 characters long. It should contain a mix of common and less common words, and include varied punctuation like commas, periods, semicolons, or question marks.';
        break;
    }
    
    // Randomly select a topic hint
    const randomTopicHint = DIVERSE_TOPIC_HINTS[Math.floor(Math.random() * DIVERSE_TOPIC_HINTS.length)];

    const promptInputForLLM = { 
      language: language,
      topicHint: randomTopicHint,
      difficultyInstructions: difficultyInstructions
    };
    
    const {output} = await typingTextPrompt(promptInputForLLM);
    if (!output) {
      throw new Error("Failed to generate typing text. No output from AI.");
    }
    
    // Normalize punctuation to avoid issues with smart quotes/dashes that don't match standard keyboard characters.
    const normalizedText = output.text
      .replace(/[\u2018\u2019\u201A]/g, "'") // Replace single smart quotes
      .replace(/[\u201C\u201D\u201E]/g, '"') // Replace double smart quotes
      .replace(/[\u2013\u2014]/g, "-");      // Replace en/em dashes with a standard hyphen

    return { text: normalizedText };
  }
);
