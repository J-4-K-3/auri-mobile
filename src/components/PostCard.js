import React, { useMemo, useState, useCallback, useEffect } from "react";
import {
  Image,
  Text,
  View,
  Pressable,
  StyleSheet,
  Dimensions,
  FlatList,
  Modal,
  Alert,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Share,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { Video } from "expo-av";
import * as Clipboard from "expo-clipboard";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  databases,
  APPWRITE_DATABASE_ID,
  COLLECTION_COMMENTS_ID,
  Query,
} from "../lib/Appwrite";
import { useDispatch, useSelector } from "react-redux";
import { Avatar } from "./Avatar";
import {
  toggleLike,
  setPostLikes,
  updatePost,
  archivePost as archivePostReducer,
  removePost as removePostReducer,
} from "../store/slices/postsSlice";
import { savePostForUser, unsavePostForUser } from "../store/slices/savedPostsSlice";
import {
  setPostArchived,
  deletePostRemote,
  updatePostRemote,
  saveBookmarkToRemote,
  removeBookmarkFromRemote,
  checkIsBookmarked,
} from "../lib/postsApi";
import { upsertUser } from "../store/slices/usersSlice";
import { followUser } from "../lib/usersApi";
import { likePost } from "../lib/postsApi";
import { selectAuth, selectSavedPosts } from "../store";
import {
  encodeLikeToken,
  normalizeLikeTokenArray,
} from "../utils/socialEncoding";
import { useAppTheme } from "../theme";
import { spacing, colors, radii, shadows, darkTheme } from "../theme/tokens";
import { timeAgo } from "../utils/time";

const { width } = Dimensions.get("window");
const CARD_H = Math.round(width * 1.7);
const ensureArray = (value) => {
  if (!Array.isArray(value)) return [];
  return Array.from(
    new Set(value.filter((item) => typeof item === "string" && item.length))
  );
};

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

  if (value && typeof value.toString === "function") {
    try {
      const candidate = value.toString();
      const coerced = coerce(candidate);
      if (coerced) {
        return coerced;
      }
    } catch (stringifyError) {
      // ignore conversion issues
    }
  }

  return null;
};

export const PostCard = ({
  post,
  author,
  onCommentPress,
  onShare,
  onDonate,
}) => {
  const theme = useAppTheme();
  const dispatch = useDispatch();
  const { userId: authUserId } = useSelector(selectAuth);
  const savedPostsState = useSelector(selectSavedPosts);
  const currentUserId = useSelector((state) => state.auth.userId);
  const navigation = useNavigation();
  const currentUser = useSelector((state) => state.users.byId[authUserId]);
  const users = useSelector((state) => state.users.byId);
  const [menuVisible, setMenuVisible] = useState(false);
  const [followPending, setFollowPending] = useState(false);
  const [editVisible, setEditVisible] = useState(false);
  const [editDraft, setEditDraft] = useState(post.text ?? post.caption ?? "");

  const isOwner = post?.userId === authUserId;
  const isFollowing = Boolean(currentUser?.following?.includes(post?.userId));
  const isSaved = savedPostsState?.users?.[currentUserId]?.allIds?.includes(post?.id) || false;

  const safeLikes = normalizeLikeTokenArray(post.likes);
  const safeComments = Array.isArray(post.comments) ? post.comments : [];
  const safeTags = Array.isArray(post.tags) ? post.tags : [];
  const initialCommentCount =
    typeof post.commentCount === "number"
      ? post.commentCount
      : safeComments.length;
  const [commentCount, setCommentCount] = useState(initialCommentCount);

  useEffect(() => {
    setCommentCount(initialCommentCount);
  }, [initialCommentCount]);

  useEffect(() => {
    let isMounted = true;

    const loadCommentCount = async () => {
      if (!post?.id) {
        return;
      }

      try {
        const response = await databases.listDocuments(
          APPWRITE_DATABASE_ID,
          COLLECTION_COMMENTS_ID,
          [Query.equal("postId", String(post.id || ""))]
        );
        if (!isMounted) {
          return;
        }
        const total =
          typeof response?.total === "number"
            ? response.total
            : Array.isArray(response?.documents)
            ? response.documents.length
            : 0;
        setCommentCount(total);
      } catch (error) {
        console.warn("PostCard:commentCount", error);
      }
    };

    loadCommentCount();

    return () => {
      isMounted = false;
    };
  }, [post?.id]);
  const likeTokenForUser = encodeLikeToken(authUserId);
  const liked = likeTokenForUser ? safeLikes.includes(likeTokenForUser) : false;
  const media = useMemo(() => {
    if (Array.isArray(post?.mediaUrl)) {
      const normalized = post.mediaUrl
        .map((url, index) => {
          const uri = ensureMediaUriString(url);
          if (!uri) {
            return null;
          }
          const type = Array.isArray(post?.mediaType) ? post.mediaType[index] : (post?.mediaType || 'image');
          return {
            type,
            uri,
          };
        })
        .filter((item) => item && typeof item?.uri === "string");
      if (normalized.length) {
        return normalized;
      }
    }
    return [];
  }, [post?.mediaUrl, post?.mediaType]);
  const displayAuthor = author ?? { name: "Auri Friend" };

  const [activeIndex, setActiveIndex] = useState(0);
  const [timestamp, setTimestamp] = useState(() => timeAgo(post.$createdAt || post.createdAt));

  useEffect(() => {
    if (editVisible) {
      AsyncStorage.getItem(`editDraft_${post.id}`).then((draft) => {
        setEditDraft(draft || post.text || post.caption || "");
      });
    }
  }, [editVisible, post.id, post.text, post.caption]);

  useEffect(() => {
    const interval = setInterval(() => {
      setTimestamp(timeAgo(post.$createdAt || post.createdAt));
    }, 10000); // Update every 10 seconds for accurate relative time
    return () => clearInterval(interval);
  }, [post.$createdAt, post.createdAt]);

  const handleAuthorPress = () => {
    if (!post?.userId) {
      return;
    }

    if (isOwner) {
      navigation.navigate("ProfileStack", {
        screen: "ProfileHome",
      });
      return;
    }

    navigation.navigate("UserProfile", { userId: post.userId });
  };

  const handleOpenMenu = () => setMenuVisible(true);
  const handleCloseMenu = () => setMenuVisible(false);

  const handleArchiveToggle = useCallback(async () => {
    if (!isOwner || !post?.id) {
      handleCloseMenu();
      return;
    }

    handleCloseMenu();
    const nextArchived = !(post.archived ?? false);

    try {
      const updated = await setPostArchived({
        postId: post.id,
        archived: nextArchived,
      });

      dispatch(
        archivePostReducer({
          postId: post.id,
          archived: updated?.archived ?? nextArchived,
        })
      );
      if (updated?.id) {
        dispatch(updatePost(updated));
      }
    } catch (error) {
      console.error("Archive toggle failed", error);
      Alert.alert(
        nextArchived ? "Archive post" : "Unarchive post",
        error?.message ?? "Unable to update the archive status."
      );
    }
  }, [archivePostReducer, dispatch, handleCloseMenu, isOwner, post]);

  const handleToggleDonations = useCallback(async () => {
    if (!isOwner || !post?.id) {
      handleCloseMenu();
      return;
    }
    handleCloseMenu();

    try {
      const updated = await updatePostRemote({
        postId: post.id,
        updates: { donationsEnabled: !post.donationsEnabled },
      });
      dispatch(updatePost(updated));
    } catch (error) {
      console.error("Toggle donations failed", error);
      Alert.alert(
        "Donations",
        error?.message ?? "Unable to update donation status."
      );
    }
  }, [dispatch, isOwner, post, handleCloseMenu]);

  const handleCopyLink = useCallback(async () => {
    const link = `auri://post/${post.id}`;
    try {
      await Clipboard.setStringAsync(link);
      Alert.alert("Link copied", "Share this post with your friends.");
    } catch (error) {
      console.error("Copy link failed", error);
      Alert.alert("Copy link", "Unable to copy link right now.");
    } finally {
      handleCloseMenu();
    }
  }, [handleCloseMenu, post.id]);

  // ADD: share deep link via native share sheet with engaging message
  const handleSharePost = useCallback(async () => {
    if (!post?.id) {
      Alert.alert("Share", "Unable to share this post.");
      handleCloseMenu();
      return;
    }

    try {
      // Deep link for users with Auri app installed
      const deepLink = `auri://post/${post.id}`;
      // Web URL for users without the app
      const webUrl = `https://auri-platform.vercel.app/p/${post.id}`;
      
      // Enhanced share message with both links for universal sharing
      const message = `Check out this amazing post on Auri!\n\n${deepLink}\n\nOr visit on web:\n${webUrl}\n\nJoin the community and share your moments!`;

      await Share.share({
        message,
        title: "Share Post",
      });
    } catch (error) {
      console.error("Share failed:", error);
      Alert.alert("Share", "Unable to share this post right now.");
    } finally {
      handleCloseMenu();
    }
  }, [post?.id, handleCloseMenu]);

  const handleSavePost = useCallback(async () => {
    if (!currentUserId || !post?.id) {
      handleCloseMenu();
      return;
    }

    handleCloseMenu();

    // Prepare post data
    const postToSave = {
      id: post?.id,
      userId: post?.userId,
      text: post?.text,
      caption: post?.caption,
      mediaUrl: post?.mediaUrl,
      ...(post?.media ? { media: post.media } : {}),
      likes: post?.likes || [],
      commentCount: post?.commentCount,
      comments: post?.comments,
      createdAt: post?.createdAt,
      $createdAt: post?.$createdAt,
      archived: post?.archived,
    };

    // Check if already saved (bookmarked)
    const alreadySaved = savedPostsState?.users?.[currentUserId]?.allIds?.includes(post?.id);

    try {
      if (alreadySaved) {
        // Remove from Appwrite bookmarks collection
        await removeBookmarkFromRemote({ userId: currentUserId, postId: post.id });
        // Remove from Redux
        dispatch(unsavePostForUser({ userId: currentUserId, postId: post.id }));
        Alert.alert("Unsaved", "Post removed from your saved items.");
      } else {
        // Save to Appwrite bookmarks collection
        await saveBookmarkToRemote({
          userId: currentUserId,
          postId: post.id,
          title: post?.caption || post?.text || "Saved post",
          description: post?.text?.slice(0, 500) || "",
        });
        // Also save to Redux for local display
        dispatch(savePostForUser({ userId: currentUserId, post: postToSave }));
        Alert.alert("Saved", "Post saved to your collection.");
      }
    } catch (error) {
      console.error("Bookmark error:", error);
      // Still update Redux even if Appwrite fails
      if (alreadySaved) {
        dispatch(unsavePostForUser({ userId: currentUserId, postId: post.id }));
      } else {
        dispatch(savePostForUser({ userId: currentUserId, post: postToSave }));
      }
      Alert.alert(
        alreadySaved ? "Unsaved" : "Saved",
        alreadySaved ? "Post removed from local saved items." : "Post saved to local collection."
      );
    }
  }, [handleCloseMenu, dispatch, post, currentUserId, savedPostsState]);
  const handleFollowToggle = async () => {
    if (followPending || isOwner || !authUserId || !post?.userId) {
      handleCloseMenu();
      return;
    }

    try {
      setFollowPending(true);
      const result = await followUser(authUserId, post.userId);
      const nextFollowing = Array.isArray(result?.following)
        ? result.following
        : ensureArray(currentUser?.following);
      const nextFollowers = Array.isArray(result?.followers)
        ? result.followers
        : ensureArray(users[post.userId]?.followers);

      if (currentUser) {
        dispatch(
          upsertUser({
            ...currentUser,
            id: currentUser.id ?? authUserId,
            following: nextFollowing,
          })
        );
      }

      const targetUser = users[post.userId];
      if (targetUser) {
        dispatch(
          upsertUser({
            ...targetUser,
            id: targetUser.id ?? post.userId,
            followers: nextFollowers,
          })
        );
      }

      await Haptics.notificationAsync(
        Haptics.NotificationFeedbackType.Success
      ).catch(() => undefined);
    } catch (error) {
      console.error("Follow toggle error", error);
      Alert.alert(
        "Unable to update follow",
        error?.message || "Please try again."
      );
    } finally {
      setFollowPending(false);
      handleCloseMenu();
    }
  };
  const handleDeletePost = useCallback(async () => {
    if (!isOwner || !post?.id) {
      handleCloseMenu();
      return;
    }

    handleCloseMenu();

    try {
      await deletePostRemote({ postId: post.id });
      dispatch(removePostReducer({ postId: post.id }));
      // Also remove from saved posts if it was saved
      if (isSaved) {
        dispatch(unsavePostForUser({ userId: currentUserId, postId: post.id }));
      }
      Alert.alert("Post deleted", "The post has been removed.");
    } catch (error) {
      console.error("Delete post failed", error);
      // If remote delete fails, still remove from UI as requested
      dispatch(removePostReducer({ postId: post.id }));
      // Also remove from saved posts if it was saved
      if (isSaved) {
        dispatch(unsavePostForUser({ userId: currentUserId, postId: post.id }));
      }
      Alert.alert("Post deleted", "The post has been removed from your view.");
    }
  }, [dispatch, handleCloseMenu, isOwner, post, isSaved]);

  const handleReportPost = () => {
    handleCloseMenu();
    Alert.alert(
      "Report Post",
      "Thanks for letting us know. Our team will review this shortly."
    );
  };

  const handleEditPost = () => {
    handleCloseMenu();
    setEditVisible(true);
  };

  const menuOptions = useMemo(() => {
    if (isOwner) {
      return [
        { key: "edit", label: "Edit post", action: handleEditPost },
        {
          key: "archive",
          label: post?.archived ? "Unarchive post" : "Archive post",
          action: handleArchiveToggle,
        },
        {
          key: "donations",
          label: post?.donationsEnabled
            ? "Disable donations"
            : "Enable donations",
          action: handleToggleDonations,
        },
        {
          key: "copy",
          label: "Copy link",
          action: handleCopyLink,
        },
        {
          key: "delete",
          label: "Delete post",
          action: handleDeletePost,
          destructive: true,
        },
      ];
    }

    const options = [
      {
        key: "follow",
        label: isFollowing ? "Unfollow" : "Follow",
        action: handleFollowToggle,
        disabled: followPending,
      },
      {
        key: "save",
        label: isSaved ? "Saved" : "Save post",
        action: handleSavePost,
      },
      {
        key: "copy",
        label: "Copy link",
        action: handleCopyLink,
      },
    ];

    if (post?.donationsEnabled && typeof onDonate === "function") {
      options.splice(1, 0, {
        key: "donate",
        label: "Send thanks",
        action: () => {
          handleCloseMenu();
          onDonate(post);
        },
      });
    }

    options.push({
      key: "report",
      label: "Report post",
      action: handleReportPost,
      destructive: true,
    });

    return options;
  }, [
    handleArchiveToggle,
    handleCopyLink,
    handleDeletePost,
    handleEditPost,
    handleFollowToggle,
    handleReportPost,
    handleSavePost,
    handleToggleDonations,
    isFollowing,
    isOwner,
    followPending,
    onDonate,
    post,
  ]);
  const handleLike = useCallback(async () => {
    if (!authUserId) {
      return;
    }

    const existingLikes = [...safeLikes];
    dispatch(toggleLike({ postId: post.id, userId: authUserId }));

    try {
      const { likes } = await likePost({
        postId: post.id,
        userId: authUserId,
        currentLikes: existingLikes,
        ownerId: post.userId,
      });
      dispatch(setPostLikes({ postId: post.id, likes }));
    } catch (error) {
      console.error("Unable to update like", error);
      Alert.alert("Like failed", "Please try again.");
      dispatch(toggleLike({ postId: post.id, userId: authUserId }));
    }
  }, [authUserId, dispatch, post]);

  const onViewableItemsChanged = React.useRef(({ viewableItems }) => {
    if (viewableItems.length > 0) {
      setActiveIndex(viewableItems[0].index);
    }
  });
  const viewabilityConfig = { itemVisiblePercentThreshold: 80 };

  return (
    <View style={styles.card}>
      <FlatList
        data={media}
        keyExtractor={(item, idx) =>
          `${post.id}-${post.createdAt || "no-date"}-media-${idx}`
        }
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        snapToInterval={width} // <-- snap by screen width
        decelerationRate="fast" // <-- smooth snappy feel
        getItemLayout={(_, i) => ({
          length: width,
          offset: width * i,
          index: i,
        })} // <-- helps FlatList measure items
        renderItem={({ item }) => {
          if (item?.type?.includes("video")) {
            return (
              <Video
                source={{ uri: item.uri }}
                style={{
                  width,
                  height: CARD_H,
                  backgroundColor: colors.slate800,
                }}
                useNativeControls
                resizeMode="cover"
                shouldPlay={false}
                isLooping
              />
            );
          }

          return (
            <Image
              source={{ uri: item.uri }}
              style={{ width, height: CARD_H }}
              resizeMode="cover"
            />
          );
        }}
        onViewableItemsChanged={onViewableItemsChanged.current}
        viewabilityConfig={viewabilityConfig}
      />

      {/* Top gradient + overlay */}
      <LinearGradient
        colors={["rgba(0,0,0,0.65)", "rgba(0,0,0,0)"]}
        style={styles.topFade}
      />
      <View style={styles.topRow}>
        <Pressable style={styles.userPill} onPress={handleAuthorPress}>
          <Avatar uri={displayAuthor.avatarUri} size={34} />
          <View style={{ marginLeft: 8 }}>
            <Text numberOfLines={1} style={styles.userName}>
              {displayAuthor.name}
            </Text>
            <Text numberOfLines={1} style={styles.timestamp}>
              {timestamp}
            </Text>
          </View>
        </Pressable>
        <Pressable style={styles.kebab} onPress={handleOpenMenu} hitSlop={12}>
          <Feather name="more-horizontal" size={20} color="#fff" />
        </Pressable>
      </View>

      <LinearGradient
        colors={["rgba(0,0,0,0)", "rgba(0,0,0,0.75)"]}
        style={styles.bottomFade}
      />
      <View style={styles.bottomBlock}>
        {/* Actions row */}
        <View style={styles.actionsRow}>
          <Pressable onPress={handleLike} style={styles.action}>
            <Feather
              name="heart"
              size={18}
              color={liked ? colors.blush : "#fff"}
            />
            <Text style={[styles.actionText, liked && { color: colors.blush }]}>
              {safeLikes.length}
            </Text>
          </Pressable>
          <Pressable onPress={onCommentPress} style={styles.action}>
            <Feather name="message-circle" size={18} color="#fff" />
            <Text style={styles.actionText}>{commentCount}</Text>
          </Pressable>
          <Pressable onPress={handleSavePost} style={styles.action}>
            <Feather name={isSaved ? "bookmark" : "bookmark"} size={18} color={isSaved ? colors.gold : "#fff"} fill={isSaved ? colors.gold : "none"} />
          </Pressable>
          {/* ADD: use native share handler for deep link */}
          <Pressable onPress={handleSharePost} style={styles.action}>
            <Feather name="share-2" size={18} color="#fff" />
          </Pressable>
          {post.donationsEnabled && (
            <Pressable onPress={() => onDonate?.(post)}>
              <Text style={styles.donateText}>Donate</Text>
            </Pressable>
          )}
        </View>

        {/* Caption & tags */}
        {!!(post.text || post.caption) && (
          <Text numberOfLines={2} style={styles.caption}>
            {post.caption || post.text}
          </Text>
        )}
        {!!safeTags.length && (
          <Text numberOfLines={1} style={styles.tags}>
            {safeTags.map((t) => `#${t}`).join(" ")}
          </Text>
        )}

        {/* Carousel indicators */}
        {media.length > 1 && (
          <View style={styles.indicators}>
            {media.map((_, idx) => (
              <View
                key={idx}
                style={[
                  styles.dot,
                  idx === activeIndex && { backgroundColor: colors.white },
                ]}
              />
            ))}
          </View>
        )}
      </View>
      <Modal
        visible={menuVisible}
        animationType="fade"
        transparent
        onRequestClose={handleCloseMenu}
      >
        <View style={styles.menuOverlay}>
          <Pressable style={styles.menuBackdrop} onPress={handleCloseMenu} />
          <View style={styles.menuContainer}>
            {menuOptions.map((option) => (
              <Pressable
                key={option.key}
                style={[
                  styles.menuItem,
                  option.destructive && styles.menuItemDanger,
                  option.disabled && styles.menuItemDisabled,
                ]}
                onPress={() => {
                  if (option.disabled) {
                    return;
                  }
                  option.action?.();
                }}
                disabled={option.disabled}
              >
                <Text
                  style={[
                    styles.menuItemText,
                    option.destructive && styles.menuItemTextDanger,
                    option.disabled && styles.menuItemTextDisabled,
                  ]}
                >
                  {option.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      </Modal>

      {/* Edit Modal */}
      <Modal
        visible={editVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setEditVisible(false)}
      >
        <Pressable
          style={{
            flex: 1,
            backgroundColor: "rgba(0,0,0,0.5)",
            justifyContent: "center",
            alignItems: "center",
            padding: 20,
          }}
          onPress={() => setEditVisible(false)}
        >
          <Pressable
            style={{
              height: "70%",
              width: "95%",
              backgroundColor: darkTheme.background,
              borderRadius: radii.card,
              ...shadows.ios,
            }}
            onPress={() => {}}
          >
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                padding: 10,
                borderBottomWidth: 1,
                borderBottomColor: colors.slate200,
              }}
            >
              <Pressable
                onPress={async () => {
                  dispatch(updatePost({ ...post, text: editDraft }));
                  await AsyncStorage.removeItem(`editDraft_${post.id}`);
                  setEditVisible(false);
                }}
                style={{ padding: 5 }}
              >
                <Text
                  style={{
                    fontSize: 16,
                    color: darkTheme.text,
                    fontWeight: "600",
                  }}
                >
                  Done
                </Text>
              </Pressable>
              <Text
                style={{
                  fontSize: 18,
                  fontWeight: "bold",
                  flex: 1,
                  textAlign: "center",
                  color: darkTheme.text,
                }}
              >
                Edit Post
              </Text>
              <Pressable
                onPress={() => setEditVisible(false)}
                style={{ padding: 5 }}
              >
                <Feather name="x" size={20} color={darkTheme.text} />
              </Pressable>
            </View>
            <KeyboardAvoidingView
              behavior={Platform.OS === "ios" ? "padding" : "height"}
              style={{ flex: 1 }}
            >
              <TextInput
                multiline
                value={editDraft}
                onChangeText={setEditDraft}
                style={{
                  flex: 1,
                  padding: 20,
                  textAlignVertical: "top",
                  fontSize: 16,
                  color: colors.slate900,
                  backgroundColor: colors.slate100,
                  borderBottomLeftRadius: radii.card,
                  borderBottomRightRadius: radii.card,
                  ...shadows.ios,
                }}
                autoFocus
                placeholder="Edit your post..."
                placeholderTextColor={colors.slate700}
              />
            </KeyboardAvoidingView>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    width: "100%",
    height: CARD_H,
    marginBottom: spacing.sm, //xxl
    borderRadius: radii.card,
    overflow: "hidden",
    ...shadows.ios,
  },
  menuOverlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0,0,0,0.45)",
    paddingHorizontal: spacing.sm,
  },
  menuBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "transparent",
  },
  menuContainer: {
    backgroundColor: colors.white,
    borderRadius: radii.card,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.xl,
    gap: spacing.xs,
    ...shadows.ios,
  },
  menuItem: {
    paddingVertical: spacing.md,
  },
  menuItemDanger: {
    backgroundColor: "rgba(255,90,95,0.08)",
  },
  menuItemDisabled: {
    opacity: 0.5,
  },
  menuItemText: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.slate900,
  },
  menuItemTextDanger: {
    color: colors.error,
  },
  menuItemTextDisabled: {
    color: "rgba(15,18,32,0.5)",
  },
  /* Fades */
  topFade: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 120,
  },
  bottomFade: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 180,
  },
  /* Top */
  topRow: {
    position: "absolute",
    top: 16,
    left: 16,
    right: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  userPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.35)",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 18,
  },
  userName: { color: "#fff", fontSize: 14, fontWeight: "600" },
  timestamp: { color: "rgba(255,255,255,0.75)", fontSize: 11 },
  kebab: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(0,0,0,0.35)",
    alignItems: "center",
    justifyContent: "center",
  },
  /* Bottom */
  bottomBlock: {
    position: "absolute",
    left: 16,
    right: 16,
    bottom: 16,
  },
  actionsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 18,
    marginBottom: 6,
  },
  action: { flexDirection: "row", alignItems: "center" },
  actionText: { color: "#fff", fontSize: 12, marginLeft: 6 },
  donateText: { color: colors.gold, fontWeight: "600", marginLeft: 12 },
  /* Reactions */
  reactionBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 8,
  },
  reactionItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  reactionEmoji: { fontSize: 16 },
  reactionCount: { color: "#fff", fontSize: 12 },
  caption: { color: "#fff", fontSize: 14, fontWeight: "500" },
  tags: { color: "rgba(255,255,255,0.85)", fontSize: 12, marginTop: 2 },
  /* Indicators */
  indicators: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 10,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginHorizontal: 3,
    backgroundColor: "rgba(255,255,255,0.4)",
  },
});
