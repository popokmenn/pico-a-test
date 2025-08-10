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
  location: z.string().describe('The location the user is interested in, e.g., New York City, Central Park.'),
});
export type UnderstandUserIntentOutput = z.infer<typeof UnderstandUserIntentOutputSchema>;

export async function understandUserIntent(input: UnderstandUserIntentInput): Promise<UnderstandUserIntentOutput> {
  return understandUserIntentFlow(input);
}

const prompt = ai.definePrompt({
  name: 'understandUserIntentPrompt',
  input: {schema: UnderstandUserIntentInputSchema},
  output: {schema: UnderstandUserIntentOutputSchema},
  prompt: `You are a helpful assistant that understands the user's intent and extracts the type of place they are looking for and the location they are interested in.

  Here's the user's query:
  {{query}}

  Identify the place type and location from the query and return them in the following format:
  {
    "placeType": "<place_type>",
    "location": "<location>"
  }`,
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
