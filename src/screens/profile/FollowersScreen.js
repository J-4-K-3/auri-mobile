import React, { useMemo, useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Image,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useDispatch, useSelector } from "react-redux";
import { useAppTheme } from "../../theme";
import { spacing, colors, radii } from "../../theme/tokens";
import { fetchUserById, followUser } from "../../lib/usersApi";
import { upsertUser } from "../../store/slices/usersSlice";

const ensureIds = (value) => {
  if (!Array.isArray(value)) {
    return [];
  }
  return Array.from(
    new Set(value.filter((id) => typeof id === "string" && id.length))
  );
};

export const FollowersScreen = ({ navigation, route }) => {
  const dispatch = useDispatch();
  const theme = useAppTheme();

  const authUserId = useSelector((state) => state.auth.userId);
  const usersById = useSelector((state) => state.users.byId);
  const currentUser = useSelector((state) => state.users.byId[authUserId]);

  const viewedUserId = route?.params?.userId ?? authUserId;
  const initialTab =
    route?.params?.initialTab === "following" ? "following" : "followers";

  const [activeTab, setActiveTab] = useState(initialTab);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [loadingPeople, setLoadingPeople] = useState(false);
  const [pendingMap, setPendingMap] = useState({});

  const viewedUser = usersById[viewedUserId];

  useEffect(() => {
    let cancelled = false;
    if (viewedUser || !viewedUserId) {
      return;
    }

    setLoadingProfile(true);
    fetchUserById(viewedUserId)
      .then((doc) => {
        if (!doc || cancelled) return;
        dispatch(upsertUser(doc));
      })
      .catch((error) => {
        console.warn("FollowersScreen:profile fetch", error);
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingProfile(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [viewedUser, viewedUserId, dispatch]);

  const lists = useMemo(() => {
    return {
      followers: ensureIds(viewedUser?.followers),
      following: ensureIds(viewedUser?.following),
    };
  }, [viewedUser]);

  const activeIds = lists[activeTab];

  useEffect(() => {
    if (!Array.isArray(activeIds) || activeIds.length === 0) {
      return;
    }
    const missingIds = activeIds.filter((id) => !usersById[id]);
    if (!missingIds.length) {
      return;
    }

    let cancelled = false;
    setLoadingPeople(true);
    (async () => {
      for (const id of missingIds) {
        if (cancelled) break;
        try {
          const userDoc = await fetchUserById(id);
          if (userDoc && !cancelled) {
            dispatch(upsertUser(userDoc));
          }
        } catch (error) {
          console.warn("FollowersScreen:user fetch", id, error);
        }
      }
    })()
      .catch((error) => console.warn("FollowersScreen:list fetch", error))
      .finally(() => {
        if (!cancelled) {
          setLoadingPeople(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [activeIds, usersById, dispatch]);

  const headerTitle =
    activeTab === "following" ? "Following" : "Followers";

  const handleToggleFollow = useCallback(
    async (targetId) => {
      if (!authUserId || !targetId || pendingMap[targetId]) {
        return;
      }
      setPendingMap((prev) => ({ ...prev, [targetId]: true }));
      try {
        const result = await followUser(authUserId, targetId);
        const nextFollowing = ensureIds(result?.following);
        const nextTargetFollowers = ensureIds(result?.followers);

        dispatch(
          upsertUser({
            ...(currentUser || { id: authUserId }),
            id: authUserId,
            following: nextFollowing,
          })
        );
        const targetUser = usersById[targetId];
        dispatch(
          upsertUser({
            ...(targetUser || { id: targetId }),
            id: targetId,
            followers: nextTargetFollowers,
          })
        );
        if (targetId === viewedUserId) {
          dispatch(
            upsertUser({
              ...(viewedUser || { id: viewedUserId }),
              id: viewedUserId,
              followers: nextTargetFollowers,
            })
          );
        }
      } catch (error) {
        console.error("FollowersScreen:toggle follow", error);
      } finally {
        setPendingMap((prev) => {
          const next = { ...prev };
          delete next[targetId];
          return next;
        });
      }
    },
    [authUserId, pendingMap, currentUser, usersById, dispatch, viewedUserId, viewedUser]
  );

  const renderPerson = ({ item: personId }) => {
    const person = usersById[personId];
    const isSelf = personId === authUserId;
    const isFollowing =
      currentUser?.following?.includes(personId) ?? false;
    const pending = !!pendingMap[personId];

    const actionVisible = !isSelf && !!authUserId;
    const buttonLabel = isFollowing ? "Unfollow" : activeTab === "followers" ? "Follow back" : "Follow";

    return (
      <View style={styles.row}>
        {person?.avatarUri ? (
          <Image source={{ uri: person.avatarUri }} style={styles.avatar} />
        ) : (
          <View style={[styles.avatar, styles.avatarFallback]}>
            <Feather name="user" size={18} color={theme.subText} />
          </View>
        )}
        <View style={styles.info}>
          <Text style={[styles.name, { color: theme.text }]}>
            {person?.name ?? "Auri member"}
          </Text>
          {person?.status ? (
            <Text style={[styles.subtitle, { color: theme.subText }]} numberOfLines={1}>
              {person.status}
            </Text>
          ) : null}
        </View>
        {actionVisible ? (
          <TouchableOpacity
            style={[
              styles.actionButton,
              isFollowing
                ? [styles.actionOutlined, { borderColor: theme.border }]
                : { backgroundColor: colors.peach },
              (pending || loadingProfile) && styles.actionDisabled,
            ]}
            onPress={() => handleToggleFollow(personId)}
            disabled={pending || loadingProfile}
          >
            <Text
              style={[
                styles.actionLabel,
                isFollowing
                  ? { color: theme.text }
                  : { color: colors.white },
              ]}
            >
              {pending ? "..." : buttonLabel}
            </Text>
          </TouchableOpacity>
        ) : null}
      </View>
    );
  };

  const emptyState = (
    <View style={styles.emptyState}>
      <Feather name="users" size={32} color={theme.subText} />
      <Text style={[styles.emptyTitle, { color: theme.subText }]}>
        No {activeTab === "followers" ? "followers" : "accounts followed"} yet.
      </Text>
    </View>
  );

  return (
    <SafeAreaView
      style={[
        styles.container,
        { backgroundColor: theme.background },
      ]}
    >
      <View style={styles.headerRow}>
        <TouchableOpacity
          style={[styles.backButton, { borderColor: theme.border }]}
          onPress={() => navigation.goBack()}
        >
          <Feather name="arrow-left" size={18} color={theme.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.text }]}>
          {headerTitle}
        </Text>
        <View style={styles.headerSpacer} />
      </View>

      <View style={[styles.segment, { backgroundColor: theme.card, borderColor: theme.border }]}>
        {["followers", "following"].map((tab) => {
          const isActive = tab === activeTab;
          return (
            <TouchableOpacity
              key={tab}
              style={[
                styles.segmentButton,
                isActive && { backgroundColor: "rgba(255,255,255,0.08)" },
              ]}
              onPress={() => setActiveTab(tab)}
            >
              <Text
                style={[
                  styles.segmentLabel,
                  {
                    color: isActive ? theme.text : theme.subText,
                  },
                ]}
              >
                {tab === "followers" ? "Followers" : "Following"}
              </Text>
              <Text
                style={[
                  styles.segmentCount,
                  { color: isActive ? theme.text : theme.subText },
                ]}
              >
                {lists[tab]?.length ?? 0}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {loadingProfile ? (
        <View style={styles.loader}>
          <ActivityIndicator color={colors.peach} />
        </View>
      ) : (
        <FlatList
          data={activeIds}
          keyExtractor={(item) => item}
          renderItem={renderPerson}
          contentContainerStyle={{
            paddingHorizontal: spacing.md,
            paddingTop: spacing.lg,
            paddingBottom: spacing.xxl,
          }}
          ItemSeparatorComponent={() => (
            <View
              style={{
                height: StyleSheet.hairlineWidth,
                backgroundColor: theme.border,
                marginLeft: 64,
              }}
            />
          )}
          ListEmptyComponent={!loadingPeople ? emptyState : null}
          ListFooterComponent={
            loadingPeople ? (
              <View style={styles.footerLoader}>
                <ActivityIndicator color={colors.peach} />
              </View>
            ) : null
          }
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  headerSpacer: {
    width: 36,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "700",
  },
  segment: {
    marginHorizontal: spacing.md,
    borderRadius: radii.card,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    overflow: "hidden",
  },
  segmentButton: {
    flex: 1,
    paddingVertical: spacing.md,
    alignItems: "center",
    gap: spacing.xs,
  },
  segmentLabel: {
    fontSize: 13,
    fontWeight: "600",
  },
  segmentCount: {
    fontSize: 12,
  },
  loader: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  footerLoader: {
    paddingVertical: spacing.lg,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: spacing.lg,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  avatarFallback: {
    backgroundColor: "rgba(15,18,32,0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  info: {
    flex: 1,
  },
  name: {
    fontSize: 15,
    fontWeight: "600",
  },
  subtitle: {
    fontSize: 13,
    marginTop: 2,
  },
  actionButton: {
    borderRadius: radii.pill,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  actionOutlined: {
    borderWidth: StyleSheet.hairlineWidth,
    backgroundColor: "transparent",
  },
  actionLabel: {
    fontSize: 13,
    fontWeight: "600",
  },
  actionDisabled: {
    opacity: 0.5,
  },
  emptyState: {
    paddingVertical: spacing.xxl,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.md,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: "500",
    textAlign: "center",
  },
});
