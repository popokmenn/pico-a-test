'use server';
/**
 * @fileOverview Generates a place search query for the Google Maps API based on user input.
 *
 * - generatePlaceSearchQuery - A function that generates the search query.
 * - GeneratePlaceSearchQueryInput - The input type for the generatePlaceSearchQuery function.
 * - GeneratePlaceSearchQueryOutput - The return type for the generatePlaceSearchQuery function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GeneratePlaceSearchQueryInputSchema = z.object({
  userQuery: z.string().describe('The user query for place search.'),
});
export type GeneratePlaceSearchQueryInput = z.infer<typeof GeneratePlaceSearchQueryInputSchema>;

const GeneratePlaceSearchQueryOutputSchema = z.object({
  searchQuery: z.string().describe('The generated search query for the Google Maps API.'),
});
export type GeneratePlaceSearchQueryOutput = z.infer<typeof GeneratePlaceSearchQueryOutputSchema>;

export async function generatePlaceSearchQuery(input: GeneratePlaceSearchQueryInput): Promise<GeneratePlaceSearchQueryOutput> {
  return generatePlaceSearchQueryFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generatePlaceSearchQueryPrompt',
  input: {schema: GeneratePlaceSearchQueryInputSchema},
  output: {schema: GeneratePlaceSearchQueryOutputSchema},
  prompt: `You are an AI assistant designed to generate search queries for the Google Maps API.

  Based on the user's query, formulate a search query that can be used to find relevant places.

  User Query: {{{userQuery}}}

  Ensure the generated search query is concise and directly related to the user's request.`,
});

const generatePlaceSearchQueryFlow = ai.defineFlow(
  {
    name: 'generatePlaceSearchQueryFlow',
    inputSchema: GeneratePlaceSearchQueryInputSchema,
    outputSchema: GeneratePlaceSearchQueryOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
