import OpenAI from 'openai';
import { AICategorizationResult } from '../types/transaction';
import { DEFAULT_CATEGORIES } from '../config/categories';

// Initialize OpenAI client
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

/**
 * Categorize a transaction using AI (OpenAI GPT)
 * Falls back to rule-based categorization if AI fails
 */
export async function categorizeTransaction(
  merchant: string,
  description: string,
  amount: number
): Promise<AICategorizationResult> {
  try {
    // Try AI categorization first
    return await categorizeWithAI(merchant, description, amount);
  } catch (error) {
    console.error('AI categorization failed, falling back to rule-based:', error);
    // Fallback to rule-based categorization
    return categorizeWithRules(merchant, description);
  }
}

/**
 * AI-powered categorization using OpenAI GPT
 */
async function categorizeWithAI(
  merchant: string,
  description: string,
  amount: number
): Promise<AICategorizationResult> {
  
  // Build the prompt with available categories
  const categoriesString = DEFAULT_CATEGORIES
    .map(cat => `- ${cat.name}: ${cat.keywords.join(', ')}`)
    .join('\n');

  const prompt = `You are a financial transaction categorization assistant. Categorize the following transaction into one of the provided categories.

Transaction Details:
- Merchant: ${merchant}
- Description: ${description}
- Amount: $${amount.toFixed(2)}

Available Categories:
${categoriesString}

Instructions:
1. Choose the MOST appropriate category from the list above
2. Provide a subcategory if applicable (optional)
3. Provide a confidence score between 0 and 1
4. Provide a brief reasoning for your choice

Respond in JSON format:
{
  "category": "Category Name",
  "subcategory": "Optional Subcategory",
  "confidence": 0.95,
  "reasoning": "Brief explanation"
}`;

  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini', // Using gpt-4o-mini for cost efficiency
      messages: [
        {
          role: 'system',
          content: 'You are a financial expert that categorizes transactions accurately and concisely. Always respond with valid JSON.',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      temperature: 0.3, // Lower temperature for more consistent categorization
      max_tokens: 200,
      response_format: { type: 'json_object' }, // Ensure JSON response
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error('No response from OpenAI');
    }

    const result = JSON.parse(content) as AICategorizationResult;

    // Validate that the category exists in our DEFAULT_CATEGORIES
    const validCategory = DEFAULT_CATEGORIES.find(
      cat => cat.name.toLowerCase() === result.category.toLowerCase()
    );

    if (!validCategory) {
      console.warn(`AI returned invalid category: ${result.category}, falling back to rules`);
      return categorizeWithRules(merchant, description);
    }

    // Use the exact category name from our defaults
    result.category = validCategory.name;

    // Ensure confidence is between 0 and 1
    result.confidence = Math.min(1, Math.max(0, result.confidence || 0.5));

    console.log(`AI categorization: ${merchant} -> ${result.category} (${result.confidence})`);
    return result;

  } catch (error) {
    console.error('Error in AI categorization:', error);
    throw error;
  }
}

/**
 * Rule-based categorization fallback
 * Uses keyword matching from DEFAULT_CATEGORIES
 */
function categorizeWithRules(
  merchant: string,
  description: string
): AICategorizationResult {
  const searchText = `${merchant} ${description}`.toLowerCase();

  // Try to match against category keywords
  for (const category of DEFAULT_CATEGORIES) {
    if (category.keywords.length === 0) continue; // Skip "Other" category

    for (const keyword of category.keywords) {
      if (searchText.includes(keyword.toLowerCase())) {
        return {
          category: category.name,
          confidence: 0.7, // Lower confidence for rule-based
          reasoning: `Matched keyword: ${keyword}`,
        };
      }
    }
  }

  // Default to "Other" if no match found
  return {
    category: 'Other',
    confidence: 0.3,
    reasoning: 'No matching keywords found',
  };
}

/**
 * TODO: Alternative implementation using Vertex AI (Google's AI)
 * Uncomment and implement if you prefer to use Google's AI instead of OpenAI
 */

// import { VertexAI } from '@google-cloud/vertexai';
// 
// async function categorizeWithVertexAI(
//   merchant: string,
//   description: string,
//   amount: number
// ): Promise<AICategorizationResult> {
//   const vertexAI = new VertexAI({
//     project: process.env.FIREBASE_PROJECT_ID,
//     location: process.env.VERTEX_AI_LOCATION || 'us-central1',
//   });
//   
//   // Implementation here...
// }
