import { Timestamp } from 'firebase-admin/firestore';

export interface Transaction {
  id?: string;
  date: string; // ISO date string (YYYY-MM-DD)
  merchant: string;
  amount: number;
  category: string;
  subcategory?: string;
  confidence?: number; // AI confidence score (0-1)
  description: string;
  emailId: string; // Gmail message ID
  userId: string;
  manuallyEdited: boolean;
  rawEmailSubject?: string;
  rawEmailSnippet?: string;
  createdAt: Timestamp | Date;
  updatedAt: Timestamp | Date;
}

export interface Category {
  id?: string;
  name: string;
  icon: string; // Emoji
  color: string; // Hex color
  keywords: string[];
  userId?: string; // Only for custom categories
  isSystem: boolean; // true for system categories, false for user-defined
  createdAt?: Timestamp | Date;
}

export interface EmailSyncStatus {
  userId: string;
  lastSyncDate: Timestamp | Date;
  lastProcessedEmailId?: string;
  totalEmailsProcessed: number;
  lastError?: string;
  updatedAt: Timestamp | Date;
}

export interface ParsedTransaction {
  date: string;
  merchant: string;
  amount: number;
  description: string;
}

export interface AICategorizationResult {
  category: string;
  subcategory?: string;
  confidence: number;
  reasoning?: string;
}
