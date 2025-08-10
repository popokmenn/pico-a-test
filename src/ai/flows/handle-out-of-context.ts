// The handleOutOfContext flow uses an LLM to detect when users ask for something outside of place search
// and responds naturally while redirecting to relevant place suggestions.
// - handleOutOfContext - A function that analyzes if a query is about finding places or something else.
// - HandleOutOfContextInput - The input type for the handleOutOfContext function.
// - HandleOutOfContextOutput - The return type for the handleOutOfContext function.
'use server';

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const HandleOutOfContextInputSchema = z.object({
  query: z.string().describe('The user query to analyze.'),
});
export type HandleOutOfContextInput = z.infer<typeof HandleOutOfContextInputSchema>;

const HandleOutOfContextOutputSchema = z.object({
  isPlaceSearch: z.boolean().describe('Whether the query is about finding places/locations.'),
  shouldSuggestPlaces: z.boolean().describe('Whether to actually show place suggestions (only if user would benefit from them).'),
  suggestedPlaceType: z.string().optional().describe('If suggesting places, what place type to suggest.'),
  naturalResponse: z.string().describe('A natural, helpful response that addresses the user query appropriately.'),
  responseType: z.enum(['informational', 'redirective', 'conversational']).describe('Type of response: informational (just answer), redirective (suggest places), conversational (chat only)'),
});
export type HandleOutOfContextOutput = z.infer<typeof HandleOutOfContextOutputSchema>;

export async function handleOutOfContext(input: HandleOutOfContextInput): Promise<HandleOutOfContextOutput> {
  try {
    console.log('Analyzing query context:', input.query);
    const result = await handleOutOfContextFlow(input);
    console.log('Context analysis result:', result);
    return result;
  } catch (error) {
    console.error('Error in handleOutOfContext:', error);
    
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
    
    // For other errors, fallback response - check if it might be a greeting
    const isGreeting = input.query.toLowerCase().match(/\b(halo|hello|hi|hey|selamat|hai)\b/);
    
    return {
      isPlaceSearch: false,
      shouldSuggestPlaces: false,
      naturalResponse: isGreeting 
        ? "Halo! Mau kemana kamu hari ini? Aku bisa bantu carikan tempat yang sesuai!"
        : "Maaf, saya adalah asisten untuk mencari tempat dan lokasi. Apakah ada tempat tertentu yang ingin Anda cari?",
      responseType: "conversational"
    };
  }
}

const prompt = ai.definePrompt({
  name: 'handleOutOfContextPrompt',
  input: {schema: HandleOutOfContextInputSchema},
  output: {schema: HandleOutOfContextOutputSchema},
  prompt: `You are an intelligent assistant that specializes in helping people find places and locations. Your main job is to determine if a user's request is about finding places/locations, or if they're asking for something completely different.

Analyze this user query: "{{query}}"

Guidelines for analysis:

1. **IS a place search if the query involves:**
   - Looking for specific types of businesses/places (restaurants, cafes, hospitals, etc.)
   - Finding locations or addresses
   - Asking about nearby places
   - Travel or location-related questions
   - "Where can I find..." type questions

2. **IS NOT a place search if the query involves:**
   - Technical help (coding, software, fixing things)
   - General information requests
   - Weather, news, or current events
   - Personal advice unrelated to locations
   - Academic or educational content
   - Entertainment content (jokes, stories)

3. **For non-place searches, determine response type:**

   **INFORMATIONAL responses (responseType: "informational", shouldSuggestPlaces: false):**
   - General questions that just need information
   - Questions about concepts, definitions, or general knowledge
   - Simple acknowledgments or thanks (but not greetings)
   - Examples: "terima kasih", "apa itu AI?", "bagaimana cara kerja GPS?"
   - Response: Just be helpful and conversational, no place suggestions needed

   **CONVERSATIONAL responses (responseType: "conversational", shouldSuggestPlaces: false):**
   - Personal opinions, feelings, or casual chat
   - Compliments or general comments
   - Questions about yourself or your capabilities
   - GREETINGS: Special category - be warm, engaging, and invite conversation about places
   - Examples: "kamu baik sekali", "hari ini panas ya", "kamu bisa apa aja?", "halo", "hello", "hi", "selamat pagi"
   - Response: Be friendly and engaging, explain your specialty naturally
   - For greetings: Be extra warm and ask about their plans/needs in a conversational way

   **REDIRECTIVE responses (responseType: "redirective", shouldSuggestPlaces: true):**
   - Practical problems that could benefit from visiting a place
   - Requests for help that relate to physical locations
   - Technical issues that might need professional services
   - Examples: "fix code" → coding bootcamp, "car broke" → car repair, "need medicine" → pharmacy
   - Response: Politely explain limitation + offer relevant place suggestions

   **Smart place suggestions for redirective responses:**
     * "fix code" → "school" (coding bootcamp), "electronics_store" (computer repair)
     * "car problems" → "car_repair" or "car_dealer"
     * "need medicine" → "pharmacy" or "hospital"
     * "exercise tips" → "gym" or "spa"
     * "shopping needs" → "shopping_mall" or "store"
     * "food problems" → "restaurant" or "supermarket"

4. **Response style:**
   - Be warm and helpful, not robotic
   - Use natural Indonesian expressions
   - Don't be overly apologetic
   - Offer genuine alternatives when possible
   - Keep it conversational and friendly

5. **Example responses by type:**

   **INFORMATIONAL (no place suggestions):**
   - "Terima kasih! Saya senang bisa membantu Anda mencari tempat-tempat menarik."
   - "Wah, pertanyaan yang menarik! Tapi saya lebih spesialis di bidang pencarian lokasi dan tempat."
   - "Saya adalah asisten untuk mencari tempat dan lokasi. Ada tempat yang ingin Anda cari?"

   **CONVERSATIONAL (no place suggestions):**
   
   For GREETINGS specifically:
   - "Halo! Mau kemana kamu hari ini? Aku bisa bantu carikan tempat yang sesuai!"
   - "Hi! Ada rencana ke mana hari ini? Saya siap membantu cari tempat yang kamu butuhkan!"
   - "Selamat pagi! Mau jalan-jalan atau cari tempat tertentu? Yuk ceritakan!"
   - "Hello! Lagi butuh cari tempat apa nih? Restoran, kafe, atau tempat lainnya?"
   
   For other conversational:
   - "Hehe, terima kasih! Saya memang dibuat untuk membantu mencari tempat dan lokasi. Ada yang bisa saya bantu cari?"
   - "Hari ini memang panas ya! Kalau mau cari tempat sejuk atau mall ber-AC, saya bisa bantu lho."
   - "Saya bisa membantu Anda mencari berbagai tempat seperti restoran, kafe, rumah sakit, dan masih banyak lagi!"

   **REDIRECTIVE (with place suggestions):**
   - "Mohon maaf, saya khusus membantu mencari tempat dan lokasi. Tapi kalau Anda butuh belajar coding, saya bisa carikan bootcamp di sekitar Anda!" (suggestedPlaceType: "school")
   - "Wah, untuk resep masakan saya kurang bisa bantu nih. Tapi kalau mau cari restoran enak, dengan senang hati saya bantu!" (suggestedPlaceType: "restaurant")
   - "Maaf ya, saya tidak bisa membantu dengan hal teknis seperti itu. Tapi kalau butuh tempat service komputer, saya bisa carikan!" (suggestedPlaceType: "electronics_store")

Remember:
- Only set shouldSuggestPlaces: true for REDIRECTIVE responses where user has a practical problem that could be solved by visiting a place
- For greetings, thanks, general questions, or casual conversation, set shouldSuggestPlaces: false
- Be contextually appropriate - not every out-of-context query needs place suggestions

**SPECIAL HANDLING FOR GREETINGS:**
- Detect greetings: "halo", "hello", "hi", "hey", "selamat pagi/siang/sore/malam", etc.
- For greetings, be extra warm and engaging
- Ask about their plans/destinations in a friendly, conversational way
- Use casual, inviting language like "Mau kemana kamu hari ini?"
- Make them feel welcome and encourage them to share what places they need

Analyze the query and provide appropriate response.`,
});

const handleOutOfContextFlow = ai.defineFlow(
  {
    name: 'handleOutOfContextFlow',
    inputSchema: HandleOutOfContextInputSchema,
    outputSchema: HandleOutOfContextOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
