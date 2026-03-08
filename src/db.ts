import { openDB, IDBPDatabase } from 'idb';

export interface Business {
  id?: number;
  name: string;
  mapsUrl: string;
  phoneNumber: string;
  messaged: boolean;
  categoryId: number;
  notes?: string;
  lastCallDate?: number; // timestamp
  nextFollowUpDate?: number; // timestamp
  createdAt: number;
}

export interface Category {
  id?: number;
  name: string;
}

const DB_NAME = 'ColdCallProDB';
const DB_VERSION = 1;

export async function initDB(): Promise<IDBPDatabase> {
  return openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains('businesses')) {
        const businessStore = db.createObjectStore('businesses', {
          keyPath: 'id',
          autoIncrement: true,
        });
        businessStore.createIndex('phoneNumber', 'phoneNumber', { unique: true });
        businessStore.createIndex('categoryId', 'categoryId');
      }

      if (!db.objectStoreNames.contains('categories')) {
        const categoryStore = db.createObjectStore('categories', {
          keyPath: 'id',
          autoIncrement: true,
        });
        categoryStore.createIndex('name', 'name', { unique: true });

        // Initial categories
        categoryStore.add({ name: 'Medical' });
        categoryStore.add({ name: 'School' });
        categoryStore.add({ name: 'Real Estate' });
        categoryStore.add({ name: 'Restaurant' });
        categoryStore.add({ name: 'Tech' });
      }
    },
  });
}

export const dbService = {
  async getAllBusinesses(): Promise<Business[]> {
    const db = await initDB();
    return db.getAll('businesses');
  },

  async addBusiness(business: Omit<Business, 'id'>): Promise<number> {
    const db = await initDB();
    return db.add('businesses', business) as Promise<number>;
  },

  async updateBusiness(business: Business): Promise<number> {
    const db = await initDB();
    return db.put('businesses', business) as Promise<number>;
  },

  async deleteBusiness(id: number): Promise<void> {
    const db = await initDB();
    return db.delete('businesses', id);
  },

  async getAllCategories(): Promise<Category[]> {
    const db = await initDB();
    return db.getAll('categories');
  },

  async addCategory(name: string): Promise<number> {
    const db = await initDB();
    return db.add('categories', { name }) as Promise<number>;
  },

  async deleteCategory(id: number): Promise<void> {
    const db = await initDB();
    // Note: In a real app, you might want to handle businesses with this category
    return db.delete('categories', id);
  }
};
