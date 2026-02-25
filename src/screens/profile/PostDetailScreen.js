import React, { useCallback, useMemo } from "react";
import {
  View,
  Text,
  Image,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Dimensions,
  FlatList,
} from "react-native";
import { useSelector, useDispatch } from "react-redux";
import { Feather } from "@expo/vector-icons";
import {
  savePostForUser,
  unsavePostForUser,
} from "../../store/slices/savedPostsSlice";
import { useAppTheme } from "../../theme";
import { spacing, colors, radii } from "../../theme/tokens";
import { selectSavedPosts } from "../../store";
import { timeAgo } from "../../utils/time";
import { normalizeLikeTokenArray } from "../../utils/socialEncoding";
import { Avatar } from "../../components/Avatar";

const { width } = Dimensions.get("window");
const COLUMN_COUNT = 2;
const ITEM_SPACING = spacing.sm;
const ITEM_WIDTH = (width - spacing.lg * 2 - ITEM_SPACING) / COLUMN_COUNT;
const ITEM_HEIGHT = ITEM_WIDTH * 1.2; // Increased height

// Helper to extract URI string from various media formats
const ensureMediaUriString = (value) => {
  const coerce = (candidate) => {
    if (typeof candidate !== "string") {
      return null;
    }
    const trimmed = candidate.trim();
    if (!trimmed || trimmed === "[object Object]") {
      return null;
    }
    return trimmed;
  };

  const direct = coerce(value);
  if (direct) {
    return direct;
  }

  if (value && typeof value.uri === "string") {
    const uriString = coerce(value.uri);
    if (uriString) {
      return uriString;
    }
  }

  if (value && typeof value.url === "string") {
    const urlString = coerce(value.url);
    if (urlString) {
      return urlString;
    }
  }

  if (value && typeof value.href === "string") {
    const hrefString = coerce(value.href);
    if (hrefString) {
      return hrefString;
    }
  }

  return null;
};

export const PostDetailScreen = ({ route, navigation }) => {
  const { postId } = route.params;
  const theme = useAppTheme();
  const dispatch = useDispatch();
  const authUserId = useSelector((state) => state.auth.userId);
  const post = useSelector((state) => state.posts.byId[postId]);
  const user = useSelector((state) => state.users.byId[post?.userId]);
  const savedPostsState = useSelector(selectSavedPosts);
  const displayName = user?.name ?? "Friend";
  const [currentIndex, setCurrentIndex] = React.useState(0);

  const handleScroll = (event) => {
    const index = Math.round(
      event.nativeEvent.contentOffset.x /
        event.nativeEvent.layoutMeasurement.width,
    );
    setCurrentIndex(index);
  };

  const normalizedLikes = useMemo(
    () => normalizeLikeTokenArray(post?.likes),
    [post?.likes],
  );

  const isSaved = useMemo(
    () => savedPostsState.allIds.includes(postId),
    [savedPostsState.allIds, postId],
  );

  // Extract and normalize media items
  const mediaItems = useMemo(() => {
    if (!post) return [];

    // Try post.mediaUrl first (array of URLs)
    if (Array.isArray(post.mediaUrl)) {
      const normalized = post.mediaUrl
        .map((url) => {
          const uri = ensureMediaUriString(url);
          return uri ? { uri } : null;
        })
        .filter((item) => item && typeof item?.uri === "string");
      if (normalized.length > 0) {
        return normalized;
      }
    }

    // Try post.media (array of media objects)
    if (Array.isArray(post.media)) {
      const normalized = post.media
        .map((item) => {
          const uri = ensureMediaUriString(item);
          return uri ? { uri } : null;
        })
        .filter((item) => item && typeof item?.uri === "string");
      if (normalized.length > 0) {
        return normalized;
      }
    }

    // Fallback to single mediaUrl string
    if (typeof post.mediaUrl === "string") {
      const uri = ensureMediaUriString(post.mediaUrl);
      if (uri) {
        return [{ uri }];
      }
    }

    return [];
  }, [post]);

  const handleSave = useCallback(() => {
    if (isSaved) {
      dispatch(unsavePostForUser({ userId: authUserId, postId }));
      Alert.alert("Removed", "Post removed from your collection.");
    } else {
      dispatch(savePostForUser({ userId: authUserId, post }));
      Alert.alert("Saved", "Post saved to your collection.");
    }
  }, [isSaved, dispatch, authUserId, postId, post]);

  const handleComment = useCallback(() => {
    navigation.navigate("HomeStack", {
      screen: "Comments",
      params: { postId },
    });
  }, [navigation, postId]);

  if (!post || !user) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <Text style={{ color: theme.text }}>Post not found</Text>
      </View>
    );
  }

  const renderMediaItem = ({ item }) => (
    <View style={styles.mediaItemWrapper}>
      <Image
        source={{ uri: item.uri }}
        style={styles.mediaItem}
        //style={[styles.mediaItem, { width: ITEM_WIDTH, height: ITEM_HEIGHT }]}
        resizeMode="cover"
      />
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: theme.border }]}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Feather name="arrow-left" size={24} color={theme.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.text }]}>
          {displayName.split(" ")[0]}'s Post
        </Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Masonry Grid */}
        <View style={[styles.gridContainer, { paddingHorizontal: spacing.lg }]}>
          <FlatList
            data={mediaItems}
            renderItem={renderMediaItem}
            keyExtractor={(_, idx) => `${postId}-media-${idx}`}
            //numColumns={COLUMN_COUNT}
            //scrollEnabled={false}
            horizontal
            pagingEnabled
            //columnWrapperStyle={styles.columnWrapper}
            showsHorizontalScrollIndicator={false}
            onScroll={handleScroll}
            scrollEventThrottle={16}
          />

          {mediaItems.length > 1 && (
            <View style={styles.indicatorFraction}>
              <Text style={{ color: "white", fontWeight: "600" }}>
                {currentIndex + 1}/{mediaItems.length}
              </Text>
            </View>
          )}
        </View>

        {/* Caption */}
        {!!(post.text || post.caption) && (
          <Text
            style={[
              styles.caption,
              { color: theme.text, paddingHorizontal: spacing.lg },
            ]}
          >
            {post.caption || post.text}
          </Text>
        )}

        {/* Stats Row - Likes & Comments */}
        <View style={styles.statsSection}>
          <View style={{ flexDirection: "row", gap: spacing.md }}>
            <TouchableOpacity style={styles.statItem}>
              <Feather name="heart" size={20} color={colors.peach} />
              <Text style={[styles.statText, { color: theme.text }]}>
                {normalizedLikes.length}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.statItem} onPress={handleComment}>
              <Feather name="message-circle" size={20} color={colors.peach} />
              <Text style={[styles.statText, { color: theme.text }]}>
                {post.commentCount || 0}
              </Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity style={styles.actionButton} onPress={handleSave}>
            <Feather
              name="bookmark"
              size={20}
              color={isSaved ? colors.peach : theme.text}
              fill={isSaved ? colors.peach : "none"}
            />
          </TouchableOpacity>
        </View>

        <Text style={[styles.timestamp, { color: theme.subText }]}>
          {timeAgo(post.createdAt)}
        </Text>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    marginTop: spacing.lg,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  timestamp: {
    fontSize: 13,
    marginTop: 4,
    fontWeight: "400",
    paddingHorizontal: spacing.lg,
  },
  caption: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: "500",
    marginTop: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  gridContainer: {
    marginBottom: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  indicatorFraction: {
    position: "absolute",
    top: spacing.md,
    right: spacing.xl,
    backgroundColor: "rgba(0,0,0,0.4)",
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radii.card,
  },
  columnWrapper: {
    gap: ITEM_SPACING,
    marginBottom: ITEM_SPACING,
  },
  mediaItemWrapper: {
    borderRadius: radii.chip,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 5,
  },
  mediaItem: {
    width: width - spacing.lg * 2, // large full-width
    height: width * 1.2, // or whatever ratio you want
    borderRadius: radii.card,
  },
  statsSection: {
    flexDirection: "row",
    justifyContent: "space-between", // spread icons nicely
    alignItems: "center",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    marginTop: spacing.sm,
    backgroundColor: colors.surface, // subtle background to make them pop
    borderRadius: radii.md,
  },
  statItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radii.card,
  },
  statText: {
    fontSize: 14,
    fontWeight: "700",
    letterSpacing: 0.3,
  },
  actionBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderTopWidth: 1,
    gap: spacing.lg,
  },
  actionButton: {
    padding: spacing.sm,
    borderRadius: radii.md,
  },
});
