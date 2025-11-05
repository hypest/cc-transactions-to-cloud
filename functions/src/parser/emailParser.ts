import { gmail_v1 } from 'googleapis';
import { ParsedTransaction } from '../types/transaction';
import { parseISO, isValid, format } from 'date-fns';

/**
 * Parse email content to extract transaction information
 * This is a generic parser - you'll need to customize this based on your
 * specific credit card email format when you provide examples
 */
export async function parseEmailContent(
  email: gmail_v1.Schema$Message
): Promise<ParsedTransaction | null> {
  try {
    // Get email subject and body
    const headers = email.payload?.headers || [];
    const subject = headers.find(h => h.name?.toLowerCase() === 'subject')?.value || '';
    
    // Get email body (try plain text first, then HTML)
    let body = '';
    if (email.payload?.parts) {
      const textPart = email.payload.parts.find(p => p.mimeType === 'text/plain');
      const htmlPart = email.payload.parts.find(p => p.mimeType === 'text/html');
      
      if (textPart?.body?.data) {
        body = Buffer.from(textPart.body.data, 'base64').toString('utf-8');
      } else if (htmlPart?.body?.data) {
        body = Buffer.from(htmlPart.body.data, 'base64').toString('utf-8');
        // Strip HTML tags for simpler parsing
        body = body.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
      }
    } else if (email.payload?.body?.data) {
      body = Buffer.from(email.payload.body.data, 'base64').toString('utf-8');
    }

    const fullText = `${subject}\n${body}`;

    // Extract transaction details using regex patterns
    // These are generic patterns - customize based on your credit card format
    const transaction = extractTransactionFromText(fullText);

    if (transaction) {
      return transaction;
    }

    console.log('Could not parse transaction from email');
    return null;

  } catch (error) {
    console.error('Error parsing email:', error);
    return null;
  }
}

/**
 * Extract transaction details from text using regex patterns
 * TODO: Customize these patterns based on your specific credit card email format
 */
function extractTransactionFromText(text: string): ParsedTransaction | null {
  // Remove extra whitespace
  const cleanText = text.replace(/\s+/g, ' ').trim();

  // Pattern examples (these are generic - you'll need to adjust):
  
  // Amount patterns: $123.45, USD 123.45, 123.45 USD
  const amountPatterns = [
    /\$\s*(\d+(?:,\d{3})*(?:\.\d{2})?)/,
    /(?:USD|usd)\s*(\d+(?:,\d{3})*(?:\.\d{2})?)/,
    /(\d+(?:,\d{3})*(?:\.\d{2})?)\s*(?:USD|usd)/,
  ];

  // Merchant patterns (look for "at", "from", "merchant:", etc.)
  const merchantPatterns = [
    /(?:at|from|merchant:?)\s+([A-Z][A-Za-z0-9\s&'-]+?)(?:\s+on|\s+for|\s+\$|\.)/i,
    /transaction\s+at\s+([A-Z][A-Za-z0-9\s&'-]+?)(?:\s+on|\s+for|\s+\$|\.)/i,
    /purchase\s+(?:at|from)\s+([A-Z][A-Za-z0-9\s&'-]+?)(?:\s+on|\s+for|\s+\$|\.)/i,
  ];

  // Date patterns: MM/DD/YYYY, YYYY-MM-DD, Month DD, YYYY
  const datePatterns = [
    /(\d{1,2}\/\d{1,2}\/\d{2,4})/,
    /(\d{4}-\d{2}-\d{2})/,
    /((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2},?\s+\d{4})/i,
  ];

  let amount: number | null = null;
  let merchant: string | null = null;
  let date: string | null = null;

  // Extract amount
  for (const pattern of amountPatterns) {
    const match = cleanText.match(pattern);
    if (match) {
      amount = parseFloat(match[1].replace(/,/g, ''));
      break;
    }
  }

  // Extract merchant
  for (const pattern of merchantPatterns) {
    const match = cleanText.match(pattern);
    if (match) {
      merchant = match[1].trim();
      // Clean up merchant name
      merchant = merchant.replace(/\s+/g, ' ').substring(0, 100);
      break;
    }
  }

  // Extract date
  for (const pattern of datePatterns) {
    const match = cleanText.match(pattern);
    if (match) {
      const parsedDate = parseDate(match[1]);
      if (parsedDate) {
        date = parsedDate;
        break;
      }
    }
  }

  // If we couldn't extract all required fields, return null
  if (!amount || !merchant || !date) {
    console.log('Missing required fields:', { amount, merchant, date });
    return null;
  }

  return {
    date,
    merchant,
    amount,
    description: cleanText.substring(0, 500), // Store first 500 chars as description
  };
}

/**
 * Parse various date formats to ISO date string (YYYY-MM-DD)
 */
function parseDate(dateStr: string): string | null {
  try {
    // Try different date formats
    const formats = [
      'MM/dd/yyyy',
      'M/d/yyyy',
      'yyyy-MM-dd',
      'MMM dd, yyyy',
      'MMMM dd, yyyy',
    ];

    let parsedDate: Date | null = null;

    // Try ISO format first
    parsedDate = parseISO(dateStr);
    if (isValid(parsedDate)) {
      return format(parsedDate, 'yyyy-MM-dd');
    }

    // If no format worked, use current date as fallback
    console.warn(`Could not parse date: ${dateStr}, using current date`);
    return format(new Date(), 'yyyy-MM-dd');

  } catch (error) {
    console.error('Error parsing date:', error);
    return format(new Date(), 'yyyy-MM-dd');
  }
}

/**
 * TODO: Add custom parsers for specific credit card providers
 * Example structure for provider-specific parsers:
 */

// export function parseChaseEmail(text: string): ParsedTransaction | null {
//   // Chase-specific parsing logic
// }

// export function parseCitiEmail(text: string): ParsedTransaction | null {
//   // Citi-specific parsing logic
// }

// Add more as needed...
