import * as admin from 'firebase-admin';
import { google } from 'googleapis';
import { parseEmailContent } from '../parser/emailParser';
import { categorizeTransaction } from '../ai/categorizer';
import { Transaction, EmailSyncStatus } from '../types/transaction';

const db = admin.firestore();

/**
 * Main function to process Gmail emails for all users
 * This is called by the scheduled Cloud Function
 */
export async function processGmailEmails(): Promise<void> {
  // Get all users who have connected their Gmail
  const usersSnapshot = await db.collection('users')
    .where('gmailConnected', '==', true)
    .get();

  if (usersSnapshot.empty) {
    console.log('No users with Gmail connected found');
    return;
  }

  const promises = usersSnapshot.docs.map(async (userDoc) => {
    const userId = userDoc.id;
    try {
      await processEmailsForUser(userId);
    } catch (error) {
      console.error(`Error processing emails for user ${userId}:`, error);
      // Continue with other users even if one fails
    }
  });

  await Promise.all(promises);
}

/**
 * Process emails for a specific user
 */
export async function processEmailsForUser(userId: string): Promise<number> {
  console.log(`Processing emails for user: ${userId}`);

  // Get user's Gmail tokens
  const userDoc = await db.collection('users').doc(userId).get();
  const userData = userDoc.data();

  if (!userData?.gmailTokens) {
    console.log(`User ${userId} has no Gmail tokens`);
    return 0;
  }

  // Initialize Gmail API client
  const auth = new google.auth.OAuth2(
    process.env.GMAIL_CLIENT_ID,
    process.env.GMAIL_CLIENT_SECRET
  );

  auth.setCredentials(userData.gmailTokens);

  const gmail = google.gmail({ version: 'v1', auth });

  // Get last sync status
  const syncStatusRef = db.collection('emailSync').doc(userId);
  const syncStatusDoc = await syncStatusRef.get();
  const syncStatus = syncStatusDoc.data() as EmailSyncStatus | undefined;

  // Build query to get credit card transaction emails
  // You can customize this query based on your credit card email patterns
  let query = 'subject:(transaction OR charge OR purchase) from:(alerts OR notifications)';
  
  // Only get emails after last sync
  if (syncStatus?.lastSyncDate) {
    const lastSyncTimestamp = Math.floor(syncStatus.lastSyncDate.toDate().getTime() / 1000);
    query += ` after:${lastSyncTimestamp}`;
  }

  try {
    // Search for relevant emails
    const response = await gmail.users.messages.list({
      userId: 'me',
      q: query,
      maxResults: 50, // Process up to 50 emails at a time
    });

    const messages = response.data.messages || [];
    console.log(`Found ${messages.length} new emails for user ${userId}`);

    if (messages.length === 0) {
      // Update sync status even if no new emails
      await syncStatusRef.set({
        userId,
        lastSyncDate: new Date(),
        totalEmailsProcessed: syncStatus?.totalEmailsProcessed || 0,
        updatedAt: new Date(),
      }, { merge: true });
      return 0;
    }

    let processedCount = 0;

    // Process each email
    for (const message of messages) {
      try {
        if (!message.id) continue;

        // Check if this email was already processed
        const existingTransaction = await db.collection('transactions')
          .where('emailId', '==', message.id)
          .where('userId', '==', userId)
          .limit(1)
          .get();

        if (!existingTransaction.empty) {
          console.log(`Email ${message.id} already processed, skipping`);
          continue;
        }

        // Get full email content
        const email = await gmail.users.messages.get({
          userId: 'me',
          id: message.id,
          format: 'full',
        });

        // Parse email to extract transaction data
        const parsedTransaction = await parseEmailContent(email.data);

        if (parsedTransaction) {
          // Categorize transaction using AI
          const categorization = await categorizeTransaction(
            parsedTransaction.merchant,
            parsedTransaction.description,
            parsedTransaction.amount
          );

          // Create transaction document
          const transaction: Transaction = {
            ...parsedTransaction,
            category: categorization.category,
            subcategory: categorization.subcategory,
            confidence: categorization.confidence,
            emailId: message.id,
            userId,
            manuallyEdited: false,
            rawEmailSubject: email.data.snippet || '',
            createdAt: new Date(),
            updatedAt: new Date(),
          };

          // Save to Firestore
          await db.collection('transactions').add(transaction);
          processedCount++;

          console.log(`Processed transaction: ${parsedTransaction.merchant} - $${parsedTransaction.amount}`);
        }
      } catch (error) {
        console.error(`Error processing email ${message.id}:`, error);
        // Continue with next email
      }
    }

    // Update sync status
    await syncStatusRef.set({
      userId,
      lastSyncDate: new Date(),
      lastProcessedEmailId: messages[0]?.id,
      totalEmailsProcessed: (syncStatus?.totalEmailsProcessed || 0) + processedCount,
      updatedAt: new Date(),
    }, { merge: true });

    console.log(`Successfully processed ${processedCount} transactions for user ${userId}`);
    return processedCount;

  } catch (error) {
    console.error(`Error fetching emails for user ${userId}:`, error);
    
    // Log error in sync status
    await syncStatusRef.set({
      userId,
      lastError: error instanceof Error ? error.message : 'Unknown error',
      updatedAt: new Date(),
    }, { merge: true });

    throw error;
  }
}
