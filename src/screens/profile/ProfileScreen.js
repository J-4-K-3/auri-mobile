import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Modal,
  Dimensions,
  ActivityIndicator,
  Alert,
  FlatList,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather, MaterialIcons, AntDesign } from "@expo/vector-icons";
import { useSelector, useDispatch } from "react-redux";
import * as Haptics from "expo-haptics";
import * as Linking from "expo-linking";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect } from "@react-navigation/native";
import { setStatusBarStyle } from "expo-status-bar";
import { Query } from "../../lib/Appwrite";
import {
  createNotification,
  sendPushNotification,
} from "../../lib/notificationsApi";

import { useAppTheme } from "../../theme";
import { Avatar } from "../../components/Avatar";
import { Chip } from "../../components/Chip";
import { spacing, colors, gradients, radii, shadows } from "../../theme/tokens";
import { followUser, fetchUserById } from "../../lib/usersApi";
import {
  databases,
  APPWRITE_DATABASE_ID,
  COLLECTION_POSTS_ID,
  COLLECTION_REELS_ID,
} from "../../lib/Appwrite";
import { upsertUser } from "../../store/slices/usersSlice";
import {
  hydratePosts,
  archivePost as archivePostReducer,
  deletePost as deletePostReducer,
  updatePost,
} from "../../store/slices/postsSlice";
import { setPostArchived, deletePostRemote } from "../../lib/postsApi";
import { mapReelDocument } from "../../lib/reelsApi";
import { selectSavedPosts } from "../../store";
import { fetchBookmarksForUser } from "../../lib/postsApi";
import { hydrateSavedPostsFromRemote } from "../../store/slices/savedPostsSlice";

const { width } = Dimensions.get("window");
const GRID_ITEM_MARGIN = 6;
const GRID_COLUMNS = 3;
const GRID_ITEM_SIZE =
  (width - spacing.xl * 2 - GRID_ITEM_MARGIN * (GRID_COLUMNS - 1)) /
  GRID_COLUMNS;

const TABS = [
  { key: "media", label: "Media", icon: "grid" },
  { key: "reels", label: "Reels", icon: "film" },
  { key: "saved", label: "Saved", icon: "bookmark" },
  { key: "connections", label: "Connections", icon: "users" },
];

const resolveMediaCover = (post) => {
  if (!post) return null;
  if (Array.isArray(post.media) && post.media.length) {
    return post.media[0]?.uri ?? post.media[0]?.url ?? null;
  }
  if (Array.isArray(post.mediaUrl)) {
    return post.mediaUrl[0];
  }
  if (typeof post.mediaUrl === "string") {
    return post.mediaUrl;
  }
  if (typeof post.mediaUri === "string") {
    return post.mediaUri;
  }
  return null;
};

const formatCount = (value = 0) => {
  if (value >= 1000000) {
    return `${(value / 1000000).toFixed(1)}M`;
  }
  if (value >= 1000) {
    return `${(value / 1000).toFixed(1)}k`;
  }
  return String(value);
};

const ensureIds = (value) => {
  if (!Array.isArray(value)) {
    return [];
  }
  return Array.from(
    new Set(value.filter((item) => typeof item === "string" && item.length)),
  );
};

export const ProfileScreen = ({ navigation, route }) => {
  const theme = useAppTheme();
  const dispatch = useDispatch();

  const authUserId = useSelector((state) => state.auth.userId);
  const viewedUserId = route?.params?.userId ?? authUserId;
  const viewedUser = useSelector((state) => state.users.byId[viewedUserId]);
  const currentUser = useSelector((state) => state.users.byId[authUserId]);
  const postsState = useSelector((state) => state.posts);
  const savedPostsState = useSelector(selectSavedPosts);

  const [activeTab, setActiveTab] = useState("media");
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [loadingPosts, setLoadingPosts] = useState(false);
  const [loadingReels, setLoadingReels] = useState(false);
  const [userReels, setUserReels] = useState([]);
  const [followPending, setFollowPending] = useState(false);
  const handleOpenFollowers = useCallback(
    (tabKey) => {
      navigation.navigate("Followers", {
        userId: viewedUserId,
        initialTab: tabKey,
      });
    },
    [navigation, viewedUserId],
  );

  const isOwnProfile = viewedUserId === authUserId;
  const availableTabs = useMemo(() => {
    return TABS.filter((tab) => {
      if (tab.key === "saved") {
        return isOwnProfile;
      }
      return true;
    });
  }, [isOwnProfile]);

  useEffect(() => {
    if (!availableTabs.some((tab) => tab.key === activeTab)) {
      const fallback = availableTabs[0]?.key ?? "media";
      setActiveTab(fallback);
    }
  }, [availableTabs, activeTab]);

  useEffect(() => {
    let cancelled = false;

    const hydrateProfile = async () => {
      if (!viewedUserId || viewedUser) {
        return;
      }

      try {
        setLoadingProfile(true);
        const doc = await fetchUserById(viewedUserId);
        if (!doc || cancelled) return;
        dispatch(upsertUser(doc));
      } catch (error) {
        // Profile load failed - continue with empty state
      } finally {
        if (!cancelled) {
          setLoadingProfile(false);
        }
      }
    };

    hydrateProfile();

    return () => {
      cancelled = true;
    };
  }, [dispatch, viewedUser, viewedUserId]);

  useEffect(() => {
    let cancelled = false;

    const loadPosts = async () => {
      if (!viewedUserId) {
        return;
      }

      try {
        setLoadingPosts(true);
        const response = await databases.listDocuments(
          APPWRITE_DATABASE_ID,
          COLLECTION_POSTS_ID,
          [
            Query.equal("userId", viewedUserId),
            Query.equal("archived", false),
            Query.orderDesc("$createdAt"),
          ],
        );

        if (cancelled) {
          return;
        }

        const mapped = response.documents.map((doc) => ({
          id: doc.$id,
          ...doc,
        }));

        dispatch(hydratePosts(mapped));
      } catch (error) {
        console.error("Unable to load profile posts", error);
      } finally {
        if (!cancelled) {
          setLoadingPosts(false);
        }
      }
    };

    loadPosts();

    return () => {
      cancelled = true;
    };
  }, [dispatch, viewedUserId]);

  useEffect(() => {
    let cancelled = false;

    const loadReels = async () => {
      if (!viewedUserId) {
        return;
      }

      try {
        setLoadingReels(true);
        const response = await databases.listDocuments(
          APPWRITE_DATABASE_ID,
          COLLECTION_REELS_ID,
          [
            Query.equal("userId", viewedUserId),
            Query.equal("archived", false),
            Query.orderDesc("$createdAt"),
          ],
        );

        if (cancelled) {
          return;
        }

        const mapped = response.documents.map((doc) =>
          mapReelDocument({ ...doc, id: doc.$id }),
        );
        setUserReels(mapped);
      } catch (error) {
        console.error("Unable to load profile reels", error);
      } finally {
        if (!cancelled) {
          setLoadingReels(false);
        }
      }
    };

    loadReels();

    return () => {
      cancelled = true;
    };
  }, [viewedUserId]);

  // NEW: Fetch bookmarks from Appwrite when saved tab is active
  useEffect(() => {
    let cancelled = false;

    const loadBookmarks = async () => {
      if (!isOwnProfile || !authUserId) {
        return;
      }

      // Only fetch when saved tab is active
      if (activeTab !== "saved") {
        return;
      }

      try {
        console.log(
          "[ProfileScreen] Fetching bookmarks from Appwrite for user:",
          authUserId,
        );
        const bookmarks = await fetchBookmarksForUser({ userId: authUserId });

        if (cancelled) {
          return;
        }

        console.log("[ProfileScreen] Fetched bookmarks:", bookmarks.length);

        // Hydrate Redux with bookmarks from Appwrite
        dispatch(
          hydrateSavedPostsFromRemote({
            userId: authUserId,
            bookmarks,
          }),
        );
      } catch (error) {
        console.error("Unable to load bookmarks", error);
      }
    };

    loadBookmarks();

    return () => {
      cancelled = true;
    };
  }, [activeTab, isOwnProfile, authUserId, dispatch]);

  const profilePosts = useMemo(() => {
    return postsState.allIds
      .map((id) => postsState.byId[id])
      .filter(
        (post) =>
          post &&
          post.userId === viewedUserId &&
          (post.archived === undefined || post.archived === false),
      )
      .sort((a, b) => {
        const aDate = new Date(a.$createdAt || a.createdAt || 0).getTime();
        const bDate = new Date(b.$createdAt || b.createdAt || 0).getTime();
        return bDate - aDate;
      });
  }, [postsState, viewedUserId]);

  const stats = useMemo(
    () => ({
      posts: profilePosts.length,
      followers: viewedUser?.followers?.length ?? 0,
      following: viewedUser?.following?.length ?? 0,
    }),
    [profilePosts.length, viewedUser?.followers, viewedUser?.following],
  );

  const isFollowing = useMemo(() => {
    if (!currentUser || isOwnProfile) return false;
    return currentUser.following?.includes(viewedUserId) ?? false;
  }, [currentUser, isOwnProfile, viewedUserId]);

  const displayUser = useMemo(
    () =>
      viewedUser ?? {
        id: viewedUserId,
        name: "Auri Friend",
        avatarUri: null,
        bio: "",
        location: "",
        interests: [],
        status: "",
        links: {},
      },
    [viewedUser, viewedUserId],
  );

  const donationLink = useMemo(() => {
    const raw = displayUser?.links?.donation;
    if (typeof raw !== "string") {
      return "";
    }
    return raw.trim();
  }, [displayUser?.links?.donation]);

  const donateEnabled = donationLink.length > 0;

  const handleFollowToggle = useCallback(async () => {
    if (followPending || !authUserId || !viewedUserId || isOwnProfile) {
      return;
    }

    try {
      setFollowPending(true);
      const result = await followUser(authUserId, viewedUserId);

      const nextFollowing = ensureIds(
        result?.following ?? currentUser?.following,
      );
      const nextFollowers = ensureIds(
        result?.followers ?? viewedUser?.followers,
      );

      if (currentUser) {
        dispatch(
          upsertUser({
            ...currentUser,
            id: currentUser.id ?? authUserId,
            following: nextFollowing,
          }),
        );
      }

      if (viewedUser) {
        dispatch(
          upsertUser({
            ...viewedUser,
            id: viewedUser.id ?? viewedUserId,
            followers: nextFollowers,
          }),
        );
      } else {
        dispatch(
          upsertUser({
            id: viewedUserId,
            followers: nextFollowers,
          }),
        );
      }

      await Haptics.notificationAsync(
        Haptics.NotificationFeedbackType.Success,
      ).catch(() => undefined);
    } catch (error) {
      Alert.alert(
        "Follow",
        error?.message ?? "We couldn't update your follow preference.",
      );
    } finally {
      setFollowPending(false);
    }
  }, [
    authUserId,
    viewedUserId,
    isOwnProfile,
    followPending,
    dispatch,
    currentUser,
    viewedUser,
    followUser,
  ]);

  const handleDonatePress = useCallback(() => {
    if (!donationLink) {
      Alert.alert("Donate", "This person hasn't added a donation link yet.");
      return;
    }

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => undefined,
    );

    Linking.openURL(donationLink)
      .then(async () => {
        if (authUserId && viewedUserId && authUserId !== viewedUserId) {
          try {
            await createNotification({
              toUserId: viewedUserId,
              actorId: authUserId,
              type: "donate",
            });
          } catch (error) {
            // Notification creation failed - continue
          }

          const actorName = currentUser?.name ?? "Someone";
          sendPushNotification(
            viewedUserId,
            "New Donation",
            `${actorName} sent you a donation.`,
            { type: "donate", actorId: authUserId },
          ).catch(() => {
            // Push notification failed - continue
          });
        }
      })
      .catch(() => {
        Alert.alert("Donate", "We couldn't open this donation link.");
      });
  }, [authUserId, currentUser?.name, donationLink, viewedUserId]);

  const handleMessagePress = useCallback(() => {
    Alert.alert("Messaging", "Direct messaging will be available soon.");
  }, []);

  const handleEditProfile = useCallback(() => {
    navigation.navigate("EditProfile");
  }, [navigation]);

  const handleSettingsPress = useCallback(() => {
    navigation.navigate("Settings");
  }, [navigation]);

  const handleAccountPress = useCallback(() => {
    navigation.navigate("Account");
  }, [navigation]);

  const handleGamesPress = useCallback(() => {
    navigation.navigate("Games");
  }, [navigation]);

  const handlePostArchiveToggle = useCallback(
    (post) => {
      if (!isOwnProfile || !post?.id) {
        return;
      }

      const nextArchived = !(post.archived ?? false);

      dispatch(
        archivePostReducer({
          postId: post.id,
          archived: nextArchived,
        }),
      );
      dispatch(updatePost({ ...post, archived: nextArchived }));

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => undefined,
      );
    },
    [dispatch, isOwnProfile],
  );

  const handlePostDelete = useCallback(
    (post) => {
      if (!isOwnProfile || !post?.id) {
        return;
      }

      Alert.alert("Delete post", "This action cannot be undone.", [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => {
            dispatch(deletePostReducer({ postId: post.id }));
            Haptics.notificationAsync(
              Haptics.NotificationFeedbackType.Success,
            ).catch(() => undefined);
          },
        },
      ]);
    },
    [dispatch, isOwnProfile],
  );

  const handlePostLongPress = useCallback(
    (post) => {
      if (!isOwnProfile || !post) {
        return;
      }

      const preview =
        typeof post.text === "string" && post.text.length
          ? post.text.slice(0, 54).concat(post.text.length > 54 ? "…" : "")
          : "Choose what to do with this post.";

      Alert.alert("Post options", preview, [
        {
          text: post.archived ? "Unarchive" : "Archive",
          onPress: () => handlePostArchiveToggle(post),
        },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => handlePostDelete(post),
        },
        {
          text: "Cancel",
          style: "cancel",
        },
      ]);
    },
    [handlePostArchiveToggle, handlePostDelete, isOwnProfile],
  );
  const handleImagePress = useCallback(
    (post) => {
      if (post?.id) {
        navigation.navigate("PostDetail", { postId: post.id });
      }
    },
    [navigation],
  );

  const renderPlaceholder = useCallback(
    (icon, label) => (
      <View style={styles.placeholder}>
        <Feather name={icon} size={36} color={theme.subText} />
        <Text style={[styles.placeholderText, { color: theme.subText }]}>
          {label}
        </Text>
      </View>
    ),
    [theme.subText],
  );

  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle(theme.statusBar);
    }, [theme.statusBar]),
  );

  const renderContent = useMemo(() => {
    if (activeTab === "saved") {
      const savedPosts = savedPostsState.allIds
        .map((id) => savedPostsState.byId[id])
        .filter((post) => post);

      console.log(
        "[ProfileScreen] renderContent: saved tab - allIds:",
        savedPostsState.allIds,
        "posts:",
        savedPosts,
      );

      if (!savedPosts.length) {
        return renderPlaceholder("bookmark", "Saved posts will appear here");
      }

      return (
        <View style={styles.grid}>
          {savedPosts.map((post) => {
            const cover = resolveMediaCover(post);
            if (!cover) return null;

            return (
              <TouchableOpacity
                key={post.id}
                style={styles.gridItem}
                activeOpacity={0.85}
                onPress={() => handleImagePress(post)}
                onLongPress={() => handlePostLongPress(post)}
                delayLongPress={250}
              >
                <Image
                  source={{ uri: cover }}
                  style={styles.gridImage}
                  resizeMode="cover"
                />
              </TouchableOpacity>
            );
          })}
        </View>
      );
    }

    if (activeTab === "reels") {
      if (loadingReels) {
        return (
          <View style={styles.placeholder}>
            <ActivityIndicator color={colors.peach} />
          </View>
        );
      }

      if (!userReels.length) {
        return renderPlaceholder("film", "Reels will appear here");
      }

      return (
        <View style={styles.grid}>
          {userReels.map((reel) => {
            const cover = reel.media?.[0]?.uri ?? null;
            if (!cover) return null;

            return (
              <TouchableOpacity
                key={reel.id}
                style={styles.gridItem}
                activeOpacity={0.85}
                onPress={() => handleImagePress(reel)}
                onLongPress={() => handlePostLongPress(reel)}
                delayLongPress={250}
              >
                <Image
                  source={{ uri: cover }}
                  style={styles.gridImage}
                  resizeMode="cover"
                />
                <View style={styles.reelBadge}>
                  <Feather name="play" size={16} color={colors.white} />
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      );
    }

    if (activeTab !== "media") {
      switch (activeTab) {
        case "connections":
          return renderPlaceholder("users", "Connections will appear here");
        default:
          return null;
      }
    }

    if (loadingPosts) {
      return (
        <View style={styles.placeholder}>
          <ActivityIndicator color={colors.peach} />
        </View>
      );
    }

    if (!profilePosts.length) {
      return renderPlaceholder("image", "Posts you share will show up here");
    }

    return (
      <View style={styles.grid}>
        {profilePosts.map((post) => {
          const cover = resolveMediaCover(post);
          if (!cover) return null;

          return (
            <TouchableOpacity
              key={post.id}
              style={styles.gridItem}
              activeOpacity={0.85}
              onPress={() => handleImagePress(post)}
              onLongPress={() => handlePostLongPress(post)}
              delayLongPress={250}
            >
              <Image
                source={{ uri: cover }}
                style={styles.gridImage}
                resizeMode="cover"
              />
            </TouchableOpacity>
          );
        })}
      </View>
    );
  }, [
    activeTab,
    handleImagePress,
    loadingPosts,
    loadingReels,
    profilePosts,
    renderPlaceholder,
    savedPostsState,
    userReels,
  ]);

  return (
    <SafeAreaView
      edges={["top", "left", "right"]}
      style={{ flex: 1, backgroundColor: theme.background }}
    >
      <ScrollView contentContainerStyle={styles.container}>
        {isOwnProfile ? (
          <LinearGradient
            colors={gradients.warm}
            style={styles.banner}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          />
        ) : (
          <View style={styles.headerBar}>
            <TouchableOpacity
              hitSlop={8}
              style={[
                styles.iconBtn,
                { borderColor: theme.border, backgroundColor: theme.card },
              ]}
              onPress={() => navigation.goBack()}
            >
              <Feather name="arrow-left" size={18} color={theme.text} />
            </TouchableOpacity>

            <View style={styles.rightIcons}>
              <TouchableOpacity
                tyle={[
                  styles.iconBtn,
                  { borderColor: theme.border, backgroundColor: theme.card, opacity: 0.75 },
                ]}
                onPress={() => {
                  /* QR action */
                }}
              >
                <AntDesign name="qrcode" size={18} color={theme.text} />
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.iconBtn,
                  { borderColor: theme.border, backgroundColor: theme.card, opacity: 0.75 },
                ]}
                //onPress={() => handleOpenFollowers("connections")}
              >
                <Feather name="users" size={18} color={theme.text} />
              </TouchableOpacity>
            </View>
          </View>
        )}

        <View style={styles.headerContent}>
          <Avatar uri={displayUser.avatarUri} size={120} />
          {loadingProfile && !viewedUser && (
            <ActivityIndicator
              color={colors.peach}
              style={{ marginTop: spacing.sm }}
            />
          )}
          <Text style={[styles.name, { color: theme.text }]}>
            {displayUser.name}{" "}
            {displayUser.verified && (
              <MaterialIcons name="verified" size={24} color="#FF8A65" />
            )}
          </Text>
          {!!displayUser.location && (
            <Text style={[styles.location, { color: theme.subText }]}>
              {displayUser.location}
            </Text>
          )}
          {!!displayUser.status && (
            <Text style={[styles.status, { color: theme.subText }]}>
              {displayUser.status}
            </Text>
          )}
          {!!displayUser.bio && (
            <Text style={[styles.bio, { color: theme.text }]}>
              {displayUser.bio}
            </Text>
          )}

          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: theme.text }]}>
                {formatCount(stats.posts)}
              </Text>
              <Text style={[styles.statLabel, { color: theme.subText }]}>
                Posts
              </Text>
            </View>
            <TouchableOpacity
              style={styles.statItem}
              activeOpacity={0.8}
              onPress={() => handleOpenFollowers("followers")}
            >
              <Text style={[styles.statValue, { color: theme.text }]}>
                {formatCount(stats.followers)}
              </Text>
              <Text style={[styles.statLabel, { color: theme.subText }]}>
                Followers
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.statItem}
              activeOpacity={0.8}
              onPress={() => handleOpenFollowers("following")}
            >
              <Text style={[styles.statValue, { color: theme.text }]}>
                {formatCount(stats.following)}
              </Text>
              <Text style={[styles.statLabel, { color: theme.subText }]}>
                Following
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.buttonsRow}>
            {isOwnProfile ? (
              <>
                <TouchableOpacity
                  style={[styles.primaryButton, styles.button]}
                  onPress={handleEditProfile}
                >
                  <Feather name="edit-3" size={18} color={colors.white} />
                  <Text style={styles.primaryButtonText}>Edit Profile</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.secondaryButton, styles.button]}
                  onPress={handleSettingsPress}
                >
                  <Feather name="settings" size={18} color={theme.text} />
                  <Text
                    style={[styles.secondaryButtonText, { color: theme.text }]}
                  >
                    Settings
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.secondaryButton, styles.button]}
                  onPress={handleAccountPress}
                >
                  <Feather name="shopping-bag" size={18} color={theme.text} />
                  <Text
                    style={[styles.secondaryButtonText, { color: theme.text }]}
                  >
                    Store Center
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.primaryButton, styles.button]}
                  onPress={handleGamesPress}
                >
                  <Feather name="slack" size={18} color={colors.white} />
                  <Text style={styles.primaryButtonText}>Mini Games</Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <TouchableOpacity
                  style={[
                    styles.button,
                    isFollowing ? styles.secondaryButton : styles.primaryButton,
                    (followPending || loadingProfile) && styles.disabledButton,
                  ]}
                  onPress={handleFollowToggle}
                  disabled={followPending || loadingProfile}
                >
                  <Feather
                    name={isFollowing ? "check" : "user-plus"}
                    size={18}
                    color={isFollowing ? theme.text : colors.white}
                  />
                  <Text
                    style={[
                      isFollowing
                        ? styles.secondaryButtonText
                        : styles.primaryButtonText,
                      isFollowing && { color: theme.text },
                    ]}
                  >
                    {followPending || loadingProfile
                      ? "Updating..."
                      : isFollowing
                        ? "Following"
                        : "Follow"}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.button,
                    donateEnabled
                      ? styles.primaryButton
                      : styles.secondaryButton,
                  ]}
                  onPress={handleDonatePress}
                >
                  <Feather
                    name="gift"
                    size={18}
                    color={donateEnabled ? colors.white : theme.text}
                  />
                  <Text
                    style={
                      donateEnabled
                        ? styles.primaryButtonText
                        : [styles.secondaryButtonText, { color: theme.text }]
                    }
                  >
                    Donate
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.secondaryButton, styles.button]}
                  onPress={handleMessagePress}
                >
                  <Feather name="message-circle" size={18} color={theme.text} />
                  <Text
                    style={[styles.secondaryButtonText, { color: theme.text }]}
                  >
                    Message
                  </Text>
                </TouchableOpacity>
              </>
            )}
          </View>

          {!!displayUser.interests?.length && (
            <View style={styles.interestsRow}>
              {displayUser.interests.map((interest) => (
                <Chip key={interest} label={interest} />
              ))}
            </View>
          )}
        </View>

        <View style={styles.tabsRow}>
          {availableTabs.map((tab) => {
            const focused = tab.key === activeTab;
            return (
              <TouchableOpacity
                key={tab.key}
                style={styles.tabBtn}
                onPress={() => setActiveTab(tab.key)}
              >
                <Text
                  style={[
                    styles.tabText,
                    { color: focused ? theme.text : theme.subText },
                  ]}
                >
                  {tab.label}
                </Text>
                {focused && (
                  <View
                    style={[
                      styles.tabIndicator,
                      { backgroundColor: colors.peach },
                    ]}
                  />
                )}
              </TouchableOpacity>
            );
          })}
        </View>

        {renderContent}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: spacing.sm, // xl
    gap: spacing.xl,
    paddingBottom: spacing.xxl,
  },
  banner: {
    height: 160,
    borderRadius: radii.card,
  },
  headerBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.md,
    marginBottom: 70,
  },
  rightIcons: {
    flexDirection: "row",
    gap: 10,
    alignItems: 'center'
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  headerContent: {
    marginTop: -60,
    alignItems: "center",
    gap: spacing.md,
  },
  name: {
    fontSize: 24,
    fontWeight: "700",
    alignItems: "center",
    flexDirection: "row",
    gap: 10,
    justifyContent: "center",
  },
  location: {
    fontSize: 14,
    fontWeight: "500",
  },
  status: {
    fontSize: 14,
  },
  bio: {
    fontSize: 14,
    textAlign: "center",
    paddingHorizontal: spacing.lg,
  },
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    width: "100%",
    marginTop: spacing.md,
  },
  statItem: {
    alignItems: "center",
    flex: 1,
  },
  statValue: {
    fontSize: 20,
    fontWeight: "700",
  },
  statLabel: {
    marginTop: spacing.xs,
    fontSize: 12,
    fontWeight: "500",
  },
  buttonsRow: {
    flexDirection: "row",
    justifyContent: "center",
    flexWrap: "wrap",
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  button: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.pill,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
    gap: spacing.sm,
    minWidth: 140,
  },
  disabledButton: {
    opacity: 0.6,
  },
  primaryButton: {
    backgroundColor: colors.peach,
  },
  primaryButtonText: {
    color: colors.white,
    fontWeight: "600",
    fontSize: 14,
  },
  secondaryButton: {
    backgroundColor: "rgba(0,0,0,0.04)",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(0,0,0,0.08)",
  },
  secondaryButtonText: {
    fontWeight: "600",
    fontSize: 14,
  },
  interestsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
    justifyContent: "center",
    marginTop: spacing.md,
  },
  tabsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: spacing.md, // xl
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "rgba(15, 18, 32, 0.08)",
  },
  tabBtn: {
    flex: 1,
    alignItems: "center",
    //paddingVertical: spacing.sm,
    gap: spacing.sm,
  },
  tabText: {
    fontSize: 13,
    fontWeight: "600",
  },
  tabIndicator: {
    height: 3,
    width: 32,
    borderRadius: 2,
    marginTop: spacing.xs,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: GRID_ITEM_MARGIN,
    marginTop: spacing.lg,
  },
  gridItem: {
    width: GRID_ITEM_SIZE,
    height: GRID_ITEM_SIZE,
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: colors.slate700,
  },
  gridImage: {
    width: "100%",
    height: "100%",
  },
  reelBadge: {
    position: "absolute",
    bottom: 8,
    right: 8,
    backgroundColor: "rgba(0,0,0,0.6)",
    borderRadius: 6,
    padding: 6,
    justifyContent: "center",
    alignItems: "center",
  },
  placeholder: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: 320,
    gap: spacing.md,
  },
  placeholderText: {
    fontSize: 14,
    fontWeight: "500",
  },
});
