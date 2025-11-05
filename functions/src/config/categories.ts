import { Category } from '../types/transaction';

/**
 * Default system categories
 * These are available to all users and cannot be deleted
 */
export const DEFAULT_CATEGORIES: Omit<Category, 'id' | 'createdAt'>[] = [
  {
    name: 'Groceries & Supermarket',
    icon: '🛒',
    color: '#4CAF50',
    keywords: ['supermarket', 'grocery', 'food', 'market', 'trader joes', 'whole foods', 'safeway', 'kroger', 'walmart'],
    isSystem: true,
  },
  {
    name: 'Restaurants & Dining',
    icon: '🍽️',
    color: '#FF9800',
    keywords: ['restaurant', 'cafe', 'coffee', 'dining', 'food delivery', 'uber eats', 'doordash', 'grubhub'],
    isSystem: true,
  },
  {
    name: 'Entertainment',
    icon: '🎬',
    color: '#E91E63',
    keywords: ['netflix', 'spotify', 'cinema', 'movie', 'theater', 'concert', 'entertainment', 'disney', 'hulu', 'prime video'],
    isSystem: true,
  },
  {
    name: 'Transportation',
    icon: '🚗',
    color: '#2196F3',
    keywords: ['gas', 'fuel', 'uber', 'lyft', 'taxi', 'parking', 'transit', 'car', 'auto', 'chevron', 'shell', 'bp'],
    isSystem: true,
  },
  {
    name: 'Shopping',
    icon: '🛍️',
    color: '#9C27B0',
    keywords: ['amazon', 'target', 'shopping', 'retail', 'store', 'ebay', 'etsy'],
    isSystem: true,
  },
  {
    name: 'Utilities & Bills',
    icon: '💡',
    color: '#607D8B',
    keywords: ['electric', 'water', 'gas', 'utility', 'internet', 'phone', 'bill', 'pg&e', 'at&t', 'verizon', 'comcast'],
    isSystem: true,
  },
  {
    name: 'Healthcare',
    icon: '🏥',
    color: '#F44336',
    keywords: ['pharmacy', 'doctor', 'hospital', 'medical', 'health', 'dental', 'cvs', 'walgreens', 'clinic'],
    isSystem: true,
  },
  {
    name: 'Home & Garden',
    icon: '🏡',
    color: '#8BC34A',
    keywords: ['home depot', 'lowes', 'ikea', 'furniture', 'hardware', 'garden', 'home improvement'],
    isSystem: true,
  },
  {
    name: 'Travel',
    icon: '✈️',
    color: '#00BCD4',
    keywords: ['hotel', 'airbnb', 'airline', 'flight', 'travel', 'vacation', 'booking', 'expedia', 'airport'],
    isSystem: true,
  },
  {
    name: 'Subscriptions',
    icon: '📱',
    color: '#FF5722',
    keywords: ['subscription', 'membership', 'recurring', 'monthly', 'annual'],
    isSystem: true,
  },
  {
    name: 'Personal Care',
    icon: '💆',
    color: '#E1BEE7',
    keywords: ['salon', 'spa', 'haircut', 'beauty', 'gym', 'fitness', 'personal care'],
    isSystem: true,
  },
  {
    name: 'Education',
    icon: '📚',
    color: '#FFC107',
    keywords: ['school', 'education', 'course', 'book', 'learning', 'tuition', 'udemy', 'coursera'],
    isSystem: true,
  },
  {
    name: 'Other',
    icon: '📋',
    color: '#9E9E9E',
    keywords: [],
    isSystem: true,
  },
];

/**
 * Initialize default categories in Firestore
 * Should be called during setup or migration
 */
export async function initializeDefaultCategories(db: FirebaseFirestore.Firestore): Promise<void> {
  const categoriesRef = db.collection('categories');
  const batch = db.batch();

  for (const category of DEFAULT_CATEGORIES) {
    // Check if category already exists
    const existingCategory = await categoriesRef
      .where('name', '==', category.name)
      .where('isSystem', '==', true)
      .limit(1)
      .get();

    if (existingCategory.empty) {
      const newCategoryRef = categoriesRef.doc();
      batch.set(newCategoryRef, {
        ...category,
        createdAt: new Date(),
      });
    }
  }

  await batch.commit();
  console.log('Default categories initialized');
}
