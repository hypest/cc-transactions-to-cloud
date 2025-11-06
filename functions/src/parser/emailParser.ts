import { gmail_v1 } from 'googleapis';
import { ParsedTransaction } from '../types/transaction';

/**
 * Configuration for Eurobank email parsing
 * Based on the existing cc-transactions-to-google-sheets project
 */
const LOCALE = 'el-GR'; // Greek locale for number formatting

// Transaction type constants
const TRANSACTION_TYPES = {
  CREDIT: 'ΧΡΕΩΣΗ',  // Debit from account (purchase)
  DEBIT: 'ΠΙΣΤΩΣΗ',  // Credit to account (refund/payment)
};

/**
 * Parse email content to extract Eurobank transaction information
 * Supports multiple credit cards identified by last 4 digits
 */
export async function parseEmailContent(
  email: gmail_v1.Schema$Message
): Promise<ParsedTransaction | null> {
  try {
    // Get email body (plain text)
    const body = getEmailBody(email);
    
    if (!body) {
      console.log('No email body found');
      return null;
    }

    // Parse Eurobank email format
    const transaction = parseEurobankEmail(body);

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
 * Get plain text body from Gmail message
 */
function getEmailBody(email: gmail_v1.Schema$Message): string {
  let body = '';
  
  if (email.payload?.parts) {
    const textPart = email.payload.parts.find(p => p.mimeType === 'text/plain');
    const htmlPart = email.payload.parts.find(p => p.mimeType === 'text/html');
    
    if (textPart?.body?.data) {
      body = Buffer.from(textPart.body.data, 'base64').toString('utf-8');
    } else if (htmlPart?.body?.data) {
      body = Buffer.from(htmlPart.body.data, 'base64').toString('utf-8');
      // Strip HTML tags
      body = body.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
    }
  } else if (email.payload?.body?.data) {
    body = Buffer.from(email.payload.body.data, 'base64').toString('utf-8');
  }
  
  return body;
}

/**
 * Parse Eurobank credit card transaction email
 * 
 * Email format example:
 * Σύνολο Κινήσεων Κάρτας **1234
 * ΧΡΕΩΣΗ 50,00 Ημ/νία: 01/01/2024 Αιτιολογία: MERCHANT NAME Έξοδα Συναλλάγματος: 0,00 Έξοδα Ανάληψης Μετρητών: 0,00
 * ΠΙΣΤΩΣΗ 1.600,00 Ημ/νία: 03/05/2025 Αιτιολογία: ΠΛ. ΚΑΡΤΑΣ WEB/EUROP Έξοδα Συναλλάγματος: 0,00 Έξοδα Ανάληψης Μετρητών: 0,00
 */
function parseEurobankEmail(emailBody: string): ParsedTransaction | null {
  // Initialize number format separators for Greek locale
  const example = 12345.6;
  const formatter = new Intl.NumberFormat(LOCALE);
  const parts = formatter.formatToParts(example);
  const numberFormatGroup = parts.find(p => p.type === 'group')?.value || ',';
  const numberFormatDecimal = parts.find(p => p.type === 'decimal')?.value || '.';

  // Regex to extract transactions
  // Matches: ΧΡΕΩΣΗ/ΠΙΣΤΩΣΗ amount Ημ/νία: date Αιτιολογία: description Έξοδα...
  const transactionRegex = new RegExp(
    `(?<transactionType>${TRANSACTION_TYPES.CREDIT}|${TRANSACTION_TYPES.DEBIT})\\s` +
    `(?<amount>[\\d,\\.]+)\\sΗμ\\/νία:\\s(?<date>\\d{2}\\/\\d{2}\\/\\d{4})\\s` +
    `Αιτιολογία:\\s(?<description>.+?)\\sΈξοδα[\\s\\n]+?Συναλλάγματος:\\s` +
    `(?<forexFees>[\\d,\\.]+)\\sΈξοδα\\sΑνάληψης\\sΜετρητών:\\s(?<cashWithdrawalFees>[\\d,\\.]+)`,
    'g'
  );

  const matches = [...emailBody.matchAll(transactionRegex)];
  
  if (matches.length === 0) {
    console.log('No Eurobank transactions found in email');
    return null;
  }

  // Get the first transaction (you could aggregate multiple if needed)
  const match = matches[0];
  
  if (!match.groups) {
    return null;
  }

  const { transactionType, amount, date, description } = match.groups;

  // Parse amount using locale-aware number parsing
  const normalizedAmount = amount
    .replace(new RegExp('\\' + numberFormatGroup, 'g'), '')
    .replace(new RegExp('\\' + numberFormatDecimal), '.');
  
  let parsedAmount = parseFloat(normalizedAmount);
  
  // If transaction type is DEBIT (ΠΙΣΤΩΣΗ - credit to account), it represents money coming back
  // For spending tracking, we want purchases (ΧΡΕΩΣΗ) to be positive amounts
  if (transactionType === TRANSACTION_TYPES.DEBIT) {
    parsedAmount = -parsedAmount;
  }

  // Parse date from DD/MM/YYYY to YYYY-MM-DD
  const dateParts = date.split('/');
  const isoDate = `${dateParts[2]}-${dateParts[1]}-${dateParts[0]}`;

  console.log(`Parsed Eurobank transaction: ${description} - €${parsedAmount.toFixed(2)} on ${isoDate}`);

  return {
    date: isoDate,
    merchant: description.trim(),
    amount: Math.abs(parsedAmount), // Store absolute value
    description: description.trim(),
  };
}

/**
 * Extract card identifier from email (last 4 digits)
 * 
 * You can use this to identify which card the transaction belongs to:
 * 
 * const cardPattern = /Σύνολο Κινήσεων Κάρτας \*\*(\d{4})/;
 * const cardMatch = emailBody.match(cardPattern);
 * const lastFourDigits = cardMatch ? cardMatch[1] : null;
 * 
 * Then map lastFourDigits to specific card names in your user config
 */
export function extractCardIdentifier(emailBody: string): string | null {
  const cardPattern = /Σύνολο Κινήσεων Κάρτας \*\*(\d{4})/;
  const cardMatch = emailBody.match(cardPattern);
  return cardMatch ? cardMatch[1] : null;
}

/**
 * TODO: For future enhancements, you can:
 * 
 * 1. Support multiple transactions per email by iterating through all matches
 * 2. Extract forex fees and cash withdrawal fees if needed
 * 3. Add support for other banks' email formats
 * 4. Detect refunds vs purchases based on transaction type
 */
