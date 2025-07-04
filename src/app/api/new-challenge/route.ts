import { NextResponse } from 'next/server';
import { generateTypingText } from '@/ai/flows/generate-typing-text-flow';
import type { Difficulty } from '@/types';

export async function GET() {
  try {
    // Practice mode is user-selected only, not for background pre-fetch.
    const difficulties: Difficulty[] = ['beginner', 'intermediate', 'expert'];
    const randomDifficulty = difficulties[Math.floor(Math.random() * difficulties.length)];

    const result = await generateTypingText({ difficulty: randomDifficulty });
    
    if (!result || !result.text) {
        throw new Error("Failed to generate text from AI flow.");
    }

    return NextResponse.json({ text: result.text, difficulty: randomDifficulty });
  } catch (error) {
    console.error('API Error fetching new challenge:', error);
    const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred';
    return NextResponse.json({ error: `Failed to generate text: ${errorMessage}` }, { status: 500 });
  }
}
