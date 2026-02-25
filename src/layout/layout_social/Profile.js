import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Dimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useAppTheme } from "../../theme";
import { colors, spacing, radii } from "../../theme/tokens";
import AnimatedTabBackground from "../../components/AnimatedTabBackground";

const { width: screenWidth } = Dimensions.get("window");

// Mock user data for premium profile
const mockUser = {
  name: "Alexandra Chen",
  location: "San Francisco, CA",
  status: "✨ Creating beautiful moments",
  bio: "Digital artist & UI designer. Passionate about clean aesthetics and meaningful connections. Coffee enthusiast ☕",
  avatarSource: require("../../../assets/photos/shop_image_1.jpg"),
  stats: {
    posts: 248,
    followers: "12.4k",
    following: 892,
  },
};

// Mock posts with alternating layout pattern
const mockPosts = [
  {
    id: 1,
    type: "large",
    media: require("../../../assets/photos/shop_image_1.jpg"),
    likes: 1243,
    comments: 89,
  },
  {
    id: 2,
    type: "small",
    media: require("../../../assets/photos/shop_image_2.jpg"),
    likes: 892,
    comments: 45,
  },
  {
    id: 3,
    type: "small",
    media: require("../../../assets/photos/shop_image_3.jpg"),
    likes: 2156,
    comments: 134,
  },
  {
    id: 4,
    type: "small-reversed",
    media: require("../../../assets/photos/your_circle.jpg"),
    likes: 756,
    comments: 32,
  },
  {
    id: 5,
    type: "small-reversed",
    media: require("../../../assets/photos/stories_memories.jpg"),
    likes: 1890,
    comments: 67,
  },
  {
    id: 6,
    type: "large-reversed",
    media: require("../../../assets/photos/shop_image_1.jpg"),
    likes: 543,
    comments: 21,
  },
  {
    id: 7,
    type: "large",
    media: require("../../../assets/photos/shop_image_2.jpg"),
    likes: 1823,
    comments: 95,
  },
  {
    id: 8,
    type: "small",
    media: require("../../../assets/photos/shop_image_3.jpg"),
    likes: 934,
    comments: 41,
  },
  {
    id: 9,
    type: "small",
    media: require("../../../assets/photos/your_circle.jpg"),
    likes: 1456,
    comments: 78,
  },
];

// Calculate heights based on screen width
const ROW_PADDING = 10;
const CONTAINER_PADDING = 10;
const GAP = 6;
const totalHorizontalPadding = ROW_PADDING * 2 + CONTAINER_PADDING * 2;
const availableWidth = screenWidth - totalHorizontalPadding;
const leftWidth = (availableWidth - GAP) * 0.66;
const rightWidth = (availableWidth - GAP) * 0.34;
const rowHeight = 220;
const smallHeight = (rowHeight - GAP) / 2;

export default function Profile() {
  const theme = useAppTheme();
  const navigation = useNavigation();
  const [activeTab, setActiveTab] = useState("posts");

  const handleEditProfile = () => {
    navigation.navigate("EditProfile");
  };

  const handleSettings = () => {
    navigation.navigate("Settings");
  };

  const handleStoreCenter = () => {
    navigation.navigate("Account");
  };

  const handleMiniGames = () => {
    navigation.navigate("Games");
  };

  // Render alternating layout row
  const renderPostRow = (posts, startIndex) => {
    if (startIndex >= posts.length) return null;

    const group = [];

    // Large + 2 small
    if (posts[startIndex]?.type === "large") {
      const largeItem = posts[startIndex];
      group.push(
        <View
          key={largeItem.id}
          style={[styles.leftImageContainer, { width: leftWidth }]}
        >
          <Image
            source={largeItem.media}
            style={styles.largeImage}
            resizeMode="cover"
          />
        </View>,
      );
      group.push(
        <View
          key="right"
          style={[styles.rightImageContainer, { width: rightWidth }]}
        >
          {posts[startIndex + 1]?.type === "small" && (
            <Image
              source={posts[startIndex + 1].media}
              style={[styles.smallImage, { height: smallHeight }]}
              resizeMode="cover"
            />
          )}
          {posts[startIndex + 2]?.type === "small" && (
            <Image
              source={posts[startIndex + 2].media}
              style={[styles.smallImage, { height: smallHeight }]}
              resizeMode="cover"
            />
          )}
        </View>,
      );
      return (
        <View key={startIndex} style={styles.postsRow}>
          {group}
        </View>
      );
    }

    // 2 small + large (reversed)
    if (posts[startIndex]?.type === "small-reversed") {
      group.push(
        <View
          key="left"
          style={[styles.leftImageContainer, { width: rightWidth }]}
        >
          {posts[startIndex]?.type === "small-reversed" && (
            <Image
              source={posts[startIndex].media}
              style={[styles.smallImage, { height: smallHeight }]}
              resizeMode="cover"
            />
          )}
          {posts[startIndex + 1]?.type === "small-reversed" && (
            <Image
              source={posts[startIndex + 1].media}
              style={[styles.smallImage, { height: smallHeight }]}
              resizeMode="cover"
            />
          )}
        </View>,
      );
      if (posts[startIndex + 2]?.type === "large-reversed") {
        group.push(
          <View
            key={posts[startIndex + 2].id}
            style={[styles.rightImageContainer, { width: leftWidth }]}
          >
            <Image
              source={posts[startIndex + 2].media}
              style={styles.largeImage}
              resizeMode="cover"
            />
          </View>,
        );
      }
      return (
        <View key={startIndex} style={styles.postsRow}>
          {group}
        </View>
      );
    }

    return null;
  };

  // Process posts into rows
  const renderPostsGrid = () => {
    const rows = [];
    let index = 0;
    while (index < mockPosts.length) {
      rows.push(renderPostRow(mockPosts, index));
      if (
        mockPosts[index]?.type === "large" ||
        mockPosts[index]?.type === "small-reversed"
      ) {
        index += 3;
      } else {
        index += 1;
      }
    }
    return <View style={styles.postsContainer}>{rows}</View>;
  };

  return (
    <SafeAreaView
      edges={["top", "left", "right"]}
      style={[styles.container, { backgroundColor: theme.background }]}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerRight}>
            <TouchableOpacity
              style={[styles.headerIcon, { backgroundColor: theme.card }]}
              activeOpacity={0.75}
              onPress={handleEditProfile}
            >
              <Feather name="edit-3" size={20} color={theme.text} />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.headerIcon, { backgroundColor: theme.card }]}
              activeOpacity={0.75}
              onPress={handleSettings}
            >
              <Feather name="settings" size={20} color={theme.text} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Profile Info Section */}
        <View style={styles.profileSection}>
          <View style={styles.profileRow}>
            <Image source={mockUser.avatarSource} style={styles.avatar} />
            <View style={styles.userDetails}>
              <Text style={[styles.userName, { color: theme.text }]}>
                {mockUser.name}
              </Text>
              {mockUser.location && (
                <View style={styles.infoRow}>
                  <Text style={[styles.infoText, { color: theme.subText }]}>
                    {mockUser.location}
                  </Text>
                </View>
              )}
              {mockUser.status && (
                <Text style={[styles.status, { color: theme.text }]}>
                  {mockUser.status}
                </Text>
              )}
              {mockUser.bio && (
                <Text style={[styles.bio, { color: theme.subText }]}>
                  {mockUser.bio}
                </Text>
              )}
            </View>
          </View>
        </View>

        {/* Stats Row */}
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: theme.text }]}>
              {mockUser.stats.posts}
            </Text>
            <Text style={[styles.statLabel, { color: theme.subText }]}>
              Posts
            </Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: theme.text }]}>
              {mockUser.stats.followers}
            </Text>
            <Text style={[styles.statLabel, { color: theme.subText }]}>
              Followers
            </Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: theme.text }]}>
              {mockUser.stats.following}
            </Text>
            <Text style={[styles.statLabel, { color: theme.subText }]}>
              Following
            </Text>
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.buttonsRow}>
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: theme.card }]}
            activeOpacity={0.75}
            onPress={handleStoreCenter}
          >
            <Feather name="shopping-bag" size={18} color={theme.text} />
            <Text style={[styles.actionButtonText, { color: theme.text }]}>
              Store Center
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: theme.card }]}
            activeOpacity={0.75}
            onPress={handleMiniGames}
          >
            <Feather name="slack" size={18} color={theme.text} />
            <Text style={[styles.actionButtonText, { color: theme.text }]}>
              Mini Games
            </Text>
          </TouchableOpacity>
        </View>

        {/* Tab Row */}
        <View style={styles.tabContainer}>
          <AnimatedTabBackground
            tabs={["Posts", "Saved", "Connections"]}
            activeTab={
              activeTab === "posts"
                ? "Posts"
                : activeTab === "saved"
                  ? "Saved"
                  : "Connections"
            }
            onTabPress={(tab) => setActiveTab(tab.toLowerCase())}
            activeColor={colors.peach}
            inactiveColor={theme.card}
            containerStyle={styles.tabWrapper}
          />
        </View>

        {/* Content Grid */}
        {activeTab === "posts" && renderPostsGrid()}
        {activeTab === "saved" && (
          <View style={styles.emptyState}>
            <Feather name="bookmark" size={48} color={theme.subText} />
            <Text style={[styles.emptyText, { color: theme.subText }]}>
              Saved posts will appear here
            </Text>
          </View>
        )}
        {activeTab === "connections" && (
          <View style={styles.emptyState}>
            <Feather name="users" size={48} color={theme.subText} />
            <Text style={[styles.emptyText, { color: theme.subText }]}>
              Connections will appear here
            </Text>
          </View>
        )}

        {/* Bottom Spacing */}
        <View style={styles.bottomSpacing} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { paddingTop: spacing.sm },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.lg,
  },
  headerRight: { flexDirection: "row", gap: 12 },
  headerIcon: {
    width: 38,
    height: 38,
    borderRadius: 25,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  profileSection: { paddingHorizontal: spacing.lg, marginBottom: spacing.lg },
  profileRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.lg,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 3,
    borderColor: colors.peach,
  },
  userDetails: { flex: 1, justifyContent: "center", paddingTop: spacing.xs },
  userName: { fontSize: 22, fontWeight: "700", marginBottom: 2 },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: spacing.xs,
  },
  infoText: { fontSize: 13 },
  status: { fontSize: 14, marginBottom: spacing.sm, fontWeight: "500" },
  bio: { fontSize: 13, lineHeight: 18 },
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
    paddingHorizontal: spacing.xl,
    marginBottom: spacing.lg,
  },
  statItem: { alignItems: "center", flex: 1 },
  statValue: { fontSize: 20, fontWeight: "700" },
  statLabel: { fontSize: 12, fontWeight: "500", marginTop: spacing.xs },
  statDivider: { width: 1, height: 40, backgroundColor: "rgba(0,0,0,0.08)" },
  buttonsRow: {
    flexDirection: "row",
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  actionButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.pill,
    paddingVertical: spacing.md,
    gap: spacing.sm,
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  actionButtonText: { fontSize: 14, fontWeight: "600" },
  tabContainer: { paddingHorizontal: spacing.lg, marginBottom: spacing.lg },
  tabWrapper: { alignSelf: "flex-start" },
  postsContainer: { paddingHorizontal: 10 },
  postsRow: {
    flexDirection: "row",
    height: rowHeight,
    marginBottom: 10,
    gap: 10,
  },
  leftImageContainer: { height: rowHeight },
  rightImageContainer: { justifyContent: "space-between" },
  largeImage: { width: "100%", height: "100%", borderRadius: 16 },
  smallImage: { width: "100%", borderRadius: 16 },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: 250,
    gap: spacing.md,
  },
  emptyText: { fontSize: 14, fontWeight: "500" },
  bottomSpacing: { height: spacing.xxl },
});
