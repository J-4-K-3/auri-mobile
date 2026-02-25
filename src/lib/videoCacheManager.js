/**
 * Video Cache Manager
 * Uses expo-file-system for caching video files (similar to Cache API in web)
 * Reduces bandwidth by caching videos locally
 */

import * as FileSystem from "expo-file-system";
import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

// Cache directory for videos
const CACHE_DIR = FileSystem.cacheDirectory ? `${FileSystem.cacheDirectory}videos/` : null;

// Metadata storage key for cache index
const CACHE_INDEX_KEY = "@auri_video_cache_index";

// Max cache size in bytes (100MB)
const MAX_CACHE_SIZE = 100 * 1024 * 1024;

// Cache expiration in milliseconds (7 days)
const CACHE_EXPIRATION = 7 * 24 * 60 * 60 * 1000;

/**
 * Ensure cache directory exists
 */
const ensureCacheDir = async () => {
  if (!CACHE_DIR) {
    console.warn("Cache directory not available");
    return false;
  }
  try {
    const dirInfo = await FileSystem.getInfoAsync(CACHE_DIR);
    if (!dirInfo.exists) {
      await FileSystem.makeDirectoryAsync(CACHE_DIR, { intermediates: true });
    }
    return true;
  } catch (error) {
    console.warn("Failed to create cache directory", error);
    return false;
  }
};

/**
 * Get cache key for a reel video
 */
export const getCacheKey = (reelId) => {
  if (!reelId) return null;
  return `reel_video_${reelId}`;
};

/**
 * Get cached video local URI if available and valid
 */
export const getCachedVideo = async (reelId, videoUri) => {
  if (!reelId || !videoUri) return null;
  
  try {
    const cacheKey = getCacheKey(reelId);
    
    // Get cached metadata from AsyncStorage
    const cacheDataStr = await AsyncStorage.getItem(cacheKey);
    if (!cacheDataStr) {
      return null;
    }
    
    const cacheData = JSON.parse(cacheDataStr);
    
    // Check if cache is expired
    if (Date.now() > cacheData.expiresAt) {
      // Clean up expired cache
      await removeCachedVideo(reelId);
      return null;
    }
    
    // Check if file exists
    if (cacheData.localUri) {
      const fileInfo = await FileSystem.getInfoAsync(cacheData.localUri);
      if (fileInfo.exists) {
        console.log(`[Cache Hit] Reel ${reelId} video found in cache`);
        return cacheData.localUri;
      }
    }
    
    // File doesn't exist, clean up metadata
    await AsyncStorage.removeItem(cacheKey);
    return null;
  } catch (error) {
    console.warn("Failed to get cached video", error);
    return null;
  }
};

/**
 * Download and cache a video file
 */
export const cacheVideo = async (reelId, videoUri) => {
  if (!reelId || !videoUri) return null;
  
  try {
    // Check if already cached
    const existing = await getCachedVideo(reelId, videoUri);
    if (existing) {
      return existing;
    }
    
    // Ensure cache directory exists
    const dirReady = await ensureCacheDir();
    if (!dirReady) {
      return null;
    }
    
    // Generate unique filename
    const cacheKey = getCacheKey(reelId);
    const fileName = `${reelId}_${Date.now()}.mp4`;
    const localUri = `${CACHE_DIR}${fileName}`;
    
    console.log(`[Cache] Downloading video for reel ${reelId}`);
    
    // Download the video
    const downloadResult = await FileSystem.downloadAsync(videoUri, localUri);
    
    if (downloadResult.status !== 200) {
      console.warn(`[Cache] Failed to download video, status: ${downloadResult.status}`);
      return null;
    }
    
    // Store cache metadata
    const cacheData = {
      reelId,
      originalUri: videoUri,
      localUri,
      cachedAt: Date.now(),
      expiresAt: Date.now() + CACHE_EXPIRATION,
      size: downloadResult.headers?.["Content-Length"] || 0,
    };
    
    await AsyncStorage.setItem(cacheKey, JSON.stringify(cacheData));
    
    // Update cache index
    await updateCacheIndex(reelId, localUri);
    
    console.log(`[Cache] Video cached successfully for reel ${reelId}`);
    return localUri;
  } catch (error) {
    console.warn("Failed to cache video", error);
    return null;
  }
};

/**
 * Remove a cached video
 */
export const removeCachedVideo = async (reelId) => {
  if (!reelId) return;
  
  try {
    const cacheKey = getCacheKey(reelId);
    const cacheDataStr = await AsyncStorage.getItem(cacheKey);
    
    if (cacheDataStr) {
      const cacheData = JSON.parse(cacheDataStr);
      
      // Delete the file
      if (cacheData.localUri) {
        try {
          await FileSystem.deleteAsync(cacheData.localUri, { idempotent: true });
        } catch (e) {
          // File might not exist, ignore
        }
      }
      
      // Remove metadata
      await AsyncStorage.removeItem(cacheKey);
      
      // Remove from index
      await removeFromCacheIndex(reelId);
      
      console.log(`[Cache] Removed cached video for reel ${reelId}`);
    }
  } catch (error) {
    console.warn("Failed to remove cached video", error);
  }
};

/**
 * Update cache index for tracking all cached items
 */
const updateCacheIndex = async (reelId, localUri) => {
  try {
    const indexStr = await AsyncStorage.getItem(CACHE_INDEX_KEY);
    const index = indexStr ? JSON.parse(indexStr) : {};
    
    index[reelId] = {
      localUri,
      indexedAt: Date.now(),
    };
    
    await AsyncStorage.setItem(CACHE_INDEX_KEY, JSON.stringify(index));
  } catch (error) {
    console.warn("Failed to update cache index", error);
  }
};

/**
 * Remove from cache index
 */
const removeFromCacheIndex = async (reelId) => {
  try {
    const indexStr = await AsyncStorage.getItem(CACHE_INDEX_KEY);
    if (!indexStr) return;
    
    const index = JSON.parse(indexStr);
    delete index[reelId];
    
    await AsyncStorage.setItem(CACHE_INDEX_KEY, JSON.stringify(index));
  } catch (error) {
    console.warn("Failed to remove from cache index", error);
  }
};

/**
 * Get cache statistics
 */
export const getCacheStats = async () => {
  try {
    const indexStr = await AsyncStorage.getItem(CACHE_INDEX_KEY);
    const index = indexStr ? JSON.parse(indexStr) : {};
    
    let totalSize = 0;
    let validCount = 0;
    const items = [];
    
    for (const [reelId, data] of Object.entries(index)) {
      try {
        if (data.localUri) {
          const fileInfo = await FileSystem.getInfoAsync(data.localUri);
          if (fileInfo.exists) {
            const size = fileInfo.size || 0;
            totalSize += size;
            validCount++;
            items.push({
              reelId,
              size,
              cachedAt: data.indexedAt,
            });
          }
        }
      } catch (e) {
        // File might not exist
      }
    }
    
    return {
      totalSize,
      itemCount: validCount,
      maxSize: MAX_CACHE_SIZE,
      usagePercent: ((totalSize / MAX_CACHE_SIZE) * 100).toFixed(2),
      items,
    };
  } catch (error) {
    console.warn("Failed to get cache stats", error);
    return {
      totalSize: 0,
      itemCount: 0,
      maxSize: MAX_CACHE_SIZE,
      usagePercent: "0",
      items: [],
    };
  }
};

/**
 * Clear all expired cache entries
 */
export const clearExpiredCache = async () => {
  try {
    const indexStr = await AsyncStorage.getItem(CACHE_INDEX_KEY);
    const index = indexStr ? JSON.parse(indexStr) : {};
    const now = Date.now();
    let clearedCount = 0;
    
    for (const [reelId, data] of Object.entries(index)) {
      try {
        // Get full cache metadata
        const cacheKey = getCacheKey(reelId);
        const cacheDataStr = await AsyncStorage.getItem(cacheKey);
        
        if (cacheDataStr) {
          const cacheData = JSON.parse(cacheDataStr);
          
          // Check if expired
          if (now > cacheData.expiresAt) {
            // Delete file
            if (cacheData.localUri) {
              try {
                await FileSystem.deleteAsync(cacheData.localUri, { idempotent: true });
              } catch (e) {
                // Ignore
              }
            }
            
            // Remove metadata
            await AsyncStorage.removeItem(cacheKey);
            delete index[reelId];
            clearedCount++;
          }
        }
      } catch (e) {
        console.warn(`Failed to check cache for reel ${reelId}`, e);
      }
    }
    
    // Update index
    await AsyncStorage.setItem(CACHE_INDEX_KEY, JSON.stringify(index));
    
    console.log(`[Cache] Cleared ${clearedCount} expired entries`);
    return clearedCount;
  } catch (error) {
    console.warn("Failed to clear expired cache", error);
    return 0;
  }
};

/**
 * Clear all cached videos
 */
export const clearAllCache = async () => {
  try {
    // Clear all cache files
    if (CACHE_DIR) {
      try {
        await FileSystem.deleteAsync(CACHE_DIR, { idempotent: true });
        await FileSystem.makeDirectoryAsync(CACHE_DIR, { intermediates: true });
      } catch (e) {
        console.warn("Failed to clear cache directory", e);
      }
    }
    
    // Clear all cache metadata
    const indexStr = await AsyncStorage.getItem(CACHE_INDEX_KEY);
    if (indexStr) {
      const index = JSON.parse(indexStr);
      for (const reelId of Object.keys(index)) {
        await AsyncStorage.removeItem(getCacheKey(reelId));
      }
    }
    
    await AsyncStorage.removeItem(CACHE_INDEX_KEY);
    
    console.log("[Cache] All video cache cleared");
  } catch (error) {
    console.warn("Failed to clear all cache", error);
  }
};

/**
 * Preload/cache multiple videos in background
 */
export const preloadVideos = async (reels) => {
  if (!reels || !Array.isArray(reels)) return;
  
  const cachePromises = reels
    .filter(reel => reel?.id && reel?.videoUrl)
    .map(async (reel) => {
      try {
        // Check if already cached first
        const cached = await getCachedVideo(reel.id, reel.videoUrl);
        if (!cached) {
          await cacheVideo(reel.id, reel.videoUrl);
        }
      } catch (e) {
        // Silent fail for background preloading
      }
    });
  
  // Run in batches to avoid too many concurrent downloads
  const BATCH_SIZE = 3;
  for (let i = 0; i < cachePromises.length; i += BATCH_SIZE) {
    const batch = cachePromises.slice(i, i + BATCH_SIZE);
    await Promise.all(batch);
  }
};

export default {
  getCacheKey,
  getCachedVideo,
  cacheVideo,
  removeCachedVideo,
  getCacheStats,
  clearExpiredCache,
  clearAllCache,
  preloadVideos,
};

