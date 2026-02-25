import { useMemo, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  Image,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useDispatch, useSelector } from "react-redux";
import { useAppTheme } from "../../theme";
import { spacing, colors, radii } from "../../theme/tokens";
import { timeAgo } from "../../utils/time";
import {
  markNotificationRead,
  markAllNotificationsRead,
  clearNotifications,
} from "../../store/slices/notificationsSlice";
import { selectNotifications } from "../../store";
import {
  markNotificationReadRemote,
  markNotificationsReadBulk,
} from "../../lib/notificationsApi";

const groupByDay = (notifications) => {
  return notifications.reduce((acc, notification) => {
    const date = notification.createdAt
      ? new Date(notification.createdAt)
      : new Date();
    const key = date.toDateString();

    if (!acc[key]) {
      acc[key] = [];
    }
    acc[key].push(notification);
    return acc;
  }, {});
};

const formatSectionLabel = (dateKey) => {
  const target = new Date(dateKey);
  const today = new Date();
  const diffDays = Math.floor(
    (today.setHours(0, 0, 0, 0) - target.setHours(0, 0, 0, 0)) /
      (1000 * 60 * 60 * 24)
  );

  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  return target.toLocaleDateString();
};

const notificationMessage = (notification, usersById) => {
  const actor = usersById[notification.actorId];
  const actorName = actor?.name ?? "Someone";

  switch (notification.type) {
    case "like":
      return `${actorName} liked your post`;
    case "comment":
      return `${actorName} commented on your post`;
    case "donate":
      return `${actorName} sent you a donation`;
    case "follow":
      return `${actorName} started following you`;
    // Shop notification types
    case "purchase":
      return `${actorName} purchased your product`;
    case "order":
      return `You have a new order`;
    case "product_listed":
      return `${actorName} listed a new product`;
    case "sale":
      return `Your product is on sale`;
    case "seller_update":
      return `You have an update from a seller`;
    case "buyer_message":
      return `${actorName} sent you a message`;
    case "wishlist":
      return `${actorName} added your product to wishlist`;
    case "refund":
      return `You have a refund request`;
    case "delivery":
      return `Your order has been delivered`;
    case "payment":
      return `Payment confirmation for your order`;
    default:
      return `${actorName} sent a notification`;
  }
};

export const NotificationsScreen = () => {
  const theme = useAppTheme();
  const navigation = useNavigation();
  const dispatch = useDispatch();
  const notificationsState = useSelector(selectNotifications);
  const usersById = useSelector((state) => state.users.byId);

  const notifications = useMemo(() => {
    return notificationsState.allIds
      .map((id) => notificationsState.byId[id])
      .filter(Boolean);
  }, [notificationsState.allIds, notificationsState.byId]);

  const groupedEntries = useMemo(() => {
    const grouped = groupByDay(notifications);
    return Object.entries(grouped)
      .sort((a, b) => new Date(b[0]) - new Date(a[0]))
      .map(([dateKey, items]) => ({
        section: formatSectionLabel(dateKey),
        items: items.sort(
          (a, b) =>
            new Date(b.createdAt || 0).getTime() -
            new Date(a.createdAt || 0).getTime()
        ),
      }));
  }, [notifications]);

  const handlePressNotification = useCallback(
    async (notification) => {
      if (!notification?.id) return;
      dispatch(markNotificationRead(notification.id));
      try {
        await markNotificationReadRemote(notification.id);
      } catch (error) {
        console.warn("Unable to mark notification read", error);
      }
      // Navigation routes can be added here (e.g., go to post details)
    },
    [dispatch]
  );

  const handleClearAll = () => {
    dispatch(clearNotifications());
  };

  const handleMarkAllRead = useCallback(async () => {
    const unreadIds = notifications
      .filter((item) => !item.read)
      .map((item) => item.id)
      .filter(Boolean);
    dispatch(markAllNotificationsRead());
    if (unreadIds.length) {
      try {
        await markNotificationsReadBulk(unreadIds);
      } catch (error) {
        console.warn("Unable to mark notifications read", error);
      }
    }
  }, [dispatch, notifications]);

  const renderNotification = ({ item }) => {
    const message = notificationMessage(item, usersById);
    const actor = usersById[item.actorId];
    const avatarUri = actor?.avatarUri;

    return (
      <Pressable
        style={[styles.notifRow, item.read ? null : styles.unreadRow]}
        onPress={() => handlePressNotification(item)}
      >
        <View>
          {avatarUri ? (
            <Image source={{ uri: avatarUri }} style={styles.avatar} />
          ) : (
            <View style={[styles.avatar, styles.avatarPlaceholder]} />
          )}
          {!item.read && <View style={styles.unreadDot} />}
        </View>

        <View style={{ flex: 1, marginLeft: spacing.md }}>
          <Text style={[styles.message, { color: theme.text }]}>{message}</Text>
          {item.postId ? (
            <Text style={[styles.subtext, { color: theme.subText }]}>
              Tap to view post
            </Text>
          ) : null}
        </View>

        <View style={styles.rightCol}>
          <Text style={[styles.time, { color: theme.subText }]}>
            {timeAgo(item.createdAt)}
          </Text>
        </View>
      </Pressable>
    );
  };

  const dataSource = useMemo(() => {
    if (!groupedEntries.length) {
      return [
        {
          type: "empty",
        },
      ];
    }

    return groupedEntries.flatMap((entry) => [
      { type: "section", label: entry.section },
      ...entry.items.map((notification) => ({
        type: "notification",
        notification,
      })),
    ]);
  }, [groupedEntries]);

  const handleBackPress = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    }
  }, [navigation]);

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[
        styles.container,
        {
          backgroundColor: theme.background,
        },
      ]}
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
        <Text style={[styles.headerTitle, { color: theme.text }]}>Notifications</Text>
        <View style={styles.headerSpacer} />
      </View>

      <View style={styles.actionRow}>
        <Pressable
          style={[
            styles.headerBtn,
            { borderColor: theme.border, backgroundColor: theme.card },
          ]}
          onPress={handleMarkAllRead}
        >
          <Text style={[styles.actionText, { color: colors.peach }]}>Mark all read</Text>
        </Pressable>
        <Pressable
          style={[
            styles.headerBtn,
            { borderColor: theme.border, backgroundColor: theme.card },
          ]}
          onPress={handleClearAll}
        >
          <Text style={[styles.actionText, { color: colors.peach }]}>Clear all</Text>
        </Pressable>
      </View>

      <FlatList
        data={dataSource}
        keyExtractor={(item, index) => {
          if (item.type === "section") {
            return `section-${item.label}`;
          }
          if (item.type === "notification") {
            return item.notification.id;
          }
          return `empty-${index}`;
        }}
        renderItem={({ item }) => {
          if (item.type === "section") {
            return (
              <Text style={[styles.section, { color: theme.subText }]}>
                {item.label}
              </Text>
            );
          }
          if (item.type === "notification") {
            return renderNotification({ item: item.notification });
          }
          return (
            <View style={styles.emptyState}>
              <Feather name="bell" size={36} color={theme.subText} />
              <Text style={[styles.emptyText, { color: theme.subText }]}>
                You are all caught up!
              </Text>
            </View>
          );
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
        contentContainerStyle={{ paddingBottom: spacing.xxl }}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.slate900,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerSpacer: {
    width: 36,
  },
  headerBtn: {
    padding: spacing.sm,
    borderRadius: radii.chip,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  actionText: {
    fontWeight: "600",
    fontSize: 13,
  },
  actionRow: {
    flexDirection: "row",
    gap: spacing.sm,
    marginBottom: spacing.lg,
    marginTop: spacing.md,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "700",
  },
  notifRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
  },
  unreadRow: {
    backgroundColor: "rgba(255, 163, 120, 0.08)",
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
  },
  avatarPlaceholder: {
    backgroundColor: "rgba(15,18,32,0.08)",
  },
  unreadDot: {
    position: "absolute",
    bottom: 0,
    right: 0,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.peach,
    borderWidth: 2,
    borderColor: colors.white,
  },
  message: {
    fontSize: 15,
  },
  subtext: {
    fontSize: 13,
    marginTop: 2,
  },
  rightCol: {
    alignItems: "flex-end",
    marginLeft: spacing.md,
  },
  time: {
    fontSize: 12,
    marginBottom: spacing.xs,
  },
  section: {
    fontSize: 13,
    fontWeight: "600",
    marginTop: spacing.xl,
    marginLeft: spacing.lg,
    marginBottom: spacing.sm,
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: spacing.xxl,
    gap: spacing.md,
  },
  emptyText: {
    fontSize: 15,
    fontWeight: "500",
  },
});
