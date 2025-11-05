import { processEmailsForUser } from './emailProcessor';

/**
 * Manual trigger for email sync
 * Called from the frontend when user wants to sync immediately
 */
export async function manualTriggerEmailSync(userId: string): Promise<{ success: boolean; processedCount: number }> {
  try {
    console.log(`Manual sync triggered for user: ${userId}`);
    const processedCount = await processEmailsForUser(userId);
    
    return {
      success: true,
      processedCount,
    };
  } catch (error) {
    console.error('Error in manual sync:', error);
    throw error;
  }
}
