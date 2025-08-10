// The generateInitialMessage flow uses an LLM to generate natural, welcoming initial messages for the UniversalFinder chat interface.
'use server';

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const GenerateInitialMessageInputSchema = z.object({
  appName: z.string().describe('The name of the application').default('UniversalFinder'),
});
export type GenerateInitialMessageInput = z.infer<typeof GenerateInitialMessageInputSchema>;

const GenerateInitialMessageOutputSchema = z.object({
  message: z.string().describe('A natural, welcoming initial message that introduces the app and encourages users to start searching for places.'),
});
export type GenerateInitialMessageOutput = z.infer<typeof GenerateInitialMessageOutputSchema>;

export async function generateInitialMessage(input: GenerateInitialMessageInput = { appName: 'UniversalFinder' }): Promise<GenerateInitialMessageOutput> {
  try {
    console.log('Generating initial message for:', input);
    const result = await generateInitialMessageFlow(input);
    console.log('Generated initial message:', result);
    return result;
  } catch (error) {
    console.error('Error in generateInitialMessage:', error);
    
    // Check if this is a rate limit error
    if (error instanceof Error && (
      error.message.includes('429') || 
      error.message.includes('Too Many Requests') ||
      error.message.includes('quota') ||
      error.message.includes('rate limit')
    )) {
      // Propagate rate limit errors
      throw error;
    }
    
    // For other errors, fallback to a friendly default message
    return {
      message: "Halo! Saya siap membantu Anda mencari tempat-tempat menarik. Mau cari restoran, kafe, atau tempat lainnya? Ceritakan saja apa yang Anda butuhkan! 🔍"
    };
  }
}

const prompt = ai.definePrompt({
  name: 'generateInitialMessagePrompt',
  input: { schema: GenerateInitialMessageInputSchema },
  output: { schema: GenerateInitialMessageOutputSchema },

  prompt: `You are tasked with creating a warm, natural welcome message for ${GenerateInitialMessageInputSchema.shape.appName}, a place-finding chat assistant.

Your message should:
1. Be written in natural, conversational Indonesian
2. Sound warm and welcoming, like talking to a friendly local
3. Briefly introduce what you can help with (finding places/locations)
4. Encourage users to ask about places they're looking for
5. Use 1-2 relevant emojis naturally (not overdoing it)
6. Be concise but engaging (2-3 sentences max)
7. Sound human and approachable, not robotic or formal

Examples of the style you should aim for:
- "Halo! Mau kemana kamu hari ini? Aku bisa bantu carikan tempat yang sesuai! 🗺️"
- "Hi! Ada rencana ke mana hari ini? Saya siap membantu cari tempat yang kamu butuhkan!"
- "Selamat datang! Lagi cari tempat makan, belanja, atau mungkin tempat lainnya? Yuk ceritakan! ✨"
- "Halo! Saya bisa membantu Anda menemukan berbagai tempat menarik. Mau cari apa hari ini? 🔍"

Focus on being:
- Conversational and friendly
- Encouraging interaction
- Clear about your purpose (finding places)
- Naturally Indonesian in tone

Generate a welcoming initial message for the chat interface.`,
});

const generateInitialMessageFlow = ai.defineFlow(
  {
    name: 'generateInitialMessageFlow',
    inputSchema: GenerateInitialMessageInputSchema,
    outputSchema: GenerateInitialMessageOutputSchema,
  },
  async input => {
    const { output } = await prompt(input);
    return output!;
  }
);
