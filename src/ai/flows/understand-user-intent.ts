// The understandUserIntent flow uses an LLM to understand the user's intent and determine the type of place they are looking for and the location they are interested in.
// - understandUserIntent - A function that handles the intent understanding process.
// - UnderstandUserIntentInput - The input type for the understandUserIntent function.
// - UnderstandUserIntentOutput - The return type for the understandUserIntent function.
'use server';

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const UnderstandUserIntentInputSchema = z.object({
  query: z.string().describe('The user query.'),
});
export type UnderstandUserIntentInput = z.infer<typeof UnderstandUserIntentInputSchema>;

const UnderstandUserIntentOutputSchema = z.object({
  placeType: z.string().describe('The type of place the user is looking for, e.g., restaurant, cafe, park.'),
  location: z.string().describe("The location the user is interested in. This can be a city, a specific address, or a landmark. If the user asks for places 'near me' or 'terdekat', this should be an empty string."),
  useCurrentUserLocation: z.boolean().describe("Set to true if the user's query implies they want to use their current location (e.g., 'near me', 'terdekat')."),
});
export type UnderstandUserIntentOutput = z.infer<typeof UnderstandUserIntentOutputSchema>;

export async function understandUserIntent(input: UnderstandUserIntentInput): Promise<UnderstandUserIntentOutput> {
  try {
    console.log('Understanding user intent for query:', input.query);
    const result = await understandUserIntentFlow(input);
    console.log('Intent understanding result:', result);
    return result;
  } catch (error) {
    console.error('Error in understandUserIntent:', error);
    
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
    
    // For other errors, fallback to basic parsing if AI fails
    return {
      placeType: input.query.toLowerCase().includes('restaurant') ? 'restaurant' : 'store',
      location: input.query.toLowerCase().includes('near me') || input.query.toLowerCase().includes('terdekat') ? '' : 'unknown location',
      useCurrentUserLocation: input.query.toLowerCase().includes('near me') || input.query.toLowerCase().includes('terdekat')
    };
  }
}

const prompt = ai.definePrompt({
  name: 'understandUserIntentPrompt',
  input: {schema: UnderstandUserIntentInputSchema},
  output: {schema: UnderstandUserIntentOutputSchema},
  prompt: `You are a helpful assistant that understands the user's intent and extracts the type of place they are looking for and the location they are interested in.

  The user can ask for places in a specific location, or near their current location.
  - If the user provides a specific location (e.g., "cafes in Paris"), extract the place type and the location. 'useCurrentUserLocation' should be false.
  - If the user uses terms like 'near me', 'nearby', or 'terdekat' (Indonesian for nearby), extract the place type, leave the location empty, and set 'useCurrentUserLocation' to true.
  - Translate the user's query to English if it's in another language to identify the place type. For example, 'isi bensin' in Indonesian means 'gas station'.

  Here's the user's query:
  {{query}}
  
  `,
});

const understandUserIntentFlow = ai.defineFlow(
  {
    name: 'understandUserIntentFlow',
    inputSchema: UnderstandUserIntentInputSchema,
    outputSchema: UnderstandUserIntentOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
