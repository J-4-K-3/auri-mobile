import React, { useState, useCallback, useMemo, useEffect } from "react";
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  Pressable,
  ScrollView,
  RefreshControl,
  Platform,
  Alert,
  Modal,
  TextInput,
  TouchableOpacity,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useSelector, useDispatch } from "react-redux";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { setStatusBarStyle } from "expo-status-bar";
import * as Linking from "expo-linking";
import { useAppTheme } from "../../theme";
import { selectPosts, selectStories } from "../../store";
import {
  hydratePosts,
  updatePost,
  removePost,
} from "../../store/slices/postsSlice";
import { upsertUser } from "../../store/slices/usersSlice";
import { StoryRing } from "../../components/StoryRing";
import { PostCard } from "../../components/PostCard";
import client, {
  databases,
  APPWRITE_DATABASE_ID,
  COLLECTION_POSTS_ID,
  COLLECTION_USERS_ID,
  Query,
} from "../../lib/Appwrite";
import { listUsersByIds } from "../../lib/usersApi";
import { spacing, colors } from "../../theme/tokens";
import {
  createNotification,
  sendPushNotification,
} from "../../lib/notificationsApi";
import { isStoryExpired } from "../../store/slices/storiesSlice";

const DEFAULT_AVATAR =
  "https://images.pexels.com/photos/774909/pexels-photo-774909.jpeg";

const ensureMediaUrlString = (value) => {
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

  if (value && typeof value.href === "string") {
    const href = coerce(value.href);
    if (href) {
      return href;
    }
  }

  if (value && typeof value.url === "string") {
    const urlString = coerce(value.url);
    if (urlString) {
      return urlString;
    }
  }

  if (value && typeof value.uri === "string") {
    const uriString = coerce(value.uri);
    if (uriString) {
      return uriString;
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
      // ignore and fall through
    }
  }

  return null;
};

const normalizeMediaUrlArray = (value) => {
  if (!Array.isArray(value)) {
    if (typeof value === "string" && value.length > 0) {
      return [value];
    }
    const coerced = ensureMediaUrlString(value);
    if (coerced) {
      return [coerced];
    }
    return [];
  }

  const sanitized = value
    .map((entry) => ensureMediaUrlString(entry))
    .filter((entry) => typeof entry === "string" && entry.length > 0);

  return sanitized.length ? sanitized : [];
};

export const HomeScreen = () => {
  const theme = useAppTheme();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const postsState = useSelector(selectPosts);
  const storiesState = useSelector(selectStories);
  const dispatch = useDispatch();
  const users = useSelector((state) => state.users.byId);
  const currentUserId = useSelector((state) => state.auth.userId);
  const currentUser = useSelector((state) => state.users.byId[currentUserId]);
  const unreadNotifications = useSelector(
    (state) => state.notifications.unreadCount
  );
  const [refreshing, setRefreshing] = useState(false);
  const [isPasscodeModalVisible, setIsPasscodeModalVisible] = useState(false);
  const [passcodeInput, setPasscodeInput] = useState("");
  const [showAccessDenied, setShowAccessDenied] = useState(false);
  const tapCountRef = React.useRef(0);
  const tapTimerRef = React.useRef(null);

  const handleAuriPress = useCallback(() => {
    tapCountRef.current += 1;
    if (tapTimerRef.current) {
      clearTimeout(tapTimerRef.current);
    }
    tapTimerRef.current = setTimeout(() => {
      tapCountRef.current = 0;
    }, 2000);
  }, []);

  const handleAuriLongPress = useCallback(() => {
    if (tapCountRef.current >= 2) {
      setIsPasscodeModalVisible(true);
      tapCountRef.current = 0;
    }
  }, []);

  const handlePasscodeSubmit = useCallback(() => {
    if (passcodeInput.trim().length > 0) {
      setShowAccessDenied(true);
    }
  }, [passcodeInput]);

  const currentUserIdRef = React.useRef(currentUserId);
  const feedUserIds = useMemo(() => {
    const followingIds = Array.isArray(currentUser?.following)
      ? currentUser.following.filter(
          (id) => typeof id === "string" && id.trim().length > 0
        )
      : [];
    const uniqueIds = new Set(followingIds);
    if (typeof currentUserId === "string" && currentUserId.trim().length > 0) {
      uniqueIds.add(currentUserId);
    }
    return Array.from(uniqueIds);
  }, [currentUser?.following, currentUserId]);

  const ensureAuthors = useCallback(
    async (documents = []) => {
      const candidateIds = Array.from(
        new Set(
          (documents || [])
            .map((doc) => doc?.userId)
            .filter((value) => typeof value === "string" && value.length > 0)
        )
      );

      const missing = candidateIds.filter((id) => !users[id]);
      if (!missing.length) {
        return;
      }

      try {
        const fetchedUsers = await listUsersByIds(missing);
        fetchedUsers.forEach((doc) => {
          const safeAvatar =
            typeof doc.avatarUri === "string" &&
            doc.avatarUri.startsWith("http")
              ? doc.avatarUri
              : null;

          dispatch(
            upsertUser({
              id: doc.$id,
              name: doc.name ?? doc.displayName ?? doc.email ?? "Auri Friend",
              email: doc.email,
              avatarUri: safeAvatar,
              bio: doc.bio,
              location: doc.location ?? doc.city,
              status: doc.status,
              interests: Array.isArray(doc.interests) ? doc.interests : [],
              followers: Array.isArray(doc.followers) ? doc.followers : [],
              following: Array.isArray(doc.following) ? doc.following : [],
              age: doc.age,
            })
          );
        });
      } catch (error) {
        console.warn("Unable to fetch author profiles", error);
      }
    },
    [dispatch, users]
  );

  const ensureCurrentUserProfile = useCallback(async () => {
    if (!currentUserId || users[currentUserId]) {
      return;
    }

    try {
      const doc = await databases.getDocument(
        APPWRITE_DATABASE_ID,
        COLLECTION_USERS_ID,
        currentUserId
      );

      const safeAvatarUri =
        typeof doc.avatarUri === "string" && doc.avatarUri.startsWith("http")
          ? doc.avatarUri
          : null;

      dispatch(
        upsertUser({
          id: doc.$id,
          name: doc.name ?? doc.displayName ?? doc.email ?? "Auri Friend",
          email: doc.email,
          avatarUri: safeAvatarUri,
          bio: doc.bio,
          location: doc.location ?? doc.city,
          status: doc.status,
          interests: Array.isArray(doc.interests) ? doc.interests : [],
          followers: Array.isArray(doc.followers) ? doc.followers : [],
          following: Array.isArray(doc.following) ? doc.following : [],
          age: doc.age,
          links: doc.links,
        })
      );
    } catch (profileError) {
      console.warn("Unable to hydrate current user profile", profileError);
    }
  }, [currentUserId, dispatch, users]);

  const fetchPosts = useCallback(
    async (opts = { ensure: true }) => {
      const { ensure = true } = opts || {};

      if (!feedUserIds.length) {
        return [];
      }

      const response = await databases.listDocuments(
        APPWRITE_DATABASE_ID,
        COLLECTION_POSTS_ID,
        [Query.equal("userId", feedUserIds), Query.orderDesc("$createdAt")]
      );

      const mapped = (response.documents || []).map((doc) => ({
        id: doc.$id,
        ...doc,
      }));
      const dedupedDocuments = [];
      const seenDocumentIds = new Set();
      mapped.forEach((doc) => {
        const sanitizedMedia = normalizeMediaUrlArray(doc.mediaUrl);
        if (sanitizedMedia.length) {
          doc.mediaUrl = sanitizedMedia;
        }
        const candidateId = doc.id ?? doc.$id ?? null;
        if (!candidateId) {
          dedupedDocuments.push(doc);
          return;
        }
        if (seenDocumentIds.has(candidateId)) {
          return;
        }
        seenDocumentIds.add(candidateId);
        dedupedDocuments.push(doc);
      });

      dispatch(hydratePosts(dedupedDocuments));

      if (ensure) {
        await ensureAuthors(response.documents);
      }

      return mapped;
    },
    [dispatch, ensureAuthors, feedUserIds]
  );

  const handleRefresh = useCallback(async () => {
    try {
      setRefreshing(true);
      await fetchPosts();
    } catch (error) {
      console.warn("Refresh failed", error);
    } finally {
      setRefreshing(false);
    }
  }, [fetchPosts]);

  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle(theme.statusBar);
    }, [theme.statusBar])
  );

  useEffect(() => {
    currentUserIdRef.current = currentUserId;
  }, [currentUserId]);

  useEffect(() => {
    if (!feedUserIds.length) {
      return;
    }
    const allowed = new Set(feedUserIds);
    const stalePostIds = (postsState.allIds || []).filter((postId) => {
      const post = postsState.byId[postId];
      if (!post) return false;
      const authorId = typeof post.userId === "string" ? post.userId : "";
      return !allowed.has(authorId);
    });
    if (stalePostIds.length) {
      stalePostIds.forEach((postId) => dispatch(removePost(postId)));
    }
  }, [dispatch, feedUserIds, postsState.allIds, postsState.byId]);

  useEffect(() => {
    ensureCurrentUserProfile();
  }, [ensureCurrentUserProfile]);

  useEffect(() => {
    let unsubscribe;

    (async () => {
      try {
        await fetchPosts();
      } catch (error) {
        console.warn("Initial feed load failed", error);
      }

      unsubscribe = client.subscribe(
        `databases.${APPWRITE_DATABASE_ID}.collections.${COLLECTION_POSTS_ID}.documents`,
        async (event) => {
          const { events, payload } = event || {};

          if (
            events?.includes("databases.*.collections.*.documents.*.create")
          ) {
            if (payload.userId === currentUserIdRef.current) {
              // Skip adding own posts, as they are added optimistically
              return;
            }
            const existingPost = postsState.byId[payload.$id];
            if (existingPost) {
              dispatch(updatePost({ id: payload.$id, ...payload }));
            } else {
              dispatch(hydratePosts([{ id: payload.$id, ...payload }]));
            }
            await ensureAuthors([payload]);
          }

          if (
            events?.includes("databases.*.collections.*.documents.*.update")
          ) {
            dispatch(hydratePosts([{ id: payload.$id, ...payload }]));
          }
        }
      );
    })();

    return () => {
      if (typeof unsubscribe === "function") {
        unsubscribe();
      }
    };
  }, [dispatch, ensureAuthors, fetchPosts]);

  // Subscribe to user updates to handle unfollow scenarios
  useEffect(() => {
    const userSubscription = client.subscribe(
      `databases.${APPWRITE_DATABASE_ID}.collections.${COLLECTION_USERS_ID}.documents`,
      async (event) => {
        const { events, payload } = event || {};

        if (
          events?.includes("databases.*.collections.*.documents.*.update")
        ) {
          // Update the user in Redux store
          dispatch(upsertUser(payload));

          // If this is an update to the current user, check if any followed users unfollowed back
          if (payload.$id === currentUserIdRef.current) {
            // The feedUserIds will be recalculated due to dependency on currentUser.followers
            // This will trigger the stale post removal effect
          }
        }
      }
    );

    return () => {
      userSubscription();
    };
  }, [dispatch, currentUserId]);

  const posts = useMemo(() => {
    const uniqueIds = new Set(postsState.allIds);
    return Array.from(uniqueIds)
      .map((id) => postsState.byId[id])
      .filter((post) => Boolean(post) && feedUserIds.includes(post.userId));
  }, [postsState.allIds, postsState.byId, feedUserIds]);

  const storyEntries = useMemo(() => {
    const byUser = storiesState?.byUser ?? {};
    const entries = Object.values(byUser).filter((story) => !isStoryExpired(story));

    if (
      currentUserId &&
      !entries.some((story) => story.userId === currentUserId)
    ) {
      const fallbackAvatar = currentUser?.avatarUri ?? DEFAULT_AVATAR;
      entries.unshift({
        id: `placeholder-${currentUserId}`,
        userId: currentUserId,
        items: [],
        avatarUri: fallbackAvatar,
        name: currentUser?.name ?? "You",
      });
    }

    return entries;
  }, [
    storiesState?.byUser,
    currentUserId,
    currentUser?.avatarUri,
    currentUser?.name,
  ]);

  const handleCreatePress = useCallback(() => {
    navigation.navigate("CreateModal");
  }, [navigation]);

  const handleNotificationsPress = useCallback(() => {
    navigation.navigate("Notifications");
  }, [navigation]);

  const handleSearchPress = useCallback(() => {
    navigation.navigate("Explore");
  }, [navigation]);

  const handleShopPress = useCallback(() => {
    navigation.navigate("Shop");
  }, [navigation]);

  const handleDonateToCreator = useCallback(
    async (targetUserId, donationLink, postId) => {
      if (!donationLink) {
        Alert.alert("Donate", "This creator hasn't added a donation link yet.");
        return;
      }

      try {
        await Linking.openURL(donationLink);
      } catch (error) {
        console.warn("Unable to open donation link", error);
        Alert.alert("Donate", "We couldn't open this donation link.");
        return;
      }

      if (!currentUserId || targetUserId === currentUserId) {
        return;
      }

      try {
        console.log("[notifications] donate(feed): creating notification", {
          actorId: currentUserId,
          targetUserId,
          postId,
        });
        await createNotification({
          toUserId: targetUserId,
          actorId: currentUserId,
          type: "donate",
          postId,
        });
      } catch (error) {
        console.error("Unable to emit donate notification", error);
      }

      const actorName =
        currentUser?.name ?? users[currentUserId]?.name ?? "Someone";
      console.log("[notifications] donate(feed): sending push", {
        actorName,
        targetUserId,
        postId,
      });
      sendPushNotification(
        targetUserId,
        "New Donation",
        `${actorName} sent you a donation.`,
        { type: "donate", actorId: currentUserId, postId }
      ).catch((pushError) =>
        console.error("Unable to send donation push", pushError)
      );
    },
    [currentUser?.name, currentUserId, users]
  );

  const handleStoryPress = useCallback(
    (userId) => {
      if (!userId) return;
      navigation.navigate("StoriesViewer", { userId });
    },
    [navigation]
  );

  const renderStoryItem = useCallback(
    (story) => {
      const storyUser =
        users[story.userId] ??
        (story.userId === currentUserId ? currentUser : undefined);
      const displayName = storyUser?.name ?? story.name ?? "Friend";
      const avatarUri =
        storyUser?.avatarUri ?? story.avatarUri ?? DEFAULT_AVATAR;

      return (
        <Pressable
          key={story.id ?? story.userId}
          style={styles.storyItem}
          onPress={() => handleStoryPress(story.userId)}
        >
          <StoryRing
            uri={avatarUri}
            size={72}
            isCurrentUser={story.userId === currentUserId}
            showPlus={
              story.userId === currentUserId &&
              (!story.items || story.items.length === 0)
            }
          />
          <Text
            style={[styles.storyLabel, { color: theme.text }]}
            numberOfLines={1}
          >
            {displayName.split(" ")[0]}
          </Text>
        </Pressable>
      );
    },
    [currentUser, currentUserId, handleStoryPress, theme.text, users]
  );

  const renderHeader = useMemo(() => {
    return (
      <View style={styles.headerWrapper}>
        <View style={styles.headerRow}>
          <Pressable
            onPress={handleAuriPress}
            onLongPress={handleAuriLongPress}
            delayLongPress={400}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Text style={[styles.wordmark, { color: theme.text }]}>Auri</Text>
          </Pressable>
          <View style={styles.headerActions}>
            <Pressable
              style={[
                styles.iconButton,
                styles.shadow,
                { backgroundColor: theme.card },
              ]}
              onPress={handleNotificationsPress}
            >
              <Feather name="bell" size={20} color={theme.text} />
              {unreadNotifications > 0 && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>
                    {unreadNotifications > 9 ? "9+" : unreadNotifications}
                  </Text>
                </View>
              )}
            </Pressable>
            <Pressable
              style={[
                styles.iconButton,
                styles.shadow,
                { backgroundColor: theme.card },
              ]}
              onPress={handleSearchPress}
            >
              <Feather name="search" size={20} color={theme.text} />
            </Pressable>
            <Pressable
              style={[
                styles.iconButton,
                styles.shadow,
                { backgroundColor: theme.card },
              ]}
              onPress={handleShopPress}
            >
              <Feather name="shopping-bag" size={20} color={theme.text} />
            </Pressable>
          </View>
        </View>

        <View>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>
            Stories
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.storyRow}
          >
            {storyEntries.map(renderStoryItem)}
          </ScrollView>
        </View>
      </View>
    );
  }, [
    theme.text,
    theme.card,
    handleNotificationsPress,
    handleSearchPress,
    handleShopPress,
    handleAuriPress,
    handleAuriLongPress,
    storyEntries,
    renderStoryItem,
    unreadNotifications,
  ]);

  const renderEmptyState = useCallback(
    () => (
      <View style={styles.emptyStateWrapper}>
        <Text style={[styles.emptyTitle, { color: theme.text }]}>
          No feeds to display
        </Text>
        <Text style={[styles.emptySubtitle, { color: theme.subText }]}>
          Tap the floating create button to share something new or explore what
          Auri has to offer
        </Text>
      </View>
    ),
    [theme.subText, theme.text]
  );

  const renderPost = useCallback(
    ({ item }) => {
      const author = users[item.userId] ??
        (item.userId === currentUserId ? currentUser : undefined) ?? {
          name: "Auri Friend",
          avatarUri: DEFAULT_AVATAR,
        };
      const donationLink =
        author?.links?.donation ?? item?.donationLink ?? null;

      return (
        <View style={styles.postCard}>
          <PostCard
            post={item}
            author={author}
            onCommentPress={() =>
              navigation.navigate("Comments", { postId: item.id })
            }
            onShare={() => {}}
            onDonate={() =>
              handleDonateToCreator(item.userId, donationLink, item.id)
            }
          />
        </View>
      );
    },
    [currentUser, currentUserId, handleDonateToCreator, navigation, users]
  );

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: theme.background }}>
        <FlatList
          data={posts}
          keyExtractor={(item, index) =>
            `${item.id}-${item.createdAt || "no-date"}-${index}`
          }
          renderItem={renderPost}
          ListHeaderComponent={renderHeader}
          ListEmptyComponent={renderEmptyState}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={colors.peach}
            />
          }
          showsVerticalScrollIndicator={false}
        />
      </SafeAreaView>
      <Pressable
        onPress={handleCreatePress}
        style={[
          styles.fab,
          {
            bottom: (insets.bottom || spacing.lg) + 10,
            backgroundColor: colors.peach,
            ...Platform.select({
              ios: {
                shadowColor: "#000000",
                shadowOffset: { width: 0, height: 6 },
                shadowOpacity: 0.16,
                shadowRadius: 12,
              },
              android: {
                elevation: 12,
              },
            }),
          },
        ]}
      >
        <Feather name="plus" size={24} color={colors.white} />
      </Pressable>

      <Modal
        visible={isPasscodeModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => {
          setIsPasscodeModalVisible(false);
          setShowAccessDenied(false);
          setPasscodeInput("");
        }}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => {
            setIsPasscodeModalVisible(false);
            setShowAccessDenied(false);
            setPasscodeInput("");
          }}
        >
          <View
            style={[styles.modalContent, { backgroundColor: theme.card }]}
            onStartShouldSetResponder={() => true}
            onTouchEnd={(e) => e.stopPropagation()}
          >
            <Text style={[styles.modalNote, { color: theme.text }]}>
              Enter pass the passcode you found in the input below to get through
            </Text>
            <TextInput
              style={[
                styles.passcodeInput,
                { color: theme.text, borderColor: theme.border || "#ccc" },
              ]}
              placeholder="Passcode"
              placeholderTextColor={theme.subText}
              value={passcodeInput}
              onChangeText={(text) => {
                setPasscodeInput(text);
                setShowAccessDenied(false);
              }}
              secureTextEntry
              autoFocus
            />
            <TouchableOpacity
              style={styles.enterButton}
              onPress={handlePasscodeSubmit}
            >
              <Text style={styles.enterButtonText}>Enter</Text>
            </TouchableOpacity>
            {showAccessDenied && (
              <Text style={styles.accessDeniedText}>Access denied</Text>
            )}
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  headerWrapper: {
    marginBottom: spacing.xxl,
    gap: spacing.xl,
    paddingHorizontal: spacing.lg,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  wordmark: {
    fontSize: 26,
    fontWeight: "700",
    letterSpacing: 1,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  badge: {
    position: "absolute",
    top: 6,
    right: 6,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.peach,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  badgeText: {
    color: colors.white,
    fontSize: 10,
    fontWeight: "700",
  },
  createButton: {
    backgroundColor: colors.peach,
  },
  shadow: {
    shadowColor: "#00000033",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 8,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "600",
    marginBottom: spacing.md,
  },
  storyRow: {
    //paddingHorizontal: spacing.sm,
    gap: spacing.sm,
  },
  storyItem: {
    alignItems: "center",
    width: 88,
  },
  storyLabel: {
    marginTop: spacing.sm,
    fontSize: 12,
  },
  emptyStateWrapper: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: spacing.xxl,
    gap: spacing.md,
    paddingHorizontal: spacing.xl,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "600",
    textAlign: "center",
  },
  emptySubtitle: {
    fontSize: 14,
    textAlign: "center",
    lineHeight: 20,
  },
  listContent: {
    paddingBottom: spacing.xxl * 1.5,
    gap: spacing.xl, //xl
  },
  postCard: {
    paddingHorizontal: spacing.sm,
  },
  fab: {
    position: "absolute",
    right: spacing.xl,
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    width: "80%",
    borderRadius: 20,
    padding: spacing.xl,
    alignItems: "center",
    gap: spacing.md,
  },
  modalNote: {
    fontSize: 16,
    textAlign: "center",
    marginBottom: spacing.sm,
  },
  passcodeInput: {
    width: "100%",
    height: 50,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: spacing.md,
    fontSize: 16,
  },
  enterButton: {
    width: "100%",
    height: 50,
    backgroundColor: colors.peach,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    marginTop: spacing.sm,
  },
  enterButtonText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: "700",
  },
  accessDeniedText: {
    color: "#ff4444",
    fontSize: 14,
    fontWeight: "600",
    marginTop: spacing.xs,
  },
});

export default HomeScreen;
