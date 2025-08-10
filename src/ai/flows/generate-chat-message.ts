// The generateChatMessage flow uses an LLM to generate natural, contextual chat messages when returning search results.
// - generateChatMessage - A function that creates human-like introductory messages for place search results.
// - GenerateChatMessageInput - The input type for the generateChatMessage function.
// - GenerateChatMessageOutput - The return type for the generateChatMessage function.
'use server';

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateChatMessageInputSchema = z.object({
  query: z.string().describe('The original user query.'),
  placeType: z.string().describe('The type of place that was searched for.'),
  locationName: z.string().describe('The name of the location/area where places were found.'),
  resultCount: z.number().describe('The number of places found.'),
  useCurrentUserLocation: z.boolean().describe('Whether the search used current user location.'),
});
export type GenerateChatMessageInput = z.infer<typeof GenerateChatMessageInputSchema>;

const GenerateChatMessageOutputSchema = z.object({
  message: z.string().describe('A natural, conversational message introducing the search results.'),
});
export type GenerateChatMessageOutput = z.infer<typeof GenerateChatMessageOutputSchema>;

export async function generateChatMessage(input: GenerateChatMessageInput): Promise<GenerateChatMessageOutput> {
  try {
    console.log('Generating chat message for:', input);
    const result = await generateChatMessageFlow(input);
    console.log('Generated chat message:', result);
    return result;
  } catch (error) {
    console.error('Error in generateChatMessage:', error);
    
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
    
    // For other errors, fallback to simple message
    const locationText = input.useCurrentUserLocation ? "di sekitar lokasi Anda" : `di area ${input.locationName}`;
    return {
      message: `Saya menemukan ${input.resultCount} ${input.placeType} ${locationText}. Berikut rekomendasinya:`
    };
  }
}

const prompt = ai.definePrompt({
  name: 'generateChatMessagePrompt',
  input: {schema: GenerateChatMessageInputSchema},
  output: {schema: GenerateChatMessageOutputSchema},
  prompt: `You are a helpful, friendly Indonesian assistant that introduces search results in a natural, conversational way.

Your task is to create a short, natural message that introduces the places found based on the user's search.
You can use emoji in your message.

Context:
- User query: "{{query}}"
- Place type found: {{placeType}}
- Location: {{locationName}}
- Number of results: {{resultCount}}
- Used current location: {{useCurrentUserLocation}}

Guidelines:
1. Write in natural, conversational Indonesian
2. Be warm and helpful, but not overly enthusiastic
3. Keep it concise (1-2 sentences max)
4. Translate place types to natural Indonesian (e.g., "restaurant" → "restoran", "cafe" → "kafe")
5. Acknowledge the search location contextually
6. Don't be repetitive with obvious information
7. Use variety - not always the same pattern
8. Sound human and natural, not robotic

Examples of good messages (vary your approach):
- "Berikut beberapa restoran yang bagus di Jakarta Selatan:"
- "Saya menemukan 5 kafe menarik di sekitar Anda:"
- "Ada 3 apotek yang bisa Anda kunjungi di Bandung:"
- "Ini dia pilihan gym terbaik di area Surabaya:"
- "Menemukan beberapa tempat makan enak di Yogyakarta nih:"
- "Ada {{resultCount}} {{placeType}} yang recommended di {{locationName}}:"
- "Yuk, cek {{placeType}} pilihan di {{locationName}}:"
- "{{resultCount}} {{placeType}} terbaik di {{locationName}} buat Anda:"

Note: Be creative and natural. Don't always follow the same pattern. Consider:
- The specific place type being searched
- Whether it's a practical need (pharmacy, hospital) vs leisure (cafe, restaurant)
- The location context (current location vs specific city)
- The number of results found

Generate a natural, contextual message introducing these search results.`,
});

const generateChatMessageFlow = ai.defineFlow(
  {
    name: 'generateChatMessageFlow',
    inputSchema: GenerateChatMessageInputSchema,
    outputSchema: GenerateChatMessageOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
