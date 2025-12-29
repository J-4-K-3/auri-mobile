import React, { useRef, useState, useCallback, useEffect } from "react";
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
} from "react-native";
import { Video } from "expo-av";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useSelector, useDispatch } from "react-redux";
import { useFocusEffect } from "@react-navigation/native";
import { savePost } from "../../store/slices/savedPostsSlice";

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

const { height, width } = Dimensions.get("window");
const DOUBLE_TAP_DELAY = 320;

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

  return Array.from(map.values()).sort(() => Math.random() - 0.5);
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
  // ADD: handle deep link reelId and scroll to it
  const targetReelId = route?.params?.reelId;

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
      const documents = await listReels();
      const authorMap = await hydrateAuthors(documents);
      const withAuthors = documents.map((reel) => ({
        ...reel,
        author:
          reel.author ??
          authorMap[reel.userId] ??
          usersById[reel.userId] ??
          null,
      }));
      setReels((prev) => mergeReels(prev, withAuthors));
    } catch (error) {
      console.error("Unable to load reels", error);
      Alert.alert("Reels", "We couldn't load reels right now.");
    } finally {
      setLoading(false);
    }
  }, [hydrateAuthors, usersById]);

  useEffect(() => {
    loadReels();
  }, [loadReels]);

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
    if (viewableItems.length > 0) {
      setActiveIndex(viewableItems[0].index);
    }
  });

  // ADD: Pause video when screen loses focus to stop sound
  useFocusEffect(
    useCallback(() => {
      return () => {
        // When screen loses focus, pause all videos to stop sound
        // This will be handled by updating the activeIndex to -1 or similar
        setActiveIndex(-1);
      };
    }, [])
  );

  const renderItem = useCallback(
    ({ item, index }) => {
      const author = item.author ??
        usersById[item.userId] ?? {
          name: "Auri Friend",
          avatarUri: null,
        };

      return (
        <ReelCard
          key={item.id}
          reel={item}
          author={author}
          isActive={index === activeIndex}
          onBack={() => navigation.goBack()}
          onSearch={() => navigation.navigate("Explore")}
          onToggleLike={() => handleToggleLike(item)}
          onDoubleTap={() => handleVideoTap(item)}
          authUserId={authUserId}
          navigation={navigation} // FIXED ISSUE 3: Pass navigation prop to ReelCard
          dispatch={dispatch}
        />
      );
    },
    [
      activeIndex,
      authUserId,
      dispatch,
      handleToggleLike,
      handleVideoTap,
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
      {/* ADD: ref for deep link scroll handling */}
      <FlatList
        ref={flatListRef}
        data={reels}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        pagingEnabled
        showsVerticalScrollIndicator={false}
        onViewableItemsChanged={onViewableItemsChanged.current}
        viewabilityConfig={{ itemVisiblePercentThreshold: 50 }} // FIXED ISSUE 1: Changed threshold to ensure only one video is fully visible
        snapToInterval={height} // FIXED ISSUE 1: Added snapToInterval to ensure proper snapping
        decelerationRate="fast" // FIXED ISSUE 1: Added deceleration rate for smoother scrolling
        getItemLayout={(_, i) => ({
          length: height,
          offset: height * i,
          index: i,
        })}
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
  navigation, // FIXED ISSUE 3: Accept navigation prop
  dispatch,
}) {
  const videoRef = useRef(null);
  const [videoSize, setVideoSize] = useState(null);
  const [reported, setReported] = useState(false); // Track if reel has been reported
  const [bookmarked, setBookmarked] = useState(false); // Track if reel has been bookmarked
  const [isMuted, setIsMuted] = useState(false); // Track if video is muted
  const videoUri =
    reel.media?.find((m) => m.type === "video")?.uri ?? reel.videoUrl ?? null;
  const likeToken = encodeLikeToken(authUserId);
  const normalizedLikes = normalizeLikeTokenArray(reel.likes);
  const liked =
    likeToken && normalizedLikes.length
      ? normalizedLikes.includes(likeToken)
      : false;
  const likeCount = normalizedLikes.length;
  const commentCount =
    typeof reel.commentCount === "number"
      ? reel.commentCount
      : Array.isArray(reel.comments)
      ? reel.comments.length
      : 0;

  const handleVideoPress = () => {
    onDoubleTap?.();
  };

  // Handle mute button press
  const handleMutePress = () => {
    setIsMuted(!isMuted);
  };

  // Handle comment press - navigate to Comments screen in HomeStack with reelId as postId
  const handleCommentPress = () => {
    // Navigate to HomeStack tab first, then to Comments screen
    navigation.navigate("HomeStack", {
      screen: "Comments",
      params: { postId: reel.id }
    });
  };

  // Handle bookmark press - save reel to collection
  const handleBookmarkPress = () => {
    setBookmarked(!bookmarked);
    // Save reel as a post to saved collection
    const reelToSave = {
      id: reel.id,
      userId: reel.userId,
      caption: reel.caption,
      mediaUrl: reel.videoUrl,
      media: reel.media,
      likes: reel.likes,
      commentCount: reel.commentCount,
      comments: reel.comments,
      createdAt: reel.createdAt,
      $createdAt: reel.$createdAt,
      archived: reel.archived,
    };
    console.log('[ReelsScreen] handleBookmarkPress: saving reel', reelToSave);
    dispatch(savePost(reelToSave));
    Alert.alert('Saved', 'Reel saved to your collection.');
  };

  // Handle report press - set reported to true and show alert
  const handleReportPress = () => {
    setReported(true);
    Alert.alert(
      'Reel Reported',
      'Thanks for letting us know. Our team will review this shortly.'
    );
  };

  // ADD: share deep link via native share sheet with engaging message
  const handleSharePress = async () => {
    if (!reel?.id) {
      Alert.alert('Share', 'Unable to share this reel.');
      return;
    }

    try {
      const deepLink = `auri://reel/${reel.id}`;
      // ADD: enhanced share message with emoji and call-to-action
      const message = `🎬 You gotta see this on Auri!\n\n${deepLink}\n\n✨ Download Auri and check it out!`;

      await Share.share({
        message,
        title: 'Share Reel',
      });
    } catch (error) {
      console.error('Share failed:', error);
      Alert.alert('Share', 'Unable to share this reel right now.');
    }
  };

  return (
    <View style={styles.page}>
      {videoUri && (
        <TouchableWithoutFeedback onPress={handleVideoPress}>
          <Video
            ref={videoRef}
            source={{ uri: videoUri }}
            style={styles.video}
            resizeMode={
              videoSize && videoSize.width > videoSize.height
                ? "contain"
                : "cover"
            }
            onLoad={({ naturalSize }) => {
              if (naturalSize && naturalSize.width && naturalSize.height) {
                setVideoSize(naturalSize);
              }
            }}
            shouldPlay={isActive}
            isLooping
            useNativeControls={false}
            isMuted={isMuted}
            volume={isMuted ? 0 : 1.0}
          />
        </TouchableWithoutFeedback>
      )}

      <View style={styles.rightRail}>
        <RailButton
          icon="heart"
          label={likeCount ? String(likeCount) : "Like"}
          highlighted={liked}
          onPress={onToggleLike}
        />
        <RailButton
          icon="message-circle"
          label={commentCount ? String(commentCount) : "Comment"}
          onPress={handleCommentPress}
        />
        <RailButton 
          icon="share-2" 
          label="Share"
          onPress={handleSharePress}
        />
        <RailButton 
          icon="download" 
          label="Download"
          // No onPress handler to disable the button
        />
        <RailButton 
          icon="bookmark" 
          label="Save"
          highlighted={bookmarked}
          onPress={handleBookmarkPress}
        />
        <RailButton 
          icon="alert-circle" 
          label="Report"
          highlighted={reported}
          highlightColor={colors.error}
          onPress={handleReportPress}
        />
      </View>

      <LinearGradient
        colors={["transparent", "rgba(0,0,0,0.6)"]}
        style={styles.bottomOverlay}
      >
        <TouchableOpacity 
          style={styles.userRow} 
          onPress={() => {
            // FIXED ISSUE 3: Added navigation to user profile when clicking on username/avatar
            if (reel.userId) {
              if (reel.userId === authUserId) {
                // Navigate to own profile - following pattern from PostCard.js
                navigation.navigate('ProfileStack', {
                  screen: 'ProfileHome',
                });
              } else {
                // Navigate to other user's profile - following pattern from ProfileScreen.js
                navigation.navigate('UserProfile', { userId: reel.userId });
              }
            }
          }}
        >
          {author?.avatarUri ? (
            <Image source={{ uri: author.avatarUri }} style={styles.avatar} />
          ) : (
            <View
              style={[styles.avatar, { backgroundColor: colors.slate700 }]}
            />
          )}
          <Text style={styles.username}>{author?.name ?? "Auri Friend"}</Text>
          {/* FIXED ISSUE 2: Hide follow button on own reels */}
          {reel.userId !== authUserId && (
            <TouchableOpacity style={styles.followBtn}>
              <Text style={styles.followTxt}>Follow</Text>
            </TouchableOpacity>
          )}
        </TouchableOpacity>
        <View style={{ gap: 6, marginBottom: 20 }}>
          <Text numberOfLines={2} style={styles.caption}>
            {reel.caption || "Enjoy the latest reel on Auri."}
          </Text>
          <View style={styles.audioRow}>
            <TouchableOpacity onPress={handleMutePress} style={styles.muteButton}>
              <Feather
                name={isMuted ? "volume-x" : "volume-2"}
                size={24}
                color="white"
              />
            </TouchableOpacity>
            <Text style={styles.audioName}>
              {reel.audio || "Original Audio"}
            </Text>
          </View>
        </View>
      </LinearGradient>
    </View>
  );
}

function RailButton({ icon, label, onPress, highlighted, highlightColor }) {
  const iconColor = highlighted 
    ? highlightColor || colors.peach 
    : colors.white;
    
  return (
    <TouchableOpacity 
      style={styles.railBtn} 
      onPress={onPress}
      disabled={!onPress} // Disable button if no onPress handler
    >
      <Feather
        name={icon}
        size={26}
        color={iconColor}
      />
      {label && <Text style={styles.railLabel}>{label}</Text>}
    </TouchableOpacity>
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
  rightRail: {
    position: "absolute",
    right: 12,
    top: height * 0.38, // Moved up from 0.35 to 0.25 as requested
    alignItems: "center",
    gap: 22,
  },
  railBtn: {
    alignItems: "center",
  },
  railLabel: {
    color: "#fff",
    fontSize: 12,
    marginTop: 4,
  },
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
    marginBottom: 8,
    backgroundColor: "rgba(0,0,0,0.35)",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 18,
    alignSelf: "flex-start",
  },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    marginRight: 8,
  },
  username: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
  },
  followBtn: {
    marginLeft: 10,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: colors.gold,
  },
  followTxt: {
    color: "#111",
    fontSize: 12,
    fontWeight: "600",
  },
  caption: {
    color: "#fff",
    fontSize: 14,
    marginBottom: 6,
  },
  audioRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  audioName: {
    color: "#fff",
    fontSize: 12,
    maxWidth: width * 0.7,
    marginLeft: 10,
  },
  topRow: {
    position: "absolute",
    top: 16,
    left: 16,
    right: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  roundButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(0,0,0,0.35)",
    alignItems: "center",
    justifyContent: "center",
  },
  muteButton: {
    marginRight: 6,
  },
});
