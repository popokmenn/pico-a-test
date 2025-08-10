import {genkit} from 'genkit';
import {googleAI} from '@genkit-ai/googleai';

// Check if Google AI API key is configured
const googleAIKey = process.env.GOOGLE_GENAI_API_KEY;
if (!googleAIKey) {
  console.error('GOOGLE_GENAI_API_KEY is not configured');
}

export const ai = genkit({
  plugins: [googleAI()],
  model: 'googleai/gemini-2.0-flash',
});
