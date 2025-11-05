import * as admin from 'firebase-admin';

const db = admin.firestore();

/**
 * Update a transaction's category (manual editing)
 */
export async function updateTransactionCategory(
  userId: string,
  transactionId: string,
  category: string,
  subcategory?: string
): Promise<{ success: boolean }> {
  try {
    const transactionRef = db.collection('transactions').doc(transactionId);
    const transactionDoc = await transactionRef.get();

    if (!transactionDoc.exists) {
      throw new Error('Transaction not found');
    }

    const transaction = transactionDoc.data();

    // Verify the transaction belongs to this user
    if (transaction?.userId !== userId) {
      throw new Error('Unauthorized: Transaction does not belong to this user');
    }

    // Update the transaction
    await transactionRef.update({
      category,
      subcategory: subcategory || null,
      manuallyEdited: true,
      updatedAt: new Date(),
    });

    console.log(`Transaction ${transactionId} updated: category = ${category}`);

    return { success: true };
  } catch (error) {
    console.error('Error updating transaction:', error);
    throw error;
  }
}
