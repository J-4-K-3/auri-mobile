import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Image,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  Animated,
  ActivityIndicator,
  Pressable,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useNavigation } from "@react-navigation/native";
import { useDispatch } from "react-redux";
import {
  colors,
  spacing,
  radii,
  typography,
  shadows,
} from "../../theme/tokens";
import { useAppTheme } from "../../theme";
import { searchUsers } from "../../lib/usersApi";
import { upsertUser } from "../../store/slices/usersSlice";

const { width } = Dimensions.get("window");
const DEFAULT_AVATAR = require("../../../assets/photos/blank_profile.png");

const exploreCategories = [
  { id: "1", title: "Bedroom", image: "https://picsum.photos/200/200?1", icon: "home" },
  { id: "2", title: "Campers", image: "https://picsum.photos/200/200?2", icon: "truck" },
  { id: "3", title: "Cars", image: "https://picsum.photos/200/200?3", icon: "car" },
  { id: "4", title: "Comic Books", image: "https://picsum.photos/200/200?4", icon: "book" },
  { id: "5", title: "Desserts", image: "https://picsum.photos/200/200?5", icon: "coffee" },
  { id: "6", title: "Funny Animals", image: "https://picsum.photos/200/200?6", icon: "smile" },
  { id: "7", title: "Quotes", image: "https://picsum.photos/200/200?7", icon: "type" },
  { id: "8", title: "Living Room", image: "https://picsum.photos/200/200?8", icon: "grid" },
  { id: "9", title: "Tattoos", image: "https://picsum.photos/200/200?9", icon: "star" },
];

const curatedTopics = [
  { id: "10", title: "Nature", image: "https://picsum.photos/300/200?10" },
  { id: "11", title: "Architecture", image: "https://picsum.photos/300/200?11" },
  { id: "12", title: "Street Art", image: "https://picsum.photos/300/200?12" },
];

export default function ExploreScreen() {
  const navigation = useNavigation();
  const dispatch = useDispatch();
  const theme = useAppTheme();

  const [query, setQuery] = useState("");
  const [userResults, setUserResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchError, setSearchError] = useState(null);
  const [searchHistory, setSearchHistory] = useState([]);
  const fadeAnim = useState(new Animated.Value(0))[0];
  const lastRequestRef = useRef(0);

  useEffect(() => {
    const trimmed = query.trim();

    if (!trimmed) {
      setLoading(false);
      setUserResults([]);
      setSearchError(null);
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 150,
        useNativeDriver: true,
      }).start();
      return;
    }

    setLoading(true);
    setSearchError(null);
    const requestId = Date.now();
    lastRequestRef.current = requestId;

    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 200,
      useNativeDriver: true,
    }).start();

    const timeout = setTimeout(async () => {
      try {
        const matches = await searchUsers(trimmed, { limit: 8 });
        if (lastRequestRef.current !== requestId) {
          return;
        }
        setUserResults(matches);
        matches.forEach((user) => {
          if (user?.id) {
            dispatch(upsertUser(user));
          }
        });
        setLoading(false);
      } catch (error) {
        if (lastRequestRef.current !== requestId) {
          return;
        }
        console.warn("User search failed", error);
        setSearchError("Unable to search right now.");
        setUserResults([]);
        setLoading(false);
      }
    }, 300);

    return () => clearTimeout(timeout);
  }, [dispatch, fadeAnim, query]);

  const handleUserPress = useCallback(
    (user) => {
      if (!user?.id) {
        return;
      }
      const trimmedQuery = query.trim();
      if (trimmedQuery && !searchHistory.includes(trimmedQuery)) {
        setSearchHistory(prev => [trimmedQuery, ...prev.slice(0, 9)]);
      }
      setQuery("");
      setUserResults([]);
      navigation.navigate("UserProfile", { userId: user.id });
    },
    [navigation, query, searchHistory]
  );

  const handleBackPress = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    }
  }, [navigation]);

  const handleHistoryPress = useCallback((historyQuery) => {
    setQuery(historyQuery);
  }, []);

  const renderCategory = useCallback(({ item }) => (
    <TouchableOpacity
      activeOpacity={0.9}
      style={styles.cardWrapper}
      onPress={() => navigation.navigate("Explore", { topic: item.title })}
    >
      <Image source={{ uri: item.image }} style={styles.cardImage} />
      <LinearGradient
        colors={["rgba(0,0,0,0.4)", "rgba(0,0,0,0.8)"]}
        style={styles.overlay}
      >
        <Feather name={item.icon} size={14} color={colors.white} />
        <Text style={styles.cardTitle}>{item.title}</Text>
      </LinearGradient>
    </TouchableOpacity>
  ), [navigation]);

  const renderCurated = useCallback(({ item }) => (
    <TouchableOpacity
      activeOpacity={0.9}
      style={styles.curatedCard}
      onPress={() => navigation.navigate("Explore", { topic: item.title })}
    >
      <Image source={{ uri: item.image }} style={styles.curatedImage} />
      <LinearGradient
        colors={["rgba(0,0,0,0.3)", "rgba(0,0,0,0.7)"]}
        style={styles.curatedOverlay}
      >
        <Text style={styles.curatedTitle}>{item.title}</Text>
      </LinearGradient>
    </TouchableOpacity>
  ), [navigation]);

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[styles.container, { backgroundColor: theme.background }]}
    >
      <View style={[styles.header, { backgroundColor: theme.background }]}>
        <View style={styles.headerRow}>
          <Pressable
            onPress={handleBackPress}
            hitSlop={8}
            style={[styles.backButton, { borderColor: theme.border }]}
          >
            <Feather name="arrow-left" size={18} color={theme.text} />
          </Pressable>
          <Text style={[styles.headerTitle, { color: theme.text }]}>Search</Text>
          <View style={{ width: 32 }} />
        </View>
        <View
          style={[
            styles.searchBar,
            {
              backgroundColor: theme.card,
              borderColor: theme.border,
              borderWidth: StyleSheet.hairlineWidth,
            },
          ]}
        >
          <Feather name="search" size={18} color={theme.subText} />
          <TextInput
            style={[styles.searchInput, { color: theme.text }]}
            placeholder="Search Auri..."
            placeholderTextColor={theme.subText}
            value={query}
            onChangeText={setQuery}
            autoCorrect={false}
            autoCapitalize="none"
          />
        </View>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: spacing.xxl, padding: spacing.md }}>
        {query.trim().length > 0 ? (
          <>
            {loading ? (
              <View style={styles.searchSection}>
                <ActivityIndicator size="small" color={theme.subText} />
                <Text style={[styles.searchText, { color: theme.subText }]}>
                  Searching Auri...
                </Text>
              </View>
            ) : searchError ? (
              <View style={styles.searchSection}>
                <Feather name="alert-triangle" size={16} color={theme.subText} />
                <Text style={[styles.searchText, { color: theme.subText }]}>
                  {searchError}
                </Text>
              </View>
            ) : userResults.length ? (
              userResults.map((user) => {
                const getAvatarSource = (avatar) => {
                  if (typeof avatar === "string" && avatar.length > 0) {
                    return { uri: avatar };
                  }
                  return DEFAULT_AVATAR;
                };
                return (
                  <TouchableOpacity
                    key={user.id}
                    style={[styles.searchItem, { backgroundColor: theme.card }]}
                    onPress={() => handleUserPress(user)}
                  >
                    <Image
                      source={getAvatarSource(user.avatarUri)}
                      style={[styles.searchAvatar, { backgroundColor: theme.border }]}
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.searchTitle, { color: theme.text }]}>
                        {user.name ?? "Auri Friend"}
                      </Text>
                      {user.location ? (
                        <Text style={[styles.searchSubtitle, { color: theme.subText }]}>
                          {user.location}
                        </Text>
                      ) : null}
                    </View>
                    <Feather name="chevron-right" size={16} color={theme.subText} />
                  </TouchableOpacity>
                );
              })
            ) : (
              <View style={styles.searchSection}>
                <Feather name="search" size={16} color={theme.subText} />
                <Text style={[styles.searchText, { color: theme.subText }]}>
                  No users found for "{query}"
                </Text>
              </View>
            )}
          </>
        ) : searchHistory.length > 0 ? (
          <>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>Recent Searches</Text>
            {searchHistory.map((historyQuery, index) => (
              <TouchableOpacity
                key={index}
                style={[styles.historyItem, { backgroundColor: theme.card }]}
                onPress={() => handleHistoryPress(historyQuery)}
              >
                <Feather name="clock" size={16} color={theme.subText} />
                <Text style={[styles.historyText, { color: theme.text }]}>
                  {historyQuery}
                </Text>
              </TouchableOpacity>
            ))}
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.slate900 },
  header: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.md,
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
    fontSize: 18,
    fontWeight: "700",
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.slate800,
    borderRadius: 30,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  searchInput: {
    flex: 1,
    marginLeft: spacing.sm,
    color: colors.white,
    fontSize: 15,
  },
  suggestionsPopup: {
    position: "absolute",
    top: 50,
    left: spacing.md,
    right: spacing.md,
    backgroundColor: colors.slate800,
    borderRadius: radii.input,
    paddingVertical: spacing.xs,
    ...shadows.ios,
    zIndex: 99,
  },
  suggestionItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  suggestionText: {
    color: colors.slate100,
    fontSize: 14,
  },
  suggestionAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.slate700,
  },
  suggestionTitle: {
    color: colors.white,
    fontWeight: "600",
    fontSize: 14,
  },
  suggestionSubtitle: {
    color: colors.slate100,
    fontSize: 12,
    marginTop: 2,
  },
  sectionTitle: {
    color: colors.white,
    fontSize: 20,
    fontWeight: "700",
    marginHorizontal: spacing.md,
    marginTop: spacing.lg,
    marginBottom: spacing.md,
  },
  grid: { paddingHorizontal: spacing.sm },
  cardWrapper: {
    flex: 1 / 3,
    margin: spacing.sm,
    borderRadius: radii.card,
    overflow: "hidden",
    ...shadows.android,
  },
  cardImage: {
    width: (width - spacing.lg * 2) / 3,
    height: (width - spacing.lg * 2) / 3,
  },
  overlay: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    padding: spacing.sm,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  cardTitle: { color: colors.white, fontWeight: "600", fontSize: 12 },
  curatedCard: {
    width: 200,
    height: 120,
    marginRight: spacing.md,
    borderRadius: radii.card,
    overflow: "hidden",
  },
  curatedImage: { width: "100%", height: "100%" },
  curatedOverlay: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    padding: spacing.sm,
  },
  curatedTitle: {
    color: colors.white,
    fontWeight: "600",
    fontSize: 14,
  },
  searchSection: {
    flexDirection: "row",
    alignSelf: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginTop: spacing.md,
  },
  searchText: {
    color: colors.slate100,
    fontSize: 14,
  },
  searchItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  searchAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.slate700,
  },
  searchTitle: {
    color: colors.white,
    fontWeight: "600",
    fontSize: 14,
  },
  searchSubtitle: {
    color: colors.slate100,
    fontSize: 12,
    marginTop: 2,
  },
  historyItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  historyText: {
    color: colors.white,
    fontSize: 14,
  },
});
