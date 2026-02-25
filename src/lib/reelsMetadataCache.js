/**
 * Reels Metadata Cache
 * Uses AsyncStorage for caching reel metadata (similar to IndexedDB)
 * Reduces API calls by caching reel list responses
 */

import AsyncStorage from "@react-native-async-storage/async-storage";

// Cache key for reels list
const REELS_CACHE_KEY = "@auri_reels_cache";

// Cache key for last fetch time
const REELS_CACHE_TIME_KEY = "@auri_reels_cache_time";

// Cache expiration in milliseconds (1 hour for reel metadata)
const CACHE_EXPIRATION = 60 * 60 * 1000;

/**
 * Get cached reels metadata
 */
export const getCachedReelsMetadata = async () => {
  try {
    const cachedDataStr = await AsyncStorage.getItem(REELS_CACHE_KEY);
    const cacheTimeStr = await AsyncStorage.getItem(REELS_CACHE_TIME_KEY);
    
    if (!cachedDataStr || !cacheTimeStr) {
      return null;
    }
    
    const cacheTime = parseInt(cacheTimeStr, 10);
    const now = Date.now();
    
    // Check if cache is expired
    if (now - cacheTime > CACHE_EXPIRATION) {
      console.log("[Metadata Cache] Cache expired, will refresh");
      await clearReelsCache();
      return null;
    }
    
    const cachedData = JSON.parse(cachedDataStr);
    console.log(`[Metadata Cache] Cache hit, ${cachedData.length} reels`);
    
    return cachedData;
  } catch (error) {
    console.warn("Failed to get cached reels metadata", error);
    return null;
  }
};

/**
 * Cache reels metadata
 */
export const cacheReelsMetadata = async (reels) => {
  if (!reels || !Array.isArray(reels)) return;
  
  try {
    // Only cache essential metadata to reduce storage
    const metadataToCache = reels.map(reel => ({
      id: reel.id,
      userId: reel.userId,
      caption: reel.caption,
      videoUrl: reel.videoUrl,
      media: reel.media,
      likes: reel.likes,
      commentCount: reel.commentCount,
      audio: reel.audio,
      createdAt: reel.createdAt,
      author: reel.author ? {
        id: reel.author.id,
        name: reel.author.name,
        avatarUri: reel.author.avatarUri,
      } : null,
    }));
    
    await AsyncStorage.setItem(REELS_CACHE_KEY, JSON.stringify(metadataToCache));
    await AsyncStorage.setItem(REELS_CACHE_TIME_KEY, String(Date.now()));
    
    console.log(`[Metadata Cache] Cached ${metadataToCache.length} reels`);
  } catch (error) {
    console.warn("Failed to cache reels metadata", error);
  }
};

/**
 * Update a single reel in cache
 */
export const updateCachedReel = async (reel) => {
  if (!reel || !reel.id) return;
  
  try {
    const cachedDataStr = await AsyncStorage.getItem(REELS_CACHE_KEY);
    if (!cachedDataStr) return;
    
    const cachedData = JSON.parse(cachedDataStr);
    const index = cachedData.findIndex(r => r.id === reel.id);
    
    if (index !== -1) {
      // Update existing reel
      cachedData[index] = {
        ...cachedData[index],
        id: reel.id,
        userId: reel.userId,
        caption: reel.caption,
        videoUrl: reel.videoUrl,
        media: reel.media,
        likes: reel.likes,
        commentCount: reel.commentCount,
        audio: reel.audio,
        createdAt: reel.createdAt,
        author: reel.author ? {
          id: reel.author.id,
          name: reel.author.name,
          avatarUri: reel.author.avatarUri,
        } : null,
      };
      
      await AsyncStorage.setItem(REELS_CACHE_KEY, JSON.stringify(cachedData));
      console.log(`[Metadata Cache] Updated reel ${reel.id} in cache`);
    }
  } catch (error) {
    console.warn("Failed to update cached reel", error);
  }
};

/**
 * Add new reel to cache
 */
export const addReelToCache = async (reel) => {
  if (!reel || !reel.id) return;
  
  try {
    const cachedDataStr = await AsyncStorage.getItem(REELS_CACHE_KEY);
    let cachedData = cachedDataStr ? JSON.parse(cachedDataStr) : [];
    
    // Check if already exists
    if (cachedData.some(r => r.id === reel.id)) {
      return;
    }
    
    // Add new reel at the beginning
    const metadata = {
      id: reel.id,
      userId: reel.userId,
      caption: reel.caption,
      videoUrl: reel.videoUrl,
      media: reel.media,
      likes: reel.likes,
      commentCount: reel.commentCount,
      audio: reel.audio,
      createdAt: reel.createdAt,
      author: reel.author ? {
        id: reel.author.id,
        name: reel.author.name,
        avatarUri: reel.author.avatarUri,
      } : null,
    };
    
    cachedData.unshift(metadata);
    
    // Keep cache size manageable (max 100 reels)
    if (cachedData.length > 100) {
      cachedData = cachedData.slice(0, 100);
    }
    
    await AsyncStorage.setItem(REELS_CACHE_KEY, JSON.stringify(cachedData));
    console.log(`[Metadata Cache] Added reel ${reel.id} to cache`);
  } catch (error) {
    console.warn("Failed to add reel to cache", error);
  }
};

/**
 * Remove reel from cache
 */
export const removeReelFromCache = async (reelId) => {
  if (!reelId) return;
  
  try {
    const cachedDataStr = await AsyncStorage.getItem(REELS_CACHE_KEY);
    if (!cachedDataStr) return;
    
    const cachedData = JSON.parse(cachedDataStr);
    const filtered = cachedData.filter(r => r.id !== reelId);
    
    await AsyncStorage.setItem(REELS_CACHE_KEY, JSON.stringify(filtered));
    console.log(`[Metadata Cache] Removed reel ${reelId} from cache`);
  } catch (error) {
    console.warn("Failed to remove reel from cache", error);
  }
};

/**
 * Clear all reels cache
 */
export const clearReelsCache = async () => {
  try {
    await AsyncStorage.removeItem(REELS_CACHE_KEY);
    await AsyncStorage.removeItem(REELS_CACHE_TIME_KEY);
    console.log("[Metadata Cache] Cleared all cached reels");
  } catch (error) {
    console.warn("Failed to clear reels cache", error);
  }
};

/**
 * Get cache status
 */
export const getReelsCacheStatus = async () => {
  try {
    const cachedDataStr = await AsyncStorage.getItem(REELS_CACHE_KEY);
    const cacheTimeStr = await AsyncStorage.getItem(REELS_CACHE_TIME_KEY);
    
    if (!cachedDataStr || !cacheTimeStr) {
      return {
        cached: false,
        count: 0,
        age: null,
        expired: true,
      };
    }
    
    const cachedData = JSON.parse(cachedDataStr);
    const cacheTime = parseInt(cacheTimeStr, 10);
    const age = Date.now() - cacheTime;
    const expired = age > CACHE_EXPIRATION;
    
    return {
      cached: true,
      count: cachedData.length,
      age,
      expired,
      expiresIn: Math.max(0, CACHE_EXPIRATION - age),
    };
  } catch (error) {
    console.warn("Failed to get cache status", error);
    return {
      cached: false,
      count: 0,
      age: null,
      expired: true,
    };
  }
};

export default {
  getCachedReelsMetadata,
  cacheReelsMetadata,
  updateCachedReel,
  addReelToCache,
  removeReelFromCache,
  clearReelsCache,
  getReelsCacheStatus,
};

