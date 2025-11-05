import {
  collection,
  query,
  where,
  orderBy,
  onSnapshot,
  doc,
  updateDoc,
  Timestamp,
  QueryConstraint,
} from 'firebase/firestore';
import { db } from './firebase';

export interface Transaction {
  id: string;
  date: string;
  merchant: string;
  amount: number;
  category: string;
  subcategory?: string;
  confidence?: number;
  description: string;
  emailId: string;
  userId: string;
  manuallyEdited: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface Category {
  id: string;
  name: string;
  icon: string;
  color: string;
  keywords: string[];
  userId?: string;
  isSystem: boolean;
}

/**
 * Subscribe to user's transactions
 */
export const subscribeToTransactions = (
  userId: string,
  callback: (transactions: Transaction[]) => void,
  filters?: {
    category?: string;
    startDate?: string;
    endDate?: string;
  }
) => {
  const constraints: QueryConstraint[] = [
    where('userId', '==', userId),
  ];

  if (filters?.category) {
    constraints.push(where('category', '==', filters.category));
  }

  if (filters?.startDate) {
    constraints.push(where('date', '>=', filters.startDate));
  }

  if (filters?.endDate) {
    constraints.push(where('date', '<=', filters.endDate));
  }

  constraints.push(orderBy('date', 'desc'));

  const q = query(collection(db, 'transactions'), ...constraints);

  return onSnapshot(q, (snapshot) => {
    const transactions: Transaction[] = [];
    snapshot.forEach((doc) => {
      transactions.push({ id: doc.id, ...doc.data() } as Transaction);
    });
    callback(transactions);
  });
};

/**
 * Subscribe to categories
 */
export const subscribeToCategories = (
  userId: string,
  callback: (categories: Category[]) => void
) => {
  const q = query(
    collection(db, 'categories'),
    where('isSystem', '==', true)
  );

  return onSnapshot(q, (snapshot) => {
    const categories: Category[] = [];
    snapshot.forEach((doc) => {
      categories.push({ id: doc.id, ...doc.data() } as Category);
    });
    callback(categories);
  });
};

/**
 * Update transaction category
 */
export const updateTransactionCategory = async (
  transactionId: string,
  category: string,
  subcategory?: string
): Promise<void> => {
  const transactionRef = doc(db, 'transactions', transactionId);
  await updateDoc(transactionRef, {
    category,
    subcategory: subcategory || null,
    manuallyEdited: true,
    updatedAt: new Date(),
  });
};
