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
  ActivityIndicator,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useDispatch, useSelector } from "react-redux";
import { Feather } from "@expo/vector-icons";
import { Input } from "../../components/Input";
import { IDs, Query } from "../../lib/Appwrite";
import { useAppTheme } from "../../theme";
import { spacing, colors, shadows, radii } from "../../theme/tokens";
import {
  databases,
  APPWRITE_DATABASE_ID,
  COLLECTION_COMMENTS_ID,
} from "../../lib/Appwrite";
import { createCommentRemote } from "../../lib/postsApi";
import { timeAgo } from "../../utils/time";
import { Avatar } from "../../components/Avatar";

// Import the CommentCard component from CommentsScreen
// We'll use the same component for displaying replies
const CommentCard = ({ item, author, theme, onReply, isReply = false }) => {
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
    </View>
  );
};

export const RepliesScreen = ({ route, navigation }) => {
  const { commentId, postId, comment } = route.params;
  const theme = useAppTheme();
  const dispatch = useDispatch();
  const usersById = useSelector((state) => state.users.byId);
  const authUserId = useSelector((state) => state.auth.userId);
  const currentUser = usersById[authUserId];

  const [replyText, setReplyText] = useState("");
  const [replies, setReplies] = useState([]);
  const [repliesLoading, setRepliesLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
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

  const handleBackPress = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    }
  }, [navigation]);

  const loadReplies = useCallback(async () => {
    if (!commentId) {
      return;
    }

    setRepliesLoading(true);
    try {
      // Fetch replies for this comment (where parentId equals this comment's ID)
      const response = await databases.listDocuments(
        APPWRITE_DATABASE_ID,
        COLLECTION_COMMENTS_ID,
        [Query.equal("parentId", commentId), Query.orderAsc("createdAt")]
      );

      const fetchedReplies = response.documents.map((doc) => ({
        id: doc.$id || doc.id,
        commentId: doc.commentId,
        postId: doc.postId ? String(doc.postId) : "",
        userId: doc.userId,
        content: doc.content ?? doc.text ?? "",
        text: doc.text ?? doc.content ?? "",
        createdAt: doc.createdAt ?? doc.$createdAt ?? new Date().toISOString(),
        likes: typeof doc.likes === "number" ? doc.likes : 0,
        parentId: doc.parentId ?? null,
      }));

      setReplies(fetchedReplies);
    } catch (error) {
      console.warn("RepliesScreen:loadReplies", error);
    } finally {
      setRepliesLoading(false);
    }
  }, [commentId]);

  useEffect(() => {
    loadReplies();
  }, [loadReplies]);

  const handleSendReply = useCallback(async () => {
    const trimmed = replyText.trim();

    if (!trimmed || !commentId || !postId || submitting) {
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
    const previousReplies = [...replies];
    const optimisticReply = {
      id: optimisticId,
      userId: authUserId,
      text: trimmed,
      createdAt: new Date().toISOString(),
      parentId: commentId,
      postId: postId,
    };

    // Optimistically update UI
    setReplies((prev) => [...prev, optimisticReply]);
    setReplyText("");
    setSubmitting(true);

    try {
      // Create the reply in the database
      const createdReply = await createCommentRemote({
        postId,
        userId: authUserId,
        text: trimmed,
        ownerId: comment?.userId,
        parentId: commentId, // This is the key difference - we're setting the parentId
      });

      // Update the replies list with the created reply
      await loadReplies();
    } catch (error) {
      console.error("Unable to send reply", error);
      Alert.alert("Reply failed", "Please try again.");
      setReplies(previousReplies);
    } finally {
      setSubmitting(false);
    }
  }, [
    replyText,
    commentId,
    postId,
    submitting,
    replies,
    authUserId,
    comment?.userId,
    loadReplies,
  ]);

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
            Replies
          </Text>
          <View style={styles.headerSpacer} />
        </View>

        <FlatList
          data={[comment, ...replies]} // Show the parent comment first, then replies
          keyExtractor={(item, index) => 
            index === 0 ? `parent-${item.id}` : item.id ?? item.commentId
          }
          renderItem={({ item, index }) => {
            const author =
              usersById[item.userId] ??
              (item.userId === authUserId ? currentUser : undefined);
            
            // First item is the parent comment
            const isParentComment = index === 0;
            
            return (
              <View style={isParentComment ? [styles.parentComment, { backgroundColor: colors.peach, borderRadius: radii.card, padding: spacing.sm }] : null}>
                {isParentComment && (
                  <Text style={[styles.parentLabel, { color: theme.subText }]}>
                    Original Comment
                  </Text>
                )}
                <CommentCard 
                  item={item} 
                  author={author} 
                  theme={theme} 
                  isReply={!isParentComment}
                />
              </View>
            );
          }}
          contentContainerStyle={listContentStyle}
          ListEmptyComponent={
            repliesLoading ? (
              <View style={styles.emptyState}>
                <ActivityIndicator color={colors.peach} />
                <Text style={[styles.emptyText, emptyTextStyle]}>
                  Loading replies
                </Text>
              </View>
            ) : (
              <View style={styles.emptyState}>
                <Text style={[styles.emptyText, emptyTextStyle]}>
                  No replies yet. Be the first to reply.
                </Text>
              </View>
            )
          }
        />

        <View style={[styles.composer, composerSurface]}>
          <View style={styles.inputWrapper}>
            <Input
              value={replyText}
              onChangeText={setReplyText}
              placeholder="Add a reply..."
              editable={!submitting}
            />
          </View>
          <Pressable
            style={[styles.sendButton, submitting && { opacity: 0.6 }]}
            onPress={handleSendReply}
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
  parentComment: {
    marginBottom: spacing.md,
  },
  parentLabel: {
    fontSize: 12,
    marginBottom: spacing.xs,
    fontWeight: "500",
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