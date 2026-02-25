import React, { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  FlatList,
  Animated,
  Dimensions,
  Alert,
  StatusBar,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useAppTheme } from "../../theme";
import {
  colors,
  shadows,
  spacing,
  radii,
  gradients,
  typography,
} from "../../theme/tokens";
import AnimatedTabBackground from "../../components/AnimatedTabBackground";

const { width: screenWidth } = Dimensions.get("window");
const MEDIA_HEIGHT = Math.round(screenWidth * 1.1);

// Mock data
const mockStories = [
  {
    id: 0,
    username: "Your Story",
    avatarSource: require("../../../assets/photos/shop_image_1.jpg"),
    isOwn: true,
  },
  {
    id: 1,
    username: "sophia_arts",
    avatarSource: require("../../../assets/photos/shop_image_1.jpg"),
  },
  {
    id: 2,
    username: "travel_mike",
    avatarSource: require("../../../assets/photos/shop_image_2.jpg"),
  },
  {
    id: 3,
    username: "foodie_jen",
    avatarSource: require("../../../assets/photos/shop_image_3.jpg"),
  },
];

const mockPosts = [
  {
    id: 1,
    user: {
      name: "Sophia Williams",
      username: "@sophia_arts",
      avatarSource: require("../../../assets/photos/shop_image_1.jpg"),
    },
    timestamp: "2h ago",
    media: [require("../../../assets/photos/shop_image_2.jpg")],
    caption:
      "Sunset vibes captured perfectly. The golden hour always brings out the best colors.",
    hashtags: ["beautiful", "nature"],
    likes: 1243,
    comments: 89,
  },
  {
    id: 2,
    user: {
      name: "Mike Chen",
      username: "@travel_mike",
      avatarSource: require("../../../assets/photos/shop_image_1.jpg"),
    },
    timestamp: "5h ago",
    media: [require("../../../assets/photos/your_circle.jpg")],
    caption:
      "Morning coffee with a view. Nothing beats starting your day surrounded by nature.",
    hashtags: ["adventure", "coffee"],
    likes: 892,
    comments: 45,
  },
  {
    id: 3,
    user: {
      name: "Jennifer Park",
      username: "@foodie_jen",
      avatarSource: require("../../../assets/photos/shop_image_1.jpg"),
    },
    timestamp: "8h ago",
    media: [require("../../../assets/photos/shop_image_3.jpg")],
    caption:
      "Made this delicious pasta from scratch. Homemade always tastes better!",
    hashtags: ["food", "cooking"],
    likes: 2156,
    comments: 134,
  },
];

export default function Home() {
  const theme = useAppTheme();
  const [activeTab, setActiveTab] = useState("feeds");
  const scrollY = useRef(new Animated.Value(0)).current;
  const [likedPosts, setLikedPosts] = useState({});
  const [bookmarkedPosts, setBookmarkedPosts] = useState({});

  const headerOpacity = scrollY.interpolate({
    inputRange: [0, 120],
    outputRange: [0, 1],
    extrapolate: "clamp",
  });

  const handleLike = (postId) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setLikedPosts((prev) => ({
      ...prev,
      [postId]: !prev[postId],
    }));
  };

  const handleBookmark = (postId) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setBookmarkedPosts((prev) => ({
      ...prev,
      [postId]: !prev[postId],
    }));
  };

  return (
    <SafeAreaView
      edges={["top", "left", "right"]}
      style={[styles.container, { backgroundColor: theme.background }]}
    >
      <StatusBar
        barStyle={theme.statusBar === "dark" ? "dark-content" : "light-content"}
      />

      <Animated.ScrollView
        style={{ flex: 1 }}
        showsVerticalScrollIndicator={false}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: true },
        )}
        scrollEventThrottle={16}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Header */}
        <View style={styles.headerRow}>
          <Text style={[styles.wordmark, { color: theme.text }]}>Premium</Text>
          <View style={styles.headerRight}>
            <TouchableOpacity
              style={[styles.headerIcon, { backgroundColor: theme.card }]}
              activeOpacity={0.75}
            >
              <Feather name="bell" size={20} color={theme.text} />
              <View style={styles.notificationDot} />
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.headerIcon, { backgroundColor: theme.card }]}
              activeOpacity={0.75}
            >
              <Feather name="message-circle" size={20} color={theme.text} />
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.headerIcon, { backgroundColor: theme.card }]}
              activeOpacity={0.75}
            >
              <Feather name="shopping-bag" size={20} color={theme.text} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Stories Section - Facebook Style */}
        <View style={styles.storiesSection}>
          <Text style={[styles.storymark, { color: theme.text }]}>Stories</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.storiesScroll}
          >
            {mockStories.map((story) => (
              <TouchableOpacity
                key={story.id}
                activeOpacity={0.85}
                style={styles.storyCard}
              >
                <Image
                  source={story.avatarSource}
                  style={styles.storyBackground}
                />

                {/* Gradient overlay */}
                <LinearGradient
                  colors={["transparent", "rgba(0,0,0,0.65)"]}
                  style={styles.storyGradient}
                />

                {/* Your story badge */}
                {story.isOwn && (
                  <View style={styles.addStoryBadge}>
                    <Feather name="plus" size={14} color="#fff" />
                  </View>
                )}

                {/* Username */}
                <Text style={styles.storyName} numberOfLines={1}>
                  {story.username}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        <View style={styles.feedDivider} />

        {/* Animated Tab Toggle */}
        <View style={styles.tabContainer}>
          <AnimatedTabBackground
            tabs={["Feeds", "Moments"]}
            activeTab={activeTab === "feeds" ? "Feeds" : "Moments"}
            onTabPress={(tab) => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setActiveTab(tab.toLowerCase());
            }}
            activeColor={colors.peach}
            inactiveColor={theme.card}
            containerStyle={styles.tabWrapper}
          />
        </View>

        {/* Feed Cards */}
        {activeTab === "feeds" &&
          mockPosts.map((post) => (
            <View key={post.id} style={styles.feedCard}>
              {/* Header */}
              <View style={styles.cardHeader}>
                <Image source={post.user.avatarSource} style={styles.avatar} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>{post.user.name}</Text>
                  <Text style={styles.username}>{post.user.username}</Text>
                </View>
                <Feather name="more-horizontal" size={18} color="#6B7280" />
              </View>

              {/* Image */}
              <Image source={post.media[0]} style={styles.cardImage} />

              {/* Actions */}
              <View style={styles.actions}>
                <View style={styles.actionItem}>
                  <Feather name="heart" size={20} color="#111827" />
                  <Text style={styles.statsText}>{post.likes}</Text>
                </View>
                <View style={styles.actionItem}>
                  <Feather name="message-circle" size={20} color="#111827" />
                  <Text style={styles.statsText}>{post.comments}</Text>
                </View>
                <Feather name="share-2" size={20} color="#111827" />
              </View>

              {/* Caption */}
              <View style={styles.caption}>
                <Text style={styles.statsText}>{post.caption}</Text>
                <View style={styles.hashtagsContainer}>
                  {post.hashtags.map((tag, index) => (
                    <Text key={index} style={styles.hashtag}>
                      #{tag}{" "}
                    </Text>
                  ))}
                </View>
              </View>
            </View>
          ))}

        {/* Bottom Spacing */}
        <View style={styles.bottomSpacing} />
      </Animated.ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.lg,
    gap: spacing.xl,
    paddingHorizontal: spacing.lg,
  },
  wordmark: {
    fontSize: 26,
    fontWeight: "700",
    letterSpacing: 1,
  },
  headerRight: {
    flexDirection: "row",
    gap: 12,
  },

  headerIcon: {
    width: 38,
    height: 38,
    borderRadius: 25,
    alignItems: "center",
    justifyContent: "center",

    // soft lift
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },

  notificationDot: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#EF4444",
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.1)",
  },
  scrollContent: {
    paddingTop: 0,
  },
  storiesSection: {
    marginBottom: spacing.md,
  },
  storymark: {
    fontSize: 20,
    fontWeight: "600",
    letterSpacing: 0.5,
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  storiesScroll: {
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
  },

  storyCard: {
    width: 96,
    height: 150,
    borderRadius: 16,
    marginRight: 12,
    overflow: "hidden",

    // Soft shadow
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },

  storyBackground: {
    width: "100%",
    height: "100%",
  },

  storyGradient: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: "55%",
  },

  storyName: {
    position: "absolute",
    bottom: 10,
    left: 8,
    right: 8,
    fontSize: 12,
    fontWeight: "600",
    color: "#FFFFFF",
  },

  addStoryBadge: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#FF8A65",
    alignItems: "center",
    justifyContent: "center",
  },
  feedDivider: {
    height: 1,
    backgroundColor: "silver",
    marginHorizontal: spacing.lg,
    marginBottom: spacing.sm,
  },
  tabContainer: {
    marginTop: spacing.sm,
    marginBottom: spacing.lg,
    paddingHorizontal: spacing.lg,
  },
  tabWrapper: {
    alignSelf: "flex-start",
  },
  tabBackground: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "transparent",
    borderRadius: 20,
    padding: 4,
  },
  feedCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    marginHorizontal: 16,
    marginBottom: 20,
    paddingVertical: 14,

    // iOS shadow
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },

    // Android shadow
    elevation: 6,
  },

  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    marginBottom: 10,
    gap: 10,
  },

  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
  },

  name: {
    fontSize: 15,
    fontWeight: "600",
    color: "#111827",
  },

  username: {
    fontSize: 13,
    color: "#6B7280",
  },

  cardImage: {
    width: "100%",
    height: 300,
    borderRadius: 14,
  },

  actions: {
    flexDirection: "row",
    gap: 22,
    paddingHorizontal: 16,
    paddingTop: 12,
  },

  actionItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },

  caption: {
    paddingHorizontal: 16,
    paddingTop: 6,
  },

  hashtagsContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginTop: 6,
    gap: 6,
  },

  hashtag: {
    fontSize: 13,
    color: "#6B7280",
  },

  statsText: {
    fontSize: 13,
    color: "#6B7280",
  },
});
