import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';

// Initialize Firebase Admin
admin.initializeApp();

// Import Cloud Functions
import { processGmailEmails } from './gmail/emailProcessor';
import { manualTriggerEmailSync } from './gmail/manualSync';
import { updateTransactionCategory } from './transactions/updateTransaction';

// Scheduled function to check for new emails every hour
export const scheduledEmailSync = functions.pubsub
  .schedule('every 1 hours')
  .onRun(async (context) => {
    console.log('Starting scheduled email sync...');
    try {
      await processGmailEmails();
      console.log('Scheduled email sync completed successfully');
      return null;
    } catch (error) {
      console.error('Error in scheduled email sync:', error);
      throw error;
    }
  });

// HTTP function for manual email sync trigger
export const syncEmails = functions.https.onCall(async (data, context) => {
  // Check if user is authenticated
  if (!context.auth) {
    throw new functions.https.HttpsError(
      'unauthenticated',
      'User must be authenticated to sync emails'
    );
  }

  try {
    const userId = context.auth.uid;
    const result = await manualTriggerEmailSync(userId);
    return result;
  } catch (error) {
    console.error('Error in manual email sync:', error);
    throw new functions.https.HttpsError(
      'internal',
      'Failed to sync emails',
      error
    );
  }
});

// HTTP function to update transaction category (manual editing)
export const updateTransaction = functions.https.onCall(async (data, context) => {
  // Check if user is authenticated
  if (!context.auth) {
    throw new functions.https.HttpsError(
      'unauthenticated',
      'User must be authenticated to update transactions'
    );
  }

  const { transactionId, category, subcategory } = data;

  if (!transactionId || !category) {
    throw new functions.https.HttpsError(
      'invalid-argument',
      'Transaction ID and category are required'
    );
  }

  try {
    const userId = context.auth.uid;
    const result = await updateTransactionCategory(
      userId,
      transactionId,
      category,
      subcategory
    );
    return result;
  } catch (error) {
    console.error('Error updating transaction:', error);
    throw new functions.https.HttpsError(
      'internal',
      'Failed to update transaction',
      error
    );
  }
});

// Firestore trigger when a new transaction is created
export const onTransactionCreated = functions.firestore
  .document('transactions/{transactionId}')
  .onCreate(async (snap, context) => {
    const transaction = snap.data();
    console.log('New transaction created:', context.params.transactionId);
    
    // You can add additional logic here, such as:
    // - Sending notifications for large transactions
    // - Updating monthly spending totals
    // - Detecting recurring transactions
    
    return null;
  });

// Health check endpoint
export const healthCheck = functions.https.onRequest((req, res) => {
  res.status(200).json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  });
});
