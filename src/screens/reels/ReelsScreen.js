import React, { useRef, useState, useCallback, useEffect, memo } from "react";
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  Image,
  FlatList,
  StatusBar,
  TouchableWithoutFeedback,
  ActivityIndicator,
  Alert,
  Share,
  Animated,
  Modal,
} from "react-native";
import { useVideoPlayer, VideoView } from "expo-video";
import { useEvent } from "expo";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useSelector, useDispatch } from "react-redux";
import { useFocusEffect, useIsFocused } from "@react-navigation/native";
import { savePost, unsavePostForUser } from "../../store/slices/savedPostsSlice";
import NetInfo from "@react-native-community/netinfo";

import client, {
  APPWRITE_DATABASE_ID,
  COLLECTION_REELS_ID,
} from "../../lib/Appwrite";
import { listReels, likeReel, mapReelDocument } from "../../lib/reelsApi";
import { listUsersByIds } from "../../lib/usersApi";
import { spacing, colors } from "../../theme/tokens";
import {
  encodeLikeToken,
  normalizeLikeTokenArray,
} from "../../utils/socialEncoding";
import {
  selectOptimalQuality,
  getQualityVideoUri,
  analyzeNetworkChange,
  VIDEO_QUALITIES,
} from "../../utils/adaptiveBitrate";
import {
  saveBookmarkToRemote,
  removeBookmarkFromRemote,
} from "../../lib/postsApi";

// Cache utilities for bandwidth optimization
import {
  getCachedVideo,
  cacheVideo,
  preloadVideos,
  clearExpiredCache,
} from "../../lib/videoCacheManager";
import {
  getCachedReelsMetadata,
  cacheReelsMetadata,
  updateCachedReel,
} from "../../lib/reelsMetadataCache";

const { height, width } = Dimensions.get("window");
const DOUBLE_TAP_DELAY = 320;

const shuffleArray = (array) => {
  if (!Array.isArray(array)) return [];
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
};

const mergeReels = (previous, incoming) => {
  const map = new Map(previous.map((item) => [item.id, item]));
  incoming.forEach((reel) => {
    if (!reel?.id) return;
    const existing = map.get(reel.id) ?? {};
    const likes = normalizeLikeTokenArray(
      Array.isArray(reel.likes) ? reel.likes : existing.likes
    );
    const commentCount =
      typeof reel.commentCount === "number"
        ? reel.commentCount
        : typeof existing.commentCount === "number"
        ? existing.commentCount
        : Array.isArray(reel.comments)
        ? reel.comments.length
        : Array.isArray(existing.comments)
        ? existing.comments.length
        : 0;

    map.set(reel.id, {
      ...existing,
      ...reel,
      likes,
      commentCount,
    });
  });

  return Array.from(map.values());
};

export const ReelsScreen = ({ navigation, route }) => {
  const dispatch = useDispatch();
  const authUserId = useSelector((state) => state.auth.userId);
  const usersById = useSelector((state) => state.users.byId);
  const [reels, setReels] = useState([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const lastTapRef = useRef(0);
  const flatListRef = useRef(null);
  const allShuffledReelsRef = useRef([]);
  // ADD: handle deep link reelId and scroll to it
  const targetReelId = route?.params?.reelId;
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMoreReels, setHasMoreReels] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  // Stable viewability config (must not be recreated each render)
  const viewabilityConfigRef = useRef({
    itemVisiblePercentThreshold: 80, // require 80% visibility for stable playback
    minimumViewTime: 200, // ms - require 200ms visible before switching
  });
  // ADD: Pause trigger ref to signal all players to pause when screen loses focus
  const pauseTriggerRef = useRef(0);
  const isScreenFocused = useIsFocused();
  
  // Function to trigger pause on all videos (when screen loses focus)
  const triggerPause = useCallback(() => {
    pauseTriggerRef.current += 1;
  }, []);


  // No need for manual createVideoPlayer - useVideoPlayer will handle lifecycle
  // The FlatList keeps 4 videos in memory (windowSize={4}) for smooth transitions

  const hydrateAuthors = useCallback(
    async (documents) => {
      const userIds = Array.from(
        new Set(
          documents
            .map((doc) => doc?.userId)
            .filter((value) => typeof value === "string" && value.length)
        )
      ).filter((id) => !usersById[id]);

      if (!userIds.length) {
        return {};
      }

      try {
        const fetched = await listUsersByIds(userIds);
        return fetched.reduce((acc, user) => {
          if (user?.id) {
            acc[user.id] = user;
          }
          return acc;
        }, {});
      } catch (error) {
        console.warn("Unable to preload reel authors", error);
        return {};
      }
    },
    [usersById]
  );

  const loadReels = useCallback(async () => {
    try {
      setLoading(true);
      
      // CACHE STRATEGY: Check cache first for faster initial load
      let cachedReels = null;
      let useCache = false;
      
      try {
        cachedReels = await getCachedReelsMetadata();
        if (cachedReels && cachedReels.length > 0) {
          console.log(`[Cache] Found ${cachedReels.length} cached reels, using for fast load`);
          useCache = true;
          
          // Shuffle cached reels for immediate random order
          let shuffledCached = shuffleArray(cachedReels);
          
          // Ensure targeted reel is at top if loading from cache
          if (targetReelId) {
            const cachedTargetIdx = shuffledCached.findIndex(r => r.id === targetReelId);
            if (cachedTargetIdx !== -1) {
              const [targetReel] = shuffledCached.splice(cachedTargetIdx, 1);
              shuffledCached = [targetReel, ...shuffledCached];
            }
          }
          
          // Enrich cached reels with author data from Redux
          const enrichedCached = shuffledCached.map(reel => ({
            ...reel,
            author: reel.author ?? usersById[reel.userId] ?? null,
          }));
          setReels((prev) => mergeReels(prev, enrichedCached));
        }
      } catch (cacheError) {
        console.warn("[Cache] Failed to load from cache, fetching fresh data", cacheError);
      }
      
      // Always fetch fresh data in background to update cache
      try {
        const documents = await listReels();
        
        // Shuffle fresh data and store in ref for pagination consistency
        let shuffledDocs = shuffleArray(documents);
        
        // If we have a targetReelId from deep link, move it to the top to ensure it loads
        if (targetReelId) {
          const targetIdx = shuffledDocs.findIndex(r => r.id === targetReelId);
          if (targetIdx !== -1) {
            const [targetReel] = shuffledDocs.splice(targetIdx, 1);
            shuffledDocs = [targetReel, ...shuffledDocs];
          }
        }
        
        allShuffledReelsRef.current = shuffledDocs;
        
        // If we had cached data, merge with fresh data to get latest
        const limitedDocuments = shuffledDocs.slice(0, 20);
        const authorMap = await hydrateAuthors(limitedDocuments);
        const withAuthors = limitedDocuments.map((reel) => ({
          ...reel,
          author:
            reel.author ??
            authorMap[reel.userId] ??
            usersById[reel.userId] ??
            null,
        }));
        
        // Update state with fresh data
        setReels((prev) => mergeReels(prev, withAuthors));
        
        // Cache the fresh metadata for next time
        try {
          await cacheReelsMetadata(withAuthors);
          console.log("[Cache] Cached fresh reel metadata");
        } catch (cacheError) {
          console.warn("[Cache] Failed to cache reels metadata", cacheError);
        }
        
        // Start background video preloading for visible/adjacent reels
        setTimeout(() => {
          preloadVideos(withAuthors.slice(0, 5)).catch(() => {});
        }, 1000);
        
      } catch (apiError) {
        console.error("Unable to load reels from API", apiError);
        // If API fails but we have cache, keep using cache
        if (!useCache) {
          Alert.alert("Reels", "We couldn't load reels right now.");
        }
      }
    } finally {
      setLoading(false);
    }
  }, [hydrateAuthors, usersById]);

  const loadMoreReels = useCallback(async () => {
    if (loadingMore || !hasMoreReels) return;

    try {
      setLoadingMore(true);
      
      // Use stored shuffled order for consistent pagination
      let documents = allShuffledReelsRef.current;
      
      // Fallback if ref is empty for some reason
      if (documents.length === 0) {
        const freshDocs = await listReels();
        allShuffledReelsRef.current = shuffleArray(freshDocs);
        documents = allShuffledReelsRef.current;
      }
      
      const loadedCount = reels.length;
      const nextBatch = documents.slice(loadedCount, loadedCount + 10);

      if (nextBatch.length === 0) {
        setHasMoreReels(false);
        return;
      }

      const authorMap = await hydrateAuthors(nextBatch);
      const withAuthors = nextBatch.map((reel) => ({
        ...reel,
        author:
          reel.author ??
          authorMap[reel.userId] ??
          usersById[reel.userId] ??
          null,
      }));
      setReels((prev) => mergeReels(prev, withAuthors));
    } catch (error) {
      console.error("Unable to load more reels", error);
    } finally {
      setLoadingMore(false);
    }
  }, [loadingMore, hasMoreReels, reels.length, hydrateAuthors, usersById]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadReels();
    setRefreshing(false);
  }, [loadReels]);

  useEffect(() => {
    loadReels();
  }, [loadReels]);

  // ADD: Ensure first video starts as active if not already set
  useEffect(() => {
    if (reels.length > 0 && activeIndex === 0) {
      console.log('First video loaded, ensuring it will play');
    }
  }, [reels.length, activeIndex]);

  // ADD: handle deep link reelId and scroll to it
  useEffect(() => {
    if (!targetReelId || !reels.length || !flatListRef.current) {
      return;
    }

    const targetIndex = reels.findIndex((reel) => reel.id === targetReelId);
    if (targetIndex !== -1) {
      // Scroll to the target reel
      flatListRef.current.scrollToIndex({
        index: targetIndex,
        animated: true,
      });
      setActiveIndex(targetIndex);
    }
  }, [targetReelId, reels]);

  useEffect(() => {
    const subscription = client.subscribe(
      `databases.${APPWRITE_DATABASE_ID}.collections.${COLLECTION_REELS_ID}.documents`,
      async (event) => {
        const { payload } = event;
        if (!payload) return;

        const mapped = mapReelDocument({ ...payload, id: payload.$id });
        const authors = await hydrateAuthors([mapped]);
        const enriched = {
          ...mapped,
          author: authors[mapped.userId] ?? usersById[mapped.userId] ?? null,
        };

        setReels((prev) => mergeReels(prev, [enriched]));
      }
    );

    return () => {
      subscription();
    };
  }, [hydrateAuthors, usersById]);

  const handleToggleLike = useCallback(
    async (reel) => {
      if (!authUserId || !reel?.id) {
        return;
      }

      const likeToken = encodeLikeToken(authUserId);
      if (!likeToken) {
        return;
      }

      const reelLikes = normalizeLikeTokenArray(reel.likes);
      const hasLiked = reelLikes.includes(likeToken);

      setReels((prev) =>
        prev.map((item) => {
          if (item.id !== reel.id) return item;
          const likesSet = new Set(normalizeLikeTokenArray(item.likes));
          if (likesSet.has(likeToken)) {
            likesSet.delete(likeToken);
          } else {
            likesSet.add(likeToken);
          }
          return {
            ...item,
            likes: Array.from(likesSet),
          };
        })
      );

      try {
        const { likes } = await likeReel({
          reelId: reel.id,
          userId: authUserId,
          currentLikes: reelLikes,
          ownerId: reel.userId,
        });
        const normalizedLikes = normalizeLikeTokenArray(likes);
        setReels((prev) =>
          prev.map((item) =>
            item.id === reel.id
              ? {
                  ...item,
                  likes: normalizedLikes,
                }
              : item
          )
        );
      } catch (error) {
        console.error("Unable to toggle like", error);
        setReels((prev) =>
          prev.map((item) => {
            if (item.id !== reel.id) return item;
            const likesSet = new Set(normalizeLikeTokenArray(item.likes));
            if (hasLiked) {
              likesSet.add(likeToken);
            } else {
              likesSet.delete(likeToken);
            }
            return {
              ...item,
              likes: Array.from(likesSet),
            };
          })
        );
        Alert.alert("Reel", "We couldn't update the like. Please try again.");
      }
    },
    [authUserId]
  );

  const handleVideoTap = useCallback(
    (reel) => {
      const now = Date.now();
      if (now - lastTapRef.current < DOUBLE_TAP_DELAY) {
        handleToggleLike(reel);
      }
      lastTapRef.current = now;
    },
    [handleToggleLike]
  );

  const onViewableItemsChanged = useRef(({ viewableItems }) => {
    const visible = viewableItems
      .filter(v => v.isViewable)
      .sort((a, b) => b.itemVisiblePercent - a.itemVisiblePercent);

    if (visible.length > 0) {
      console.log(`Active reel index: ${visible[0].index}, visibility: ${visible[0].itemVisiblePercent}%`);
      setActiveIndex(visible[0].index);
    }
  });

  // ADD: Pause video when screen loses focus to stop sound
  useFocusEffect(
    useCallback(() => {
      // When screen loses focus, trigger pause on all videos
      return () => {
        triggerPause();
      };
    }, [triggerPause])
  );

  // Create stable callback references that don't change on every render
  const handleOnToggleLike = useCallback(
    (item) => {
      return () => handleToggleLike(item);
    },
    [handleToggleLike]
  );

  const handleOnVideoTap = useCallback(
    (item) => {
      return () => handleVideoTap(item);
    },
    [handleVideoTap]
  );

  const renderItem = useCallback(
    ({ item, index }) => {
      const author = item.author ??
        usersById[item.userId] ?? {
          name: "Auri Friend",
          avatarUri: null,
        };

      return (
        <MemoizedReelCard
          key={item.id}
          reel={item}
          author={author}
          isActive={index === activeIndex}
          onBack={() => navigation.goBack()}
          onSearch={() => navigation.navigate("Explore")}
          onToggleLike={handleOnToggleLike(item)}
          onDoubleTap={handleOnVideoTap(item)}
          authUserId={authUserId}
          navigation={navigation}
          dispatch={dispatch}
          pauseSignal={pauseTriggerRef.current}
        />
      );
    },
    [
      activeIndex,
      authUserId,
      dispatch,
      handleOnToggleLike,
      handleOnVideoTap,
      navigation,
      usersById,
    ]
  );

  const keyExtractor = useCallback((item) => item.id, []);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" translucent />
      {loading && !reels.length ? (
        <View style={styles.loader}>
          <ActivityIndicator size="large" color={colors.white} />
        </View>
      ) : null}
      <FlatList
        ref={flatListRef}
        data={reels}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        pagingEnabled
        showsVerticalScrollIndicator={false}
        onViewableItemsChanged={onViewableItemsChanged.current}
        viewabilityConfig={viewabilityConfigRef.current}
        snapToInterval={height}
        decelerationRate="fast"
        getItemLayout={(_, i) => ({
          length: height,
          offset: height * i,
          index: i,
        })}
        initialNumToRender={3} // Keep a few videos in memory for smooth playback
        maxToRenderPerBatch={2} // Render two per batch
        windowSize={4} // Larger window to avoid unmounting during scroll
        removeClippedSubviews={false} // Disabled for video components to prevent unmounting
        refreshing={refreshing}
        onRefresh={onRefresh}
        // Infinite scroll
        onEndReached={loadMoreReels}
        onEndReachedThreshold={0.5}
      />
    </View>
  );
};

function ReelCard({
  reel,
  author,
  isActive,
  onToggleLike,
  onDoubleTap,
  authUserId,
  navigation,
  dispatch,
  pauseSignal = 0,
}) {
  const lastTapRef = useRef(0);
  const [reported, setReported] = useState(false);
  const [bookmarked, setBookmarked] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [captionExpanded, setCaptionExpanded] = useState(false);
  const [networkState, setNetworkState] = useState(null);
  const [isVideoBuffering, setIsVideoBuffering] = useState(false);
  const [showLoading, setShowLoading] = useState(false);
  const [showHeart, setShowHeart] = useState(false);
  const [heartPosition, setHeartPosition] = useState({ x: 0, y: 0 });
  const [videoProgress, setVideoProgress] = useState(0);
  const [videoDuration, setVideoDuration] = useState(1);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [soundWaveAnimation] = useState(new Animated.Value(0));
  const [currentQuality, setCurrentQuality] = useState(VIDEO_QUALITIES.MEDIUM);
  const [previousNetworkState, setPreviousNetworkState] = useState(null);
  const [qualitySwitchInProgress, setQualitySwitchInProgress] = useState(false);
  const [playerError, setPlayerError] = useState(false);
  const scaleAnim = useRef(new Animated.Value(1)).current;
  
  // FIX: Add screen focus detection - only play when screen is focused
  const isScreenFocused = useIsFocused();

  const baseVideoUri =
    reel.media?.find((m) => m.type === "video")?.uri ?? reel.videoUrl ?? null;

  // CACHE: State for cached video URI
  const [cachedVideoUri, setCachedVideoUri] = useState(null);
  const [isCachingVideo, setIsCachingVideo] = useState(false);

  const [initialQuality] = useState(() =>
    selectOptimalQuality(networkState)
  );

  // CACHE: Check for cached video when reel changes
  useEffect(() => {
    if (!reel?.id || !baseVideoUri) {
      setCachedVideoUri(null);
      return;
    }

    const checkCache = async () => {
      try {
        const cached = await getCachedVideo(reel.id, baseVideoUri);
        if (cached) {
          console.log(`[${reel.id}] Using cached video: ${cached}`);
          setCachedVideoUri(cached);
        } else {
          setCachedVideoUri(null);
        }
      } catch (error) {
        console.warn(`[${reel.id}] Failed to check video cache`, error);
        setCachedVideoUri(null);
      }
    };

    checkCache();
  }, [reel?.id, baseVideoUri]);

  // CACHE: Start caching video when it becomes active (if not already cached)
  useEffect(() => {
    if (!isActive || !reel?.id || !baseVideoUri || cachedVideoUri || isCachingVideo) {
      return;
    }

    const startCaching = async () => {
      setIsCachingVideo(true);
      try {
        const cached = await cacheVideo(reel.id, baseVideoUri);
        if (cached) {
          console.log(`[${reel.id}] Video cached successfully: ${cached}`);
          setCachedVideoUri(cached);
        }
      } catch (error) {
        console.warn(`[${reel.id}] Failed to cache video`, error);
      } finally {
        setIsCachingVideo(false);
      }
    };

    // Delay caching slightly to not block initial load
    const timeout = setTimeout(startCaching, 2000);
    return () => clearTimeout(timeout);
  }, [isActive, reel?.id, baseVideoUri, cachedVideoUri, isCachingVideo]);

  // Select video URI - use cached version if available
  const effectiveVideoUri = cachedVideoUri || baseVideoUri || '';
  
  // Debug logging
  useEffect(() => {
    if (reel?.id) {
      console.log(`[${reel.id}] Video URI:`, { baseVideoUri, cachedVideoUri, effectiveVideoUri, isCachingVideo });
    }
  }, [reel?.id, baseVideoUri, cachedVideoUri, effectiveVideoUri, isCachingVideo]);

  // Use expo-video player - always call at top level with proper null handling
  // CRITICAL FIX: Never pass null and never auto-pause on creation
  // Let the playback effect handle play/pause logic
  const player = useVideoPlayer(
    { uri: effectiveVideoUri || '', useCaching: true, loop: true }
  );

  // Ensure player source is actually set when videoUri changes
  useEffect(() => {
    if (!player) return;
    
    console.log(`[${reel?.id}] Player source effect:`, { 
      playerReady: !!player,
      effectiveVideoUri,
      currentSource: player?.source
    });
  }, [player, effectiveVideoUri, reel?.id]);

  // Monitor video status for buffering
  useEffect(() => {
    if (!player || typeof player !== 'object') return;
    
    try {
      const handleStatusChange = () => {
        if (player?.status === 'loading') {
          setIsVideoBuffering(true);
        } else if (player?.status === 'readyToPlay' || player?.status === 'idle') {
          setIsVideoBuffering(false);
        }
      };
      
      handleStatusChange();
    } catch (err) {
      console.debug('Status check error:', err?.message);
    }
  }, [player]);

  // Monitor playback time for progress bar and handle looping
  useEffect(() => {
    if (!player || typeof player !== 'object') return;

    const interval = setInterval(() => {
      try {
        if (player?.duration && typeof player.duration === 'number' && player.duration > 0) {
          if (typeof player.currentTime === 'number') {
            const progress = (player.currentTime / player.duration) * 100;
            setVideoProgress(progress);
            setVideoDuration(player.duration);
            
            // LOOP LOGIC: If video is near the end (>95%) and we're actively watching, restart
            if (progress >= 95 && isActive && !isPaused) {
              console.log(`[${reel?.id}] Video at ${progress.toFixed(1)}%, restarting loop`);
              try {
                // Reset to beginning
                player.currentTime = 0;
                // Ensure playback continues
                if (typeof player.play === 'function') {
                  Promise.resolve(player.play()).catch(() => {});
                }
              } catch (err) {
                console.debug('Loop restart error:', err?.message);
              }
            }
          }
        }
      } catch (err) {
        // Ignore progress errors
      }
    }, 100);
    return () => clearInterval(interval);
  }, [player, isActive, isPaused, reel?.id]);

  const likeToken = encodeLikeToken(authUserId);
  const normalizedLikes = normalizeLikeTokenArray(reel.likes);
  const liked =
    likeToken && normalizedLikes.length
      ? normalizedLikes.includes(likeToken)
      : false;
  const likeCount = normalizedLikes.length;
  const commentCount =
    typeof reel?.commentCount === "number"
      ? reel.commentCount
      : Array.isArray(reel?.comments)
      ? reel.comments.length
      : 0;

  // Network monitoring for intelligent loading states
  // NOTE: Quality switching disabled during playback to avoid player recreation issues
  // Quality is set once on initial load based on network state
  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(state => {
      setNetworkState(state);
    });

    NetInfo.fetch().then(state => {
      setNetworkState(state);
      // Set optimal quality only on initial load, not during playback
      if (!previousNetworkState) {
        const optimalQuality = selectOptimalQuality(state);
        setCurrentQuality(optimalQuality);
        setPreviousNetworkState(state);
      }
    });

    return () => unsubscribe();
  }, [previousNetworkState]);

  // FIX: Control video playback with THREE gates: isActive, isScreenFocused, and isPaused
  // This prevents background audio when navigating away from the screen
  useEffect(() => {
    if (!player || typeof player !== 'object') {
      return;
    }
    
    try {
      // Type checking before calling methods
      const hasPlayMethod = typeof player?.play === 'function';
      const hasPauseMethod = typeof player?.pause === 'function';
      
      if (!hasPlayMethod || !hasPauseMethod) {
        console.debug('Player methods not available');
        return;
      }
      
      // THREE gates for playback: visible + focused + not paused
      const shouldPlay = isActive && isScreenFocused && !isPaused;
      
      if (shouldPlay) {
        console.log(`[${reel?.id}] Playing video - isActive=${isActive}, isScreenFocused=${isScreenFocused}, isPaused=${isPaused}`);
        Promise.resolve(player.play()).catch(err => {
          console.debug('Play error:', err?.message);
        });
      } else {
        console.log(`[${reel?.id}] Pausing video - isActive=${isActive}, isScreenFocused=${isScreenFocused}, isPaused=${isPaused}`);
        // CRITICAL: Always pause immediately when any gate is closed to prevent background audio
        Promise.resolve(player.pause()).catch(err => {
          console.debug('Pause error:', err?.message);
        });
      }
    } catch (err) {
      console.debug('Playback control error:', err?.message);
    }
  }, [isActive, isPaused, isScreenFocused, player, reel?.id]);

  // FIX: Consume pauseSignal - emergency stop when screen loses focus
  // Only act when pauseSignal actually changes (not on initial mount with value 0)
  useEffect(() => {
    if (!player || typeof player !== 'object' || pauseSignal === 0) {
      return;
    }
    
    try {
      if (typeof player.pause === 'function') {
        console.log(`[${reel?.id}] PauseSignal received: ${pauseSignal}, pausing player`);
        Promise.resolve(player.pause()).catch(() => {});
      }
    } catch (err) {
      console.debug('PauseSignal error:', err?.message);
    }
  }, [pauseSignal, player, reel?.id]);

  // Manage mute state with comprehensive safety checks
  useEffect(() => {
    if (!player || typeof player !== 'object') {
      return;
    }
    
    try {
      if (typeof player.muted === 'boolean' || 'muted' in player) {
        player.muted = isMuted;
      }
    } catch (err) {
      console.debug('Mute state error:', err?.message);
    }
  }, [isMuted, player]);

  // Intelligent loading state based on network and video conditions
  useEffect(() => {
    if (!networkState) return;

    const isSlowNetwork = networkState.type === 'cellular' ||
                         (networkState.type === 'wifi' && networkState.details?.strength < 2);

    const isDisconnected = !networkState.isConnected;

    // Don't show loading if:
    // 1. Video is actively playing (even if buffering)
    // 2. Video is near the end (will restart loop, so buffering is expected)
    // Only show loading during initial load or on slow connections
    const isNearEnd = videoProgress >= 85; // Don't show spinner when video is near end
    const shouldShowLoading = isDisconnected ||
                             (!isNearEnd && isVideoBuffering && isActive && !isPaused && (isSlowNetwork || !reel.hasBeenViewed));

    setShowLoading(shouldShowLoading);
  }, [networkState, isVideoBuffering, isActive, isPaused, videoProgress, reel.hasBeenViewed]);

  // Sound wave animation
  useEffect(() => {
    if (!isMuted && isActive && !isPaused && !showLoading) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(soundWaveAnimation, {
            toValue: 1,
            duration: 800,
            useNativeDriver: true,
          }),
          Animated.timing(soundWaveAnimation, {
            toValue: 0,
            duration: 800,
            useNativeDriver: true,
          }),
        ])
      ).start();
    } else {
      soundWaveAnimation.stopAnimation();
      soundWaveAnimation.setValue(0);
    }
  }, [isMuted, isActive, isPaused, showLoading, soundWaveAnimation]);

  // Cleanup - safely stop animations and pause player on unmount
  useEffect(() => {
    return () => {
      try {
        // CRITICAL: Always pause when unmounting to prevent background audio
        if (player && typeof player === 'object' && typeof player.pause === 'function') {
          console.log(`[${reel?.id}] Unmounting - pausing player`);
          Promise.resolve(player.pause()).catch(() => {
            // Silently ignore - useVideoPlayer will handle cleanup
          });
        }
      } catch (err) {
        // Ignore errors on unmount - player may have been released
      }
      
      try {
        soundWaveAnimation.stopAnimation();
      } catch (err) {
        // Ignore animation cleanup errors
      }
    };
  }, [player, soundWaveAnimation, reel?.id]);

  const handleVideoPress = (event) => {
    const now = Date.now();
    const timeDiff = now - lastTapRef.current;
    lastTapRef.current = now;

    if (timeDiff < DOUBLE_TAP_DELAY) {
      // Double tap - show heart animation and like (don't pause/play)
      const { locationX, locationY } = event.nativeEvent;
      setHeartPosition({ x: locationX, y: locationY });
      setShowHeart(true);
      setTimeout(() => setShowHeart(false), 1000);
      onToggleLike?.();
      // Reset timer to prevent next tap being treated as second tap
      lastTapRef.current = 0;
    } else {
      // Single tap - pause/play
      setIsPaused(prev => !prev);
    }
  };

  // Icon tap animation
  const animateIconTap = () => {
    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 0.8,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const handleCommentPress = () => {
    animateIconTap();
    navigation.navigate("HomeStack", {
      screen: "Comments",
      params: { postId: reel.id }
    });
  };

  const handleBookmarkPress = () => {
    animateIconTap();
    
    const reelToSave = {
      id: reel.id,
      userId: reel.userId,
      caption: reel.caption,
      mediaUrl: reel.videoUrl,
      media: reel.media,
      likes: reel.likes,
      commentCount: commentCount,
      comments: reel.comments,
      createdAt: reel.createdAt,
      $createdAt: reel.$createdAt,
      archived: reel.archived,
    };

    // Toggle local state first for immediate feedback
    const newBookmarkedState = !bookmarked;
    setBookmarked(newBookmarkedState);

    // Perform async Appwrite operation
    (async () => {
      try {
        if (newBookmarkedState) {
          // Save to Appwrite bookmarks collection
          await saveBookmarkToRemote({
            userId: authUserId,
            postId: reel.id,
            title: reel.caption || "Saved reel",
            description: reel.caption?.slice(0, 500) || "",
          });
          // Also save to Redux for local display
          dispatch(savePost(reelToSave));
          Alert.alert('Saved', 'Reel saved to your collection.');
        } else {
          // Remove from Appwrite bookmarks collection
          await removeBookmarkFromRemote({ userId: authUserId, postId: reel.id });
          // Remove from Redux
          dispatch(unsavePostForUser({ userId: authUserId, postId: reel.id }));
          Alert.alert('Unsaved', 'Reel removed from your saved items.');
        }
      } catch (error) {
        console.error("Bookmark error:", error);
        // Revert local state on error
        setBookmarked(!newBookmarkedState);
        // Still update Redux
        if (newBookmarkedState) {
          dispatch(savePost(reelToSave));
        } else {
          dispatch(unsavePostForUser({ userId: authUserId, postId: reel.id }));
        }
        Alert.alert(
          newBookmarkedState ? "Saved" : "Unsaved",
          newBookmarkedState 
            ? "Reel saved to local collection." 
            : "Reel removed from local collection."
        );
      }
    })();
  };

  const handleMorePress = () => {
    animateIconTap();
    setShowMoreMenu(true);
  };

  const handleDownload = () => {
    setShowMoreMenu(false);
    Alert.alert('Download', 'Download feature coming soon!');
  };

  const handleReport = () => {
    setShowMoreMenu(false);
    setReported(true);
    Alert.alert('Reported', 'Thanks for letting us know. Our team will review this shortly.');
  };

  const handleSharePress = async () => {
    animateIconTap();
    if (!reel?.id) {
      Alert.alert('Share', 'Unable to share this reel.');
      return;
    }

    try {
      // Deep link for users with Auri app installed
      const deepLink = `auri://reel/${reel.id}`;
      // Web URL for users without the app
      const webUrl = `https://auri-platform.vercel.app/p/${reel.id}`;
      
      // Enhanced share message with both links for universal sharing
      const message = `You gotta see this on Auri!\n\n${deepLink}\n\nOr visit on web:\n${webUrl}\n\nDownload Auri and check it out!`;

      await Share.share({
        message,
        title: 'Share Reel',
      });
    } catch (error) {
      console.error('Share failed:', error);
      Alert.alert('Share', 'Unable to share this reel right now.');
    }
  };

  const toggleCaption = () => {
    setCaptionExpanded(!captionExpanded);
  };

  const displayCaption = reel.caption || "Enjoy the latest reel on Auri.";
  const shouldTruncate = displayCaption.length > 30;
  const truncatedCaption = shouldTruncate && !captionExpanded 
    ? displayCaption.substring(0, 20) + "..." 
    : displayCaption;

  return (
    <View style={styles.page}>
      {effectiveVideoUri && !playerError && (
        <>
          <TouchableWithoutFeedback onPress={handleVideoPress}>
            <View style={styles.videoWrapper}>
              <VideoView
                player={player}
                style={styles.video}
                contentFit="contain"
                nativeControls={false}
                onError={(error) => {
                  console.error('VideoView error:', error);
                  setPlayerError(true);
                }}
              />
            </View>
          </TouchableWithoutFeedback>

          {/* Subtle Play Icon - Only when paused */}
          {isPaused && (
            <View style={styles.pausedIndicator}>
              <Ionicons name="play" size={32} color="#fff" />
            </View>
          )}

          {/* Top Status Bar */}
          <View style={styles.topStatusBar}>
            <View style={styles.statusIndicator}>
              <View style={[styles.statusDot, { backgroundColor: isActive ? colors.peach : '#666' }]} />
            </View>
            <View style={styles.networkIndicator}>
              <Ionicons
                name={
                  !networkState?.isConnected ? "cloud-offline" :
                  networkState?.type === 'wifi' ? "wifi" :
                  networkState?.type === 'cellular' ? "signal" : "wifi"
                }
                size={14}
                color={
                  !networkState?.isConnected ? colors.teal :
                  networkState?.type === 'cellular' ? colors.warn : colors.success
                }
              />
            </View>
          </View>

          {/* Progress Bar */}
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: `${videoProgress}%` }]} />
          </View>

          {/* Heart Animation on Double Tap */}
          {showHeart && (
            <Animated.View
              style={[
                styles.heartAnimation,
                {
                  left: heartPosition.x - 40,
                  top: heartPosition.y - 40,
                  transform: [{ scale: soundWaveAnimation }]
                }
              ]}
            >
              <Ionicons name="heart" size={80} color={colors.peach} />
            </Animated.View>
          )}
        </>
      )}

      {/* Fallback when video fails or no URI */}
      {(!effectiveVideoUri || playerError) && (
        <View style={styles.videoFallback}>
          <View style={styles.fallbackContent}>
            <Ionicons 
              name="alert-circle-outline" 
              size={64} 
              color={colors.peach}
              style={{ marginBottom: 16 }}
            />
            <Text style={styles.fallbackText}>Video Unavailable</Text>
            <Text style={styles.fallbackSubtext}>
              Try refreshing or check your connection
            </Text>
            {playerError && (
              <TouchableOpacity 
                style={styles.fallbackRetry}
                onPress={() => setPlayerError(false)}
              >
                <Text style={styles.fallbackRetryText}>Retry</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}

      {/* Loading Spinner */}
      {showLoading && (
        <View style={styles.bufferingOverlay}>
          <ActivityIndicator size="large" color={colors.white} />
        </View>
      )}

      {/* Right Action Bar with Glass Morphism */}
      <View style={styles.rightRail}>
        <LinearGradient
          colors={["rgba(255,255,255,0.1)", "rgba(255,255,255,0.05)"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.glassContainer}
        >
          {/* Like Button */}
          <ActionButton
            icon={liked ? "heart" : "heart-outline"}
            iconColor={liked ? colors.peach : colors.white}
            label={likeCount ? String(likeCount) : ""}
            onPress={() => {
              animateIconTap();
              onToggleLike();
            }}
          />

          {/* Comment Button */}
          <ActionButton
            icon="chatbubble-outline"
            iconColor={colors.white}
            label={commentCount > 0 ? String(commentCount) : ""}
            onPress={handleCommentPress}
          />

          {/* Share Button */}
          <ActionButton
            icon="share-social-outline"
            iconColor={colors.white}
            onPress={handleSharePress}
          />

          {/* Bookmark Button */}
          <ActionButton
            icon={bookmarked ? "bookmark" : "bookmark-outline"}
            iconColor={bookmarked ? colors.peach : colors.white}
            onPress={handleBookmarkPress}
          />

          {/* More Menu Button */}
          <ActionButton
            icon="ellipsis-horizontal"
            iconColor={colors.white}
            onPress={handleMorePress}
          />

          {/* Video Progress Circle */}
          <CircularProgress 
            progress={videoProgress / 100} 
            size={50}
          />
        </LinearGradient>
      </View>

      {/* Bottom Overlay - User Info and Caption */}
      <View style={styles.bottomOverlay}>
        <TouchableOpacity 
          style={styles.userRow} 
          onPress={() => {
            if (reel.userId) {
              if (reel.userId === authUserId) {
                navigation.navigate('ProfileStack', {
                  screen: 'ProfileHome',
                });
              } else {
                navigation.navigate('UserProfile', { userId: reel.userId });
              }
            }
          }}
        >
          {author?.avatarUri ? (
            <Image source={{ uri: author.avatarUri }} style={styles.avatar} />
          ) : (
            <View style={[styles.avatar, { backgroundColor: colors.slate700 }]} />
          )}
          <Text style={styles.username}>{author?.name ?? "Auri Friend"}</Text>
          {reel.userId !== authUserId && (
            <TouchableOpacity style={styles.followBtn}>
              <Text style={styles.followTxt}>Follow</Text>
            </TouchableOpacity>
          )}
        </TouchableOpacity>

        <View style={{ gap: 6, marginBottom: 20 }}>
          <TouchableOpacity onPress={toggleCaption} disabled={!shouldTruncate}>
            <Text numberOfLines={captionExpanded ? 0 : 2} style={styles.caption}>
              {truncatedCaption}
              {shouldTruncate && (
                <Text style={styles.moreText}>
                  {captionExpanded ? " less" : " more"}
                </Text>
              )}
            </Text>
          </TouchableOpacity>

          <View style={styles.audioRow}>
            <TouchableOpacity 
              onPress={() => setIsMuted(!isMuted)} 
              style={styles.muteButton}
            >
              <Ionicons
                name={isMuted ? "volume-mute" : "volume-high"}
                size={24}
                color={colors.white}
              />
            </TouchableOpacity>

            {!isMuted && isActive && !isPaused && (
              <View style={styles.soundWave}>
                {Array.from({ length: 20 }).map((_, i) => (
                  <Animated.View
                    key={i}
                    style={[
                      styles.waveBar,
                      {
                        transform: [{
                          scaleY: soundWaveAnimation.interpolate({
                            inputRange: [0, 1],
                            outputRange: [0.3, 0.3 + Math.sin(i * 0.4) * 0.7]
                          })
                        }],
                        opacity: soundWaveAnimation.interpolate({
                          inputRange: [0, 1],
                          outputRange: [0.5, 1]
                        })
                      }
                    ]}
                  />
                ))}
              </View>
            )}

            <Text style={styles.audioName}>
              {reel.audio || "Original Audio"}
            </Text>
          </View>
        </View>
      </View>

      {/* More Menu Modal */}
      <Modal
        transparent
        visible={showMoreMenu}
        animationType="fade"
        onRequestClose={() => setShowMoreMenu(false)}
      >
        <TouchableWithoutFeedback onPress={() => setShowMoreMenu(false)}>
          <View style={styles.modalOverlay}>
            <TouchableWithoutFeedback>
              <View style={styles.modalContent}>
                <TouchableOpacity
                  style={styles.modalOption}
                  onPress={handleDownload}
                >
                  <Ionicons name="download-outline" size={20} color={colors.white} />
                  <Text style={styles.modalOptionText}>Download</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.modalOption}
                  onPress={handleReport}
                >
                  <Ionicons name="flag-outline" size={20} color={colors.white} />
                  <Text style={styles.modalOptionText}>Report</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.modalOption}
                  onPress={() => {
                    setShowMoreMenu(false);
                    Alert.alert('Info', 'More options coming soon!');
                  }}
                >
                  <Ionicons name="information-circle-outline" size={20} color={colors.white} />
                  <Text style={styles.modalOptionText}>More</Text>
                </TouchableOpacity>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </View>
  );
}

const MemoizedReelCard = memo(ReelCard, (prevProps, nextProps) => {
  return (
    prevProps.reel.id === nextProps.reel.id &&
    prevProps.isActive === nextProps.isActive &&
    prevProps.author?.name === nextProps.author?.name &&
    prevProps.author?.avatarUri === nextProps.author?.avatarUri &&
    prevProps.authUserId === nextProps.authUserId &&
    prevProps.onToggleLike === nextProps.onToggleLike &&
    prevProps.onDoubleTap === nextProps.onDoubleTap
  );
});

// Action Button Component for Right Rail
function ActionButton({ icon, iconColor, label, onPress }) {
  return (
    <TouchableOpacity style={styles.actionButton} onPress={onPress}>
      <Ionicons name={icon} size={28} color={iconColor} />
      {label && <Text style={styles.actionLabel}>{label}</Text>}
    </TouchableOpacity>
  );
}

// Circular Progress Indicator - Simplified version
function CircularProgress({ progress, size }) {
  const animatedProgress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(animatedProgress, {
      toValue: progress * 100,
      duration: 300,
      useNativeDriver: false,
    }).start();
  }, [progress, animatedProgress]);

  const backgroundColor = animatedProgress.interpolate({
    inputRange: [0, 100],
    outputRange: ['rgba(255,140,101,0.3)', colors.peach],
  });

  return (
    <View style={[styles.circularProgress, { width: size, height: size }]}>
      <View style={[styles.circularProgressRing, { borderColor: 'rgba(255,255,255,0.2)' }]} />
      <Animated.View 
        style={[
          styles.circularProgressRing, 
          { 
            borderColor: backgroundColor,
            borderRightColor: 'transparent',
            borderBottomColor: 'transparent',
            transform: [
              {
                rotate: animatedProgress.interpolate({
                  inputRange: [0, 100],
                  outputRange: ['0deg', '360deg'],
                })
              }
            ]
          }
        ]} 
      />
      <Text style={styles.progressText}>
        {Math.round(progress * 100)}%
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000",
  },
  loader: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 10,
  },
  page: {
    width,
    height,
    backgroundColor: "#000",
  },
  video: {
    width,
    height,
    position: "absolute",
    top: 0,
    left: 0,
  },

  // Right Rail with Glass Morphism
  rightRail: {
    position: "absolute",
    right: 12,
    bottom: spacing.lg + spacing.xxl + 40,
    alignItems: "center",
    zIndex: 9,
  },
  glassContainer: {
    paddingHorizontal: 12,
    paddingVertical: 16,
    borderRadius: 32,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.15)",
    backgroundColor: "rgba(255,255,255,0.08)",
    alignItems: "center",
    gap: 20,
    backdropFilter: "blur(10px)",
  },
  actionButton: {
    alignItems: "center",
    justifyContent: "center",
    minWidth: 44,
    minHeight: 44,
  },
  actionLabel: {
    color: colors.white,
    fontSize: 12,
    fontWeight: "600",
    marginTop: 2,
  },
  circularProgress: {
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
    position: "relative",
  },
  circularProgressRing: {
    position: "absolute",
    width: 50,
    height: 50,
    borderRadius: 25,
    borderWidth: 2,
  },
  progressText: {
    position: "absolute",
    color: colors.white,
    fontSize: 10,
    fontWeight: "600",
    zIndex: 10,
  },

  // Bottom Overlay
  bottomOverlay: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  userRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
    backgroundColor: "transparent",
    paddingHorizontal: 0,
    paddingVertical: 0,
    borderRadius: 0,
    alignSelf: "flex-start",
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 10,
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.5)",
  },
  username: {
    color: colors.white,
    fontSize: 14,
    fontWeight: "600",
    textShadowColor: "rgba(0,0,0,0.3)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
    letterSpacing: 0.2,
  },
  followBtn: {
    marginLeft: 8,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 16,
    backgroundColor: "rgba(255,255,255,0.15)",
    borderWidth: 0.5,
    borderColor: "rgba(255,255,255,0.3)",
  },
  followTxt: {
    color: colors.white,
    fontSize: 12,
    fontWeight: "600",
  },
  caption: {
    color: colors.white,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "400",
    letterSpacing: 0.2,
    marginBottom: 10,
    width: "75%",
  },
  moreText: {
    color: colors.peach,
    fontWeight: "600",
  },
  audioRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "transparent",
    paddingHorizontal: 0,
    paddingVertical: 0,
    borderRadius: 0,
  },
  audioName: {
    color: colors.white,
    fontSize: 11,
    maxWidth: width * 0.65,
    marginLeft: 8,
    opacity: 0.9,
  },
  muteButton: {
    marginRight: 6,
  },

  // Loading and Progress
  bufferingOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "transparent",
    zIndex: 5,
  },
  progressBar: {
    position: "absolute",
    top: 50,
    left: 0,
    right: 0,
    height: 2,
    backgroundColor: "rgba(255,255,255,0.2)",
    zIndex: 10,
  },
  progressFill: {
    height: "100%",
    backgroundColor: colors.peach,
    borderRadius: 1,
  },

  // Top Status Bar
  topStatusBar: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 50,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: StatusBar.currentHeight || 20,
    zIndex: 15,
    backgroundColor: "transparent",
  },
  statusIndicator: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "transparent",
    paddingHorizontal: 0,
    paddingVertical: 0,
    borderRadius: 0,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },
  networkIndicator: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.4)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },

  // Animations
  pausedIndicator: {
    position: "absolute",
    top: "50%",
    left: "50%",
    marginLeft: -16,
    marginTop: -16,
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.2)",
    zIndex: 8,
  },
  heartAnimation: {
    position: "absolute",
    zIndex: 10,
  },
  soundWave: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 8,
    height: 20,
  },
  waveBar: {
    width: 3,
    height: 16,
    backgroundColor: colors.peach,
    borderRadius: 1.5,
    marginHorizontal: 1,
  },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: "rgba(0,0,0,0.9)",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingVertical: 16,
    paddingHorizontal: 16,
  },
  modalOption: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 16,
    gap: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: "rgba(255,255,255,0.1)",
  },
  modalOptionText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: "500",
  },

  // Fallback video UI
  videoWrapper: {
    width,
    height,
    position: "absolute",
    top: 0,
    left: 0,
  },
  videoFallback: {
    width,
    height,
    backgroundColor: "#000",
    position: "absolute",
    top: 0,
    left: 0,
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1,
  },
  fallbackContent: {
    alignItems: "center",
    justifyContent: "center",
  },
  fallbackText: {
    color: colors.white,
    fontSize: 18,
    fontWeight: "600",
    marginBottom: 8,
  },
  fallbackSubtext: {
    color: "rgba(255,255,255,0.6)",
    fontSize: 14,
    marginBottom: 16,
    textAlign: "center",
    maxWidth: width * 0.7,
  },
  fallbackRetry: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: colors.peach,
    marginTop: 12,
  },
  fallbackRetryText: {
    color: "#000",
    fontSize: 14,
    fontWeight: "600",
  },
});
