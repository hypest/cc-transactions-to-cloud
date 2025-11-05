# Next Steps - Email Parser Customization

When you're ready to customize the email parser for your specific credit card, follow these steps:

## 1. Share Your Sample Email

To help customize the parser, please share:
- A sample credit card transaction email (remove any sensitive info like card numbers)
- Or describe the email format:
  - Subject line format
  - Body content structure
  - How merchant name appears
  - How amount is formatted
  - How date is shown

## 2. Email Parser Location

The email parser that needs customization is located at:
```
functions/src/parser/emailParser.ts
```

## 3. What to Customize

Look for these sections in `emailParser.ts`:

### Amount Patterns (lines 53-57)
```typescript
const amountPatterns = [
  /\$\s*(\d+(?:,\d{3})*(?:\.\d{2})?)/,
  /(?:USD|usd)\s*(\d+(?:,\d{3})*(?:\.\d{2})?)/,
  /(\d+(?:,\d{3})*(?:\.\d{2})?)\s*(?:USD|usd)/,
];
```

### Merchant Patterns (lines 60-64)
```typescript
const merchantPatterns = [
  /(?:at|from|merchant:?)\s+([A-Z][A-Za-z0-9\s&'-]+?)(?:\s+on|\s+for|\s+\$|\.)/i,
  /transaction\s+at\s+([A-Z][A-Za-z0-9\s&'-]+?)(?:\s+on|\s+for|\s+\$|\.)/i,
  /purchase\s+(?:at|from)\s+([A-Z][A-Za-z0-9\s&'-]+?)(?:\s+on|\s+for|\s+\$|\.)/i,
];
```

### Date Patterns (lines 67-71)
```typescript
const datePatterns = [
  /(\d{1,2}\/\d{1,2}\/\d{2,4})/,
  /(\d{4}-\d{2}-\d{2})/,
  /((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2},?\s+\d{4})/i,
];
```

## 4. Example Customization

### Example Email Format
```
Subject: Card transaction alert

You made a purchase of $45.99 at WHOLE FOODS MARKET on 11/06/2025
Card ending in ****1234
```

### Custom Parser for This Format
```typescript
// Add this specific parser function to emailParser.ts

export function parseSpecificCardEmail(text: string): ParsedTransaction | null {
  const amountMatch = text.match(/purchase of \$(\d+\.\d{2})/i);
  const merchantMatch = text.match(/at ([A-Z\s]+) on/i);
  const dateMatch = text.match(/on (\d{2}\/\d{2}\/\d{4})/);
  
  if (!amountMatch || !merchantMatch || !dateMatch) {
    return null;
  }
  
  return {
    amount: parseFloat(amountMatch[1]),
    merchant: merchantMatch[1].trim(),
    date: parseDate(dateMatch[1]),
    description: text.substring(0, 500),
  };
}
```

Then update the main `parseEmailContent` function to try your specific parser first:

```typescript
export async function parseEmailContent(email: gmail_v1.Schema$Message): Promise<ParsedTransaction | null> {
  try {
    // ... existing code to get subject and body ...
    const fullText = `${subject}\n${body}`;
    
    // Try specific parser first
    const specificResult = parseSpecificCardEmail(fullText);
    if (specificResult) {
      return specificResult;
    }
    
    // Fall back to generic parser
    const transaction = extractTransactionFromText(fullText);
    return transaction;
    
  } catch (error) {
    console.error('Error parsing email:', error);
    return null;
  }
}
```

## 5. Testing Your Parser

After customizing the parser:

1. **Redeploy functions:**
   ```bash
   cd functions
   npm run build
   cd ..
   firebase deploy --only functions
   ```

2. **Trigger a sync:**
   - Log into your app
   - Click the "Sync" button
   - Check if transactions are parsed correctly

3. **Check logs:**
   ```bash
   firebase functions:log
   ```
   
   Or in Firebase Console → Functions → Logs

## 6. Multiple Credit Cards

If you have multiple credit cards with different email formats, you can create parsers for each:

```typescript
// In emailParser.ts

function detectCardProvider(text: string): string {
  if (text.includes('chase.com') || text.includes('Chase Bank')) {
    return 'chase';
  }
  if (text.includes('citi.com') || text.includes('Citibank')) {
    return 'citi';
  }
  // Add more providers...
  return 'generic';
}

export async function parseEmailContent(email: gmail_v1.Schema$Message): Promise<ParsedTransaction | null> {
  const fullText = getEmailText(email);
  const provider = detectCardProvider(fullText);
  
  switch (provider) {
    case 'chase':
      return parseChaseEmail(fullText);
    case 'citi':
      return parseCitiEmail(fullText);
    default:
      return extractTransactionFromText(fullText);
  }
}
```

## 7. Need Help?

When you're ready to customize:
1. Share your sample email format
2. I'll help create the specific regex patterns
3. We'll test and refine until it works perfectly

---

**Remember:** The generic parser will work for many standard formats, but customization will improve accuracy for your specific credit card emails.
