// appwrite.js
import { Client, Account, Databases, Storage, ID, InputFile, Permission, Role, Query } from 'react-native-appwrite';
import Constants from 'expo-constants';

const getEnvVariable = (key, fallback = '') => {
  return Constants.expoConfig?.extra?.[key] || process.env[key] || fallback;
};

export const appwriteConfig = {
  endpoint: getEnvVariable('EXPO_PUBLIC_APPWRITE_ENDPOINT'),
  projectId: getEnvVariable('EXPO_PUBLIC_APPWRITE_PROJECT_ID'),
};

const client = new Client()
  .setEndpoint(appwriteConfig.endpoint)
  .setProject(appwriteConfig.projectId);

export const account = new Account(client);
export const databases = new Databases(client);
export const storage = new Storage(client);
export const IDs = ID;

export const APPWRITE_DATABASE_ID = getEnvVariable('EXPO_PUBLIC_APPWRITE_DATABASE_ID');
export const APPWRITE_BUCKET_ID = getEnvVariable('EXPO_PUBLIC_APPWRITE_BUCKET_ID');

// APPWRITE_DATABASE_ID Tables IDs
export const COLLECTION_USERS_ID = getEnvVariable('EXPO_PUBLIC_COLLECTION_USERS_ID');
export const COLLECTION_STORIES_ID = getEnvVariable('EXPO_PUBLIC_COLLECTION_STORIES_ID');
export const COLLECTION_POSTS_ID = getEnvVariable('EXPO_PUBLIC_COLLECTION_POSTS_ID');
export const COLLECTION_NOTIFICATIONS_ID = getEnvVariable('EXPO_PUBLIC_COLLECTION_NOTIFICATIONS_ID');
export const COLLECTION_REELS_ID = getEnvVariable('EXPO_PUBLIC_COLLECTION_REELS_ID');
export const COLLECTION_FOLLOWS_ID = getEnvVariable('EXPO_PUBLIC_COLLECTION_FOLLOWS_ID');
export const COLLECTION_COMMENTS_ID = getEnvVariable('EXPO_PUBLIC_COLLECTION_COMMENTS_ID');

// NEW COLLECTIONS - FOR SHOP - CART/ORDERS/WISHLIST/BOOKMARKS
export const COLLECTION_SHOP_CART_ID = getEnvVariable('EXPO_PUBLIC_COLLECTION_SHOP_CART_ID');
export const COLLECTION_SHOP_ORDERS_ID = getEnvVariable('EXPO_PUBLIC_COLLECTION_SHOP_ORDERS_ID');
export const COLLECTION_SHOP_WISHLIST_ID = getEnvVariable('EXPO_PUBLIC_COLLECTION_SHOP_WISHLIST_ID');
export const COLLECTION_SHOP_BOOKMARKS_ID = getEnvVariable('EXPO_PUBLIC_COLLECTION_SHOP_BOOKMARKS_ID');

// Orders collection - alias for COLLECTION_SHOP_ORDERS_ID (must be after COLLECTION_SHOP_ORDERS_ID)
export const COLLECTION_ORDERS_ID = COLLECTION_SHOP_ORDERS_ID;

// Order Results collection for completed orders
export const COLLECTION_ORDER_RESULT_ID = getEnvVariable('EXPO_PUBLIC_COLLECTION_ORDER_RESULT_ID');

// SHOP COLLECTIONS - PRODUCTS AND SELLERS
export const COLLECTION_PRODUCTS_ID = getEnvVariable('EXPO_PUBLIC_COLLECTION_PRODUCTS_ID');
export const COLLECTION_SELLERS_ID = getEnvVariable('EXPO_PUBLIC_COLLECTION_SELLERS_ID');

// USER ACCOUNTS COLLECTION - For multi-account support
export const COLLECTION_USER_ACCOUNTS_ID = getEnvVariable('EXPO_PUBLIC_COLLECTION_USER_ACCOUNTS_ID');

export default client;

export { InputFile, Permission, Role, Query };