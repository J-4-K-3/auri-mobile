import React, {
  useState,
  useCallback,
  useMemo,
  useRef,
  useEffect,
} from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  Animated,
  Dimensions,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Image,
  StatusBar,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { Feather, Ionicons, MaterialIcons } from "@expo/vector-icons";
import { useSelector, useDispatch } from "react-redux";
import { useNavigation } from "@react-navigation/native";
import { LinearGradient } from "expo-linear-gradient";

import { useAppTheme } from "../theme";
import { colors, spacing, radii, shadows, gradients } from "../theme/tokens";

// Import screens (will be replaced with actual screens later)
// Note: Only importing screens that have default exports
import HomeScreen from "../screens/home/HomeScreen";
import ReelsScreen from "../screens/reels/ReelsScreen";
import MomentsScreen from "../screens/moments/MomentsScreen";
import ChatsScreen from "../screens/chat/ChatsScreen";

// Import existing layout_immersive screens
import SearchImmersive from "./layout_immersive/Search";
import ConnectionsImmersive from "./layout_immersive/Connections";
import WalletImmersive from "./layout_immersive/Wallet";
import DetailsImmersive from "./layout_immersive/Details";

const { width, height } = Dimensions.get("window");
const DRAWER_WIDTH = width * 0.85;
const TAB_HEIGHT = 56;
const BOTTOM_HEIGHT = 180;

const TAB_NAMES = [
  "Home",
  "Search",
  "Reels",
  "Moments",
  "Chats",
  "Connections",
  "Wallet",
];
const TAB_ICONS = [
  "home",
  "search",
  "play-circle",
  "sun",
  "message-circle",
  "users",
  "credit-card",
];

const BOTTOM_ITEMS = [
  { id: "notifications", label: "Notifications", icon: "bell" },
  { id: "shore", label: "Shore Center", icon: "shopping-bag" },
  { id: "games", label: "Mini Games", icon: "slack" },
  { id: "settings", label: "Settings", icon: "settings" },
];

export const LayoutImmersive = () => {
  const theme = useAppTheme();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const dispatch = useDispatch();

  // Get current user from Redux
  const currentUserId = useSelector((state) => state.auth.userId);
  const currentUser = useSelector((state) =>
    currentUserId ? state.users.byId[currentUserId] : null,
  );

  const [activeTab, setActiveTab] = useState("Home");
  const [isDrawerOpen, setIsDrawerOpen] = useState(true);
  const drawerProgress = useRef(new Animated.Value(1)).current;

  // Handle tab change
  const handleTabChange = useCallback((tabName) => {
    setActiveTab(tabName);
  }, []);

  // Handle drawer toggle
  const toggleDrawer = useCallback(() => {
    const newValue = !isDrawerOpen;
    setIsDrawerOpen(newValue);
    Animated.timing(drawerProgress, {
      toValue: newValue ? 1 : 0,
      duration: 300,
      useNativeDriver: true,
    }).start();
  }, [isDrawerOpen, drawerProgress]);

  // Handle bottom item press
  const handleBottomPress = useCallback(
    (itemId) => {
      switch (itemId) {
        case "notifications":
          navigation.navigate("Notifications");
          break;
        case "shore":
          navigation.navigate("Shop");
          break;
        case "games":
          navigation.navigate("Games");
          break;
        case "settings":
          navigation.navigate("Settings");
          break;
      }
    },
    [navigation],
  );

  // Render content based on active tab
  const renderContent = useCallback(() => {
    switch (activeTab) {
      case "Home":
        return <HomeScreen />;
      case "Search":
        return <SearchImmersive />;
      case "Reels":
        return <ReelsScreen />;
      case "Moments":
        return <MomentsScreen />;
      case "Chats":
        return <ChatsScreen />;
      case "Connections":
        return <ConnectionsImmersive />;
      case "Wallet":
        return <WalletImmersive />;
      case "Details":
        return <DetailsImmersive />;
      default:
        return <HomeScreen />;
    }
  }, [activeTab]);

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <StatusBar barStyle={theme.statusBar} translucent />

      {/* Main Content */}
      <View style={styles.contentContainer}>{renderContent()}</View>

      {/* Drawer Overlay */}
      <Animated.View
        style={[
          styles.drawerOverlay,
          {
            opacity: drawerProgress.interpolate({
              inputRange: [0, 1],
              outputRange: [0, 1],
            }),
            transform: [
              {
                translateX: drawerProgress.interpolate({
                  inputRange: [0, 1],
                  outputRange: [-DRAWER_WIDTH, 0],
                }),
              },
            ],
          },
        ]}
      >
        <SafeAreaView style={[styles.drawer, { backgroundColor: theme.card }]}>
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.drawerScrollContent}
          >
            {/* Drawer Header */}
            <DrawerHeader
              user={currentUser}
              onEditProfile={() => setActiveTab("Details")}
              onDetails={() => setActiveTab("Details")}
            />

            {/* Tab Navigation */}
            <TabNavigation
              activeTab={activeTab}
              onTabChange={handleTabChange}
              theme={theme}
            />

            {/* Drawer Bottom */}
            <DrawerBottom
              items={BOTTOM_ITEMS}
              onItemPress={handleBottomPress}
              theme={theme}
            />
          </ScrollView>
        </SafeAreaView>
      </Animated.View>

      {/* Toggle Drawer Button */}
      <TouchableOpacity
        style={[
          styles.drawerToggle,
          {
            top: insets.top + spacing.md,
            backgroundColor: theme.card,
          },
        ]}
        onPress={toggleDrawer}
      >
        <Feather
          name={isDrawerOpen ? "x" : "menu"}
          size={24}
          color={theme.text}
        />
      </TouchableOpacity>
    </View>
  );
};

// Drawer Header Component
const DrawerHeader = ({ user, onEditProfile, onDetails }) => {
  const theme = useAppTheme();

  return (
    <View style={[styles.drawerHeader, { borderBottomColor: theme.border }]}>
      {/* User Photo */}
      <View style={styles.userPhotoContainer}>
        {user?.avatarUri ? (
          <Image source={{ uri: user.avatarUri }} style={styles.userPhoto} />
        ) : (
          <View
            style={[
              styles.userPhotoPlaceholder,
              { backgroundColor: theme.border },
            ]}
          >
            <Feather name="user" size={32} color={theme.subText} />
          </View>
        )}
        <View
          style={[styles.statusIndicator, { backgroundColor: colors.success }]}
        />
      </View>

      {/* User Info */}
      <View style={styles.userInfo}>
        <Text style={[styles.userName, { color: theme.text }]}>
          {user?.name || "Auri Friend"}
        </Text>
        <Text style={[styles.userStatus, { color: theme.subText }]}>
          {user?.status || "Ready to connect"}
        </Text>
      </View>

      {/* Action Buttons */}
      <View style={styles.actionButtons}>
        <TouchableOpacity
          style={[styles.actionButton, { backgroundColor: theme.background }]}
          onPress={onEditProfile}
        >
          <Feather name="edit-2" size={16} color={theme.text} />
          <Text style={[styles.actionButtonText, { color: theme.text }]}>
            Edit Profile
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionButton, { backgroundColor: theme.background }]}
          onPress={onDetails}
        >
          <Feather name="info" size={16} color={theme.text} />
          <Text style={[styles.actionButtonText, { color: theme.text }]}>
            Details
          </Text>
        </TouchableOpacity>
      </View>

      {/* Stats Row */}
      <View style={styles.statsRow}>
        <StatItem
          count={user?.posts?.length || 0}
          label="Posts"
          theme={theme}
        />
        <StatItem
          count={user?.followers?.length || 0}
          label="Followers"
          theme={theme}
        />
        <StatItem
          count={user?.following?.length || 0}
          label="Following"
          theme={theme}
        />
      </View>

      {/* Bio */}
      {user?.bio && (
        <Text style={[styles.bio, { color: theme.subText }]} numberOfLines={2}>
          {user.bio}
        </Text>
      )}
    </View>
  );
};

// Stat Item Component
const StatItem = ({ count, label, theme }) => (
  <View style={styles.statItem}>
    <Text style={[styles.statCount, { color: theme.text }]}>{count}</Text>
    <Text style={[styles.statLabel, { color: theme.subText }]}>{label}</Text>
  </View>
);

// Tab Navigation Component - Vertical Layout (Scrollable)
const TabNavigation = ({ activeTab, onTabChange, theme }) => {
  return (
    <View style={styles.tabNavigation}>
      <ScrollView
        vertical
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.tabListVertical}
      >
        {TAB_NAMES.map((tabName, index) => {
          const isActive = activeTab === tabName;

          return (
            <TouchableOpacity
              key={tabName}
              style={styles.tabItemVertical}
              onPress={() => onTabChange(tabName)}
            >
              <View
                style={[
                  styles.tabIconContainerVertical,
                  {
                    backgroundColor: isActive ? colors.peach : "transparent",
                  },
                ]}
              >
                <Feather
                  name={TAB_ICONS[index]}
                  size={24}
                  color={isActive ? colors.white : theme.subText}
                />
              </View>
              <Text
                style={[
                  styles.tabLabelVertical,
                  {
                    color: isActive ? colors.peach : theme.subText,
                    fontWeight: isActive ? "600" : "500",
                  },
                ]}
                numberOfLines={1}
              >
                {tabName}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
};

// Drawer Bottom Component - Vertical Layout
const DrawerBottom = ({ items, onItemPress, theme }) => {
  return (
    <View style={[styles.drawerBottom, { borderTopColor: theme.border }]}>
      {items.map((item, index) => (
        <TouchableOpacity
          key={item.id}
          style={styles.bottomItemVertical}
          onPress={() => onItemPress(item.id)}
        >
          <View
            style={[
              styles.bottomIconContainer,
              { backgroundColor: theme.background },
            ]}
          >
            <Feather name={item.icon} size={20} color={theme.text} />
          </View>
          <Text style={[styles.bottomItemLabel, { color: theme.text }]}>
            {item.label}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  contentContainer: {
    flex: 1,
  },
  drawerOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0,0,0,0.3)",
  },
  drawer: {
    position: "absolute",
    top: 0,
    left: 0,
    width: DRAWER_WIDTH,
    height: "100%",
  },
  drawerScrollContent: {
    paddingBottom: spacing.xxl,
  },
  drawerHeader: {
    padding: spacing.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: spacing.md,
  },
  userPhotoContainer: {
    width: 80,
    height: 80,
    alignSelf: "center",
    position: "relative",
  },
  userPhoto: {
    width: 80,
    height: 80,
    borderRadius: 40,
  },
  userPhotoPlaceholder: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  statusIndicator: {
    position: "absolute",
    bottom: 4,
    right: 4,
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: colors.slate800,
  },
  userInfo: {
    alignItems: "center",
    gap: spacing.xs,
  },
  userName: {
    fontSize: 20,
    fontWeight: "700",
  },
  userStatus: {
    fontSize: 14,
  },
  actionButtons: {
    flexDirection: "row",
    justifyContent: "center",
    gap: spacing.md,
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
  },
  actionButtonText: {
    fontSize: 13,
    fontWeight: "500",
  },
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginTop: spacing.sm,
  },
  statItem: {
    alignItems: "center",
    gap: spacing.xs,
  },
  statCount: {
    fontSize: 18,
    fontWeight: "700",
  },
  statLabel: {
    fontSize: 12,
  },
  bio: {
    fontSize: 13,
    textAlign: "center",
    lineHeight: 18,
  },
  tabNavigation: {
    flex: 1,
    paddingVertical: spacing.md,
  },
  tabList: {
    paddingHorizontal: spacing.md,
    gap: spacing.md,
  },
  tabListVertical: {
    flexDirection: "column",
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
  },
  tabItem: {
    alignItems: "center",
    width: 72,
    paddingVertical: spacing.sm,
  },
  tabItemVertical: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radii.card,
  },
  tabIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.xs,
  },
  tabIconContainerVertical: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginRight: spacing.md,
  },
  tabLabel: {
    fontSize: 11,
    textAlign: "center",
  },
  tabLabelVertical: {
    fontSize: 14,
    flex: 1,
  },
  drawerBottom: {
    padding: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: "column",
    gap: spacing.sm,
  },
  bottomItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    padding: spacing.sm,
    borderRadius: radii.card,
  },
  bottomItemVertical: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radii.card,
  },
  bottomIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  bottomItemLabel: {
    fontSize: 13,
    fontWeight: "500",
  },
  drawerToggle: {
    position: "absolute",
    left: spacing.lg,
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 100,
    ...shadows.ios,
    elevation: 8,
  },
});

export default LayoutImmersive;
