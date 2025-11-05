import { httpsCallable } from 'firebase/functions';
import { functions } from './firebase';

/**
 * Trigger manual email sync
 */
export const syncEmails = async (): Promise<{ success: boolean; processedCount: number }> => {
  const syncEmailsFunction = httpsCallable(functions, 'syncEmails');
  const result = await syncEmailsFunction();
  return result.data as { success: boolean; processedCount: number };
};

/**
 * Update transaction (calls Cloud Function)
 */
export const updateTransaction = async (
  transactionId: string,
  category: string,
  subcategory?: string
): Promise<{ success: boolean }> => {
  const updateTransactionFunction = httpsCallable(functions, 'updateTransaction');
  const result = await updateTransactionFunction({
    transactionId,
    category,
    subcategory,
  });
  return result.data as { success: boolean };
};
