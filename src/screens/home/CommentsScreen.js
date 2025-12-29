import React, {
  useState,
  useRef,
  useCallback,
  useEffect,
  useMemo,
} from "react";
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  Image,
  Animated,
  Alert,
  ActivityIndicator,
  TouchableOpacity,
  ToastAndroid,
} from "react-native";
import * as Clipboard from "expo-clipboard";
import * as Haptics from "expo-haptics";
import { SafeAreaView } from "react-native-safe-area-context";
import { useDispatch, useSelector } from "react-redux";
import { Feather } from "@expo/vector-icons";
import { Input } from "../../components/Input";
import { IDs, Query } from "../../lib/Appwrite";
import { useAppTheme } from "../../theme";
import { spacing, colors, shadows, radii } from "../../theme/tokens";
import { Avatar } from "../../components/Avatar";
import { selectPosts } from "../../store";
import { fetchCommentsByPost, createCommentRemote } from "../../lib/postsApi";
import { addCommentToReel } from "../../lib/reelsApi";
import client, {
  databases,
  APPWRITE_DATABASE_ID,
  COLLECTION_REELS_ID,
  COLLECTION_COMMENTS_ID,
} from "../../lib/Appwrite";
import { addComment, setPostComments } from "../../store/slices/postsSlice";
import { timeAgo } from "../../utils/time";

const emojiAssets = {
  heart: require("../../../assets/emojis/heart.png"),
  dislike: require("../../../assets/emojis/thumbs_down.png"),
  laugh: require("../../../assets/emojis/laughing.png"),
  wow: require("../../../assets/emojis/wow.png"),
};

const ReactionButton = ({ icon, count, onPress, textColor, active }) => {
  const scale = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scale, {
      toValue: 0.9,
      useNativeDriver: true,
      speed: 50,
      bounciness: 6,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scale, {
      toValue: 1,
      useNativeDriver: true,
      speed: 20,
      bounciness: 6,
    }).start();
    onPress?.();
  };

  return (
    <Pressable
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={styles.reactionBtn}
    >
      <Animated.View style={{ transform: [{ scale }] }}>
        <Image 
          source={icon} 
          style={[
            styles.emojiIcon, 
            active && { 
              borderWidth: 1, 
              borderColor: colors.peach,
              borderRadius: 12,
              backgroundColor: 'rgba(255, 145, 145, 0.2)'
            }
          ]} 
        />
      </Animated.View>
      <Text
        style={[
          styles.reactionCount,
          textColor ? { color: textColor } : undefined,
          active && { color: colors.peach, fontWeight: '600' }
        ]}
      >
        {count ?? 0}
      </Text>
    </Pressable>
  );
};

const CommentCard = ({ item, author, theme, navigation, postId }) => {
  const [expanded, setExpanded] = useState(false);
  const safeText =
    typeof item?.text === "string" && item.text.length
      ? item.text
      : typeof item?.content === "string"
      ? item.content
      : "";
  const textTooLong = safeText.length > 100;
  const displayedText =
    expanded || !textTooLong ? safeText : `${safeText.slice(0, 100)}...`;
  const surfaceColor = theme?.card ?? colors.slate800;
  const primaryTextColor = theme?.text ?? colors.white;
  const secondaryTextColor = theme?.subText ?? colors.slate100;
  const [reported, setReported] = useState(false);
  const dispatch = useDispatch();
  const authUserId = useSelector((state) => state.auth.userId);

  // Track user's reactions to this comment
  const [userReactions, setUserReactions] = useState({
    heart: false,
    dislike: false,
    laugh: false,
    wow: false
  });

  // Real-time reaction counts
  const [reactionCounts, setReactionCounts] = useState({
    likes: item.likes ?? 0,
    dislikes: item.dislikes ?? 0,
    laughs: item.laughs ?? 0,
    wows: item.wows ?? 0,
  });
  
  // Handle reaction press
  const handleReaction = async (type) => {
    if (!authUserId) {
      Alert.alert("Please sign in", "Sign in to react to comments");
      return;
    }

    try {
      // Toggle the reaction
      const newReactions = { ...userReactions };
      newReactions[type] = !newReactions[type];
      setUserReactions(newReactions);

      // Optimistically update the UI
      const reactionKey = type === 'heart' ? 'likes' : `${type}s`;
      const currentCount = reactionCounts[reactionKey] || 0;
      const newCount = newReactions[type] ? currentCount + 1 : Math.max(0, currentCount - 1);
      setReactionCounts(prev => ({ ...prev, [reactionKey]: newCount }));

      // Provide haptic feedback
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});

      // Update the reaction in the database
      const updates = { [reactionKey]: newCount };
      await databases.updateDocument(
        APPWRITE_DATABASE_ID,
        COLLECTION_COMMENTS_ID,
        item.id,
        updates
      );

      // You could dispatch an action here to update the comment in Redux if needed
    } catch (error) {
      console.error(`Failed to update ${type} reaction:`, error);
      // Revert the optimistic update
      setUserReactions({ ...userReactions });
      setReactionCounts(prev => ({ ...prev, [reactionKey]: currentCount }));
      Alert.alert("Reaction failed", "Please try again");
    }
  };
  
  // Handle copy text
  const handleCopyText = async () => {
    try {
      await Clipboard.setStringAsync(safeText);
      if (Platform.OS === 'android') {
        ToastAndroid.show('Text copied to clipboard', ToastAndroid.SHORT);
      } else {
        // For iOS, use Alert since there's no built-in Toast
        Alert.alert('Copied', 'Text copied to clipboard');
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } catch (error) {
      console.error('Failed to copy text:', error);
      Alert.alert('Copy failed', 'Unable to copy text');
    }
  };
  
  // Handle report
  const handleReport = () => {
    setReported(true);
    Alert.alert(
      "Report Comment",
      "Thanks for letting us know. Our team will review this comment shortly."
    );
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
  };
  
  // Handle reply
  const handleReply = () => {
    if (!navigation) return;

    navigation.navigate('Replies', {
      commentId: item.id,
      postId: postId,
      comment: item
    });
  };

  // Real-time subscription for reaction updates
  useEffect(() => {
    const unsubscribe = client.subscribe(
      `databases.${APPWRITE_DATABASE_ID}.collections.${COLLECTION_COMMENTS_ID}.documents.${item.id}`,
      (response) => {
        if (response.events.includes('databases.*.collections.*.documents.*.update')) {
          const updatedDoc = response.payload;
          setReactionCounts({
            likes: updatedDoc.likes ?? 0,
            dislikes: updatedDoc.dislikes ?? 0,
            laughs: updatedDoc.laughs ?? 0,
            wows: updatedDoc.wows ?? 0,
          });
        }
      }
    );

    return () => unsubscribe();
  }, [item.id]);
  return (
    <View
      style={[
        styles.commentCard,
        {
          backgroundColor: surfaceColor,
          borderColor: theme?.border ?? "transparent",
          borderWidth: StyleSheet.hairlineWidth,
        },
      ]}
    >
      <View style={styles.commentHeaderRow}>
        <Avatar uri={author?.avatarUri} size={28} />
        <Text style={[styles.author, { color: primaryTextColor }]}>
          {author?.name ?? "Friend"}
        </Text>
        <Text style={[styles.dot, { color: secondaryTextColor }]}>•</Text>
        <Text style={[styles.timestamp, { color: secondaryTextColor }]}>
          {timeAgo(item.createdAt)}
        </Text>
      </View>

      <Text style={[styles.text, { color: primaryTextColor }]}>
        {displayedText}
      </Text>
      {textTooLong && (
        <Pressable onPress={() => setExpanded(!expanded)}>
          <Text style={styles.moreLess}>
            {expanded ? "Show less" : "Show more"}
          </Text>
        </Pressable>
      )}

      <View style={styles.reactionsRow}>
        <ReactionButton
          icon={emojiAssets.heart}
          count={reactionCounts.likes}
          onPress={() => handleReaction('heart')}
          textColor={secondaryTextColor}
          active={userReactions.heart}
        />
        <ReactionButton
          icon={emojiAssets.dislike}
          count={reactionCounts.dislikes}
          onPress={() => handleReaction('dislike')}
          textColor={secondaryTextColor}
          active={userReactions.dislike}
        />
        <ReactionButton
          icon={emojiAssets.laugh}
          count={reactionCounts.laughs}
          onPress={() => handleReaction('laugh')}
          textColor={secondaryTextColor}
          active={userReactions.laugh}
        />
        <ReactionButton
          icon={emojiAssets.wow}
          count={reactionCounts.wows}
          onPress={() => handleReaction('wow')}
          textColor={secondaryTextColor}
          active={userReactions.wow}
        />
      </View>

      <View style={styles.footerRow}>
        <Pressable onPress={handleReply}>
          <Text style={styles.footerAction}>
            Reply {item.replies?.length > 0 || item.replyCount > 0 ? `(${item.replies?.length || item.replyCount})` : ''}
          </Text>
        </Pressable>
        <Text style={[styles.dot, { color: secondaryTextColor }]}>•</Text>
        <Pressable onPress={handleCopyText}>
          <Text style={styles.footerAction}>Copy text</Text>
        </Pressable>
        <Text style={[styles.dot, { color: secondaryTextColor }]}>•</Text>
        <Pressable onPress={handleReport}>
          <Text style={[
            styles.footerAction, 
            reported && { color: colors.error }
          ]}>
            {reported ? 'Reported' : 'Report'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
};
export const CommentsScreen = ({ route, navigation }) => {
  const { postId } = route.params;
  const theme = useAppTheme();
  const dispatch = useDispatch();
  const { byId } = useSelector(selectPosts);
  const usersById = useSelector((state) => state.users.byId);
  const authUserId = useSelector((state) => state.auth.userId);
  const currentUser = usersById[authUserId];
  const post = byId[postId];

  // Define handleBackPress here to maintain hook order
  const handleBackPress = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    }
  }, [navigation]);

  const [commentText, setCommentText] = useState("");
  const [comments, setComments] = useState([]);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [isReel, setIsReel] = useState(false);
  const [reelData, setReelData] = useState(null);
  const isDarkTheme = theme.statusBar === "light";
  const composerSurface = useMemo(
    () => ({
      backgroundColor: isDarkTheme ? "rgba(15,18,32,0.95)" : theme.card,
      borderTopColor: isDarkTheme ? "rgba(255,255,255,0.12)" : theme.border,
    }),
    [isDarkTheme, theme.border, theme.card]
  );
  const listContentStyle = useMemo(
    () => ({
      padding: spacing.lg,
      paddingBottom: 80,
      backgroundColor: theme.background,
    }),
    [theme.background]
  );
  const emptyTextStyle = useMemo(
    () => ({ color: theme.subText }),
    [theme.subText]
  );

  const loadComments = useCallback(async () => {
    if (!postId) {
      return;
    }

    setCommentsLoading(true);
    try {
      const { comments: fetchedComments } = await fetchCommentsByPost({
        postId,
        queries: [Query.orderAsc("createdAt")],
      });
      
      // Count replies for each comment
      const commentIds = fetchedComments
        .filter(comment => !comment.parentId)
        .map(comment => comment.id);
      
      // Get reply counts for each comment
      const replyCounts = {};
      const replies = fetchedComments.filter(comment => comment.parentId);
      
      replies.forEach(reply => {
        if (reply.parentId) {
          replyCounts[reply.parentId] = (replyCounts[reply.parentId] || 0) + 1;
        }
      });
      
      // Add reply counts to top-level comments
      const topLevel = fetchedComments
        .filter((comment) => !comment.parentId)
        .map(comment => ({
          ...comment,
          replyCount: replyCounts[comment.id] || 0
        }));
      
      setComments(topLevel);
      dispatch(
        setPostComments({
          postId,
          comments: topLevel,
          total: topLevel.length,
        })
      );
    } catch (error) {
      console.warn("CommentsScreen:loadComments", error);
    } finally {
      setCommentsLoading(false);
    }
  }, [dispatch, postId]);

  // Check if we need to fetch a reel
  useEffect(() => {
    if (!post && !isReel && !reelData) {
      // Try to fetch the reel
      const fetchReel = async () => {
        try {
          const response = await databases.getDocument(
            APPWRITE_DATABASE_ID,
            COLLECTION_REELS_ID,
            postId
          );

          if (response) {
            setIsReel(true);
            setReelData(response);
          }
        } catch (error) {
          console.warn("Unable to fetch reel", error);
        }
      };

      fetchReel();
    }
  }, [post, isReel, reelData, postId]);

  useEffect(() => {
    loadComments();
  }, [loadComments]);

  const handleSend = useCallback(async () => {
    const trimmed = commentText.trim();
    const contentItem = post || reelData;

    if (!trimmed || !contentItem || submitting) {
      return;
    }

    if (!authUserId) {
      Alert.alert(
        "Please sign in",
        "Create an account to join the conversation."
      );
      return;
    }

    const optimisticId = IDs.unique();
    const previousComments = [...comments];
    const optimisticComment = {
      id: optimisticId,
      userId: authUserId,
      text: trimmed,
      createdAt: new Date().toISOString(),
      likes: 0,
    };

    setComments((prev) => [...prev, optimisticComment]);
    dispatch(addComment({ postId, comment: optimisticComment }));
    setCommentText("");
    setSubmitting(true);

    try {
      let createdComment;

      if (isReel) {
        // Use reel comment API
        createdComment = await addCommentToReel({
          reelId: postId,
          userId: authUserId,
          text: trimmed,
          ownerId: reelData.userId || reelData.$userId,
        });

        // Update reel comment count in the database
        try {
          // Get current comment count
          const currentCommentCount = reelData.commentCount || 0;

          // Update the reel document with the new comment count
          await databases.updateDocument(
            APPWRITE_DATABASE_ID,
            COLLECTION_REELS_ID,
            postId,
            {
              commentCount: currentCommentCount + 1,
            }
          );

          // Update local reel data
          setReelData((prev) => ({
            ...prev,
            commentCount: (prev.commentCount || 0) + 1,
          }));
        } catch (error) {
          console.warn("Failed to update reel comment count", error);
        }
      } else {
        // Use post comment API
        createdComment = await createCommentRemote({
          postId,
          userId: authUserId,
          text: trimmed,
          ownerId: post.userId,
        });
      }

      dispatch(
        setPostComments({
          postId,
          comments: [...previousComments, createdComment],
          total: previousComments.length + 1,
        })
      );

      await loadComments();
    } catch (error) {
      console.error("Unable to send comment", error);
      Alert.alert("Comment failed", "Please try again.");
      setComments(previousComments);
      dispatch(
        setPostComments({
          postId,
          comments: previousComments,
          total: previousComments.length,
        })
      );
    } finally {
      setSubmitting(false);
    }
  }, [
    authUserId,
    commentText,
    comments,
    dispatch,
    loadComments,
    post,
    reelData,
    isReel,
    postId,
    submitting,
  ]);

  // Show comments UI if we have either a post or reel data
  const contentItem = post || reelData;

  if (!contentItem) {
    // If we don't have either post or reel data, show loading or not found message
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: theme.background,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {!isReel ? (
          <ActivityIndicator color={colors.peach} size="large" />
        ) : (
          <Text style={{ color: theme.subText }}>Content not found.</Text>
        )}
      </View>
    );
  }

  return (
    <SafeAreaView edges={["top", "left", "right"]} style={{ flex: 1 }}>
      <KeyboardAvoidingView
        style={[styles.container, { backgroundColor: theme.background }]}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={88}
      >
        <View style={styles.headerRow}>
          <Pressable
            onPress={handleBackPress}
            hitSlop={8}
            style={[
              styles.backButton,
              { borderColor: theme.border, backgroundColor: theme.card },
            ]}
          >
            <Feather name="arrow-left" size={18} color={theme.text} />
          </Pressable>
          <Text style={[styles.headerTitle, { color: theme.text }]}>
            Comments
          </Text>
          <View style={styles.headerSpacer} />
        </View>
        <FlatList
          data={comments}
          keyExtractor={(item) => item.id ?? item.commentId}
          renderItem={({ item }) => {
            const author =
              usersById[item.userId] ??
              (item.userId === authUserId ? currentUser : undefined);
            return (
              <CommentCard 
                item={item} 
                author={author} 
                theme={theme} 
                navigation={navigation}
                postId={postId}
              />
            );
          }}
          contentContainerStyle={listContentStyle}
          ListEmptyComponent={
            commentsLoading ? (
              <View style={styles.emptyState}>
                <ActivityIndicator color={colors.peach} />
                <Text style={[styles.emptyText, emptyTextStyle]}>
                  Loading comments
                </Text>
              </View>
            ) : (
              <View style={styles.emptyState}>
                <Text style={[styles.emptyText, emptyTextStyle]}>
                  Be the first to comment.
                </Text>
              </View>
            )
          }
        />

        <View style={[styles.composer, composerSurface]}>
          <View style={styles.inputWrapper}>
            <Input
              value={commentText}
              onChangeText={setCommentText}
              placeholder="Add a comment..."
              editable={!submitting}
            />
          </View>
          <Pressable
            style={[styles.sendButton, submitting && { opacity: 0.6 }]}
            onPress={handleSend}
            disabled={submitting}
          >
            <Feather name="send" size={20} color={colors.white} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
  },
  headerSpacer: {
    width: 36,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "700",
  },
  commentCard: {
    backgroundColor: colors.slate800,
    borderRadius: radii.card,
    padding: spacing.md,
    marginBottom: spacing.md,
    ...shadows.android,
  },
  commentHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: spacing.sm,
    gap: spacing.sm,
  },
  author: {
    fontWeight: "600",
    color: colors.white,
  },
  timestamp: {
    fontSize: 12,
    color: colors.slate100,
    opacity: 0.7,
  },
  dot: {
    color: colors.slate100,
    marginHorizontal: 2,
  },
  text: {
    color: colors.slate100,
    fontSize: 14,
    marginBottom: spacing.sm,
  },
  moreLess: {
    color: colors.link,
    fontSize: 13,
    marginBottom: spacing.sm,
  },
  reactionsRow: {
    flexDirection: "row",
    gap: spacing.lg,
    marginBottom: spacing.sm,
  },
  emojiIcon: {
    width: 25,
    height: 25,
    marginRight: 4,
  },
  reactionBtn: {
    flexDirection: "row",
    alignItems: "center",
    marginRight: spacing.lg,
    paddingVertical: 2,
  },
  reactionCount: {
    color: colors.white,
    fontSize: 13,
    fontWeight: "500",
  },
  footerRow: {
    flexDirection: "row",
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  footerAction: { color: colors.link, fontSize: 12 },
  composer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    alignItems: "center",
    padding: spacing.md,
    backgroundColor: "rgba(15,18,32,0.95)",
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "rgba(255,255,255,0.08)",
  },
  inputWrapper: {
    flex: 1,
    marginRight: spacing.md,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.peach,
    justifyContent: "center",
    alignItems: "center",
    ...shadows.android,
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: spacing.lg,
    gap: spacing.sm,
  },
  emptyText: {
    color: colors.slate100,
    fontSize: 14,
  },
});
