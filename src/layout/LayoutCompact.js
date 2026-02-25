import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  ScrollView,
  RefreshControl,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigation } from '@react-navigation/native';

import { useAppTheme } from '../theme';
import { colors, spacing } from '../theme/tokens';
import { selectPosts, selectStories } from '../store';
import { PostCard } from '../components/PostCard';
import { switchTab } from '../navigation/navigationRef';
import { tabConfig } from '../navigation/tabConfig';

// Compact Header - Minimal
const CompactHeader = ({ onOpenSettings }) => {
  const theme = useAppTheme();
  const navigation = useNavigation();

  return (
    <View style={[styles.compactHeader, { backgroundColor: theme.background }]}>
      <View style={styles.headerLeft}>
        <Text style={[styles.compactBrand, { color: theme.text }]}>A</Text>
      </View>
      <View style={styles.headerCenter}>
        <Pressable style={[styles.compactSearch, { backgroundColor: theme.card }]}>
          <Feather name="search" size={16} color={theme.subText} />
          <Text style={[styles.searchPlaceholder, { color: theme.subText }]}>Search</Text>
        </Pressable>
      </View>
      <View style={styles.headerRight}>
        <Pressable
          style={[styles.iconBtn, { backgroundColor: theme.card }]}
          onPress={onOpenSettings}
        >
          <Feather name="layout" size={18} color={theme.text} />
        </Pressable>
      </View>
    </View>
  );
};

// Compact Stories - Dense horizontal strip
const CompactStories = ({ onOpenSettings }) => {
  const theme = useAppTheme();
  const navigation = useNavigation();
  const storiesState = useSelector(selectStories);
  const currentUserId = useSelector((state) => state.auth.userId);

  const storyEntries = useMemo(() => {
    const byUser = storiesState?.byUser ?? {};
    return Object.values(byUser);
  }, [storiesState]);

  return (
    <View style={styles.compactStories}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.denseStoriesScroll}
        style={styles.storiesScrollContainer}
      >
        {/* Add Story - Dense */}
        <Pressable
          style={styles.denseStoryItem}
          onPress={() => navigation.navigate('CreateModal')}
        >
          <View style={[styles.denseAvatar, styles.addStoryDense, { backgroundColor: theme.border }]}>
            <Feather name="plus" size={20} color={colors.peach} />
          </View>
          <Text style={[styles.denseStoryName, { color: theme.text }]} numberOfLines={1}>
            New
          </Text>
        </Pressable>

        {/* User Stories - Compact */}
        {storyEntries.slice(0, 12).map((story) => (
          <Pressable
            key={story.id ?? story.userId}
            style={styles.denseStoryItem}
            onPress={() => navigation.navigate('StoriesViewer', { userId: story.userId })}
          >
            <View style={[styles.denseAvatar, { backgroundColor: theme.border }]}>
              {story.avatarUri ? (
                <Feather name="image" size={18} color={theme.subText} />
              ) : (
                <Feather name="user" size={18} color={theme.text} />
              )}
              {story.userId === currentUserId && (
                <View style={[styles.miniPlus, { backgroundColor: colors.peach }]}>
                  <Feather name="plus" size={8} color="white" />
                </View>
              )}
            </View>
            <Text style={[styles.denseStoryName, { color: theme.text }]} numberOfLines={1}>
              {story.name?.split(' ')[0] ?? 'U'}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
};

// Compact Post Card - Tight spacing
const CompactPostCard = ({ item, users }) => {
  const theme = useAppTheme();
  const navigation = useNavigation();
  const author = users[item.userId] ?? { name: 'User', avatarUri: null };

  return (
    <View style={styles.compactPostCard}>
      {/* Ultra-compact Header */}
      <View style={styles.compactPostHeader}>
        <View style={styles.miniAuthor}>
          <View style={[styles.tinyAvatar, { backgroundColor: theme.border }]}>
            <Feather name="user" size={12} color={theme.text} />
          </View>
          <View>
            <Text style={[styles.miniAuthorName, { color: theme.text }]}>
              {author.name}
            </Text>
            <Text style={[styles.miniTimestamp, { color: theme.subText }]}>
              2h
            </Text>
          </View>
        </View>
        <Feather name="more-horizontal" size={16} color={theme.subText} />
      </View>

      {/* Content */}
      <View style={styles.compactContent}>
        <Text style={[styles.compactCaption, { color: theme.text }]} numberOfLines={3}>
          {item.caption ?? 'Shared a moment'}
        </Text>
        <View style={[styles.compactImage, { backgroundColor: theme.border }]}>
          <Feather name="image" size={32} color={theme.subText} />
        </View>
      </View>

      {/* Ultra-compact Actions */}
      <View style={styles.compactActions}>
        <View style={styles.actionRow}>
          <Pressable style={styles.compactAction}>
            <Feather name="heart" size={16} color={theme.text} />
            <Text style={[styles.actionCount, { color: theme.text }]}>12</Text>
          </Pressable>
          <Pressable
            style={styles.compactAction}
            onPress={() => navigation.navigate('Comments', { postId: item.id })}
          >
            <Feather name="message-circle" size={16} color={theme.text} />
            <Text style={[styles.actionCount, { color: theme.text }]}>3</Text>
          </Pressable>
          <Pressable style={styles.compactAction}>
            <Feather name="send" size={16} color={theme.text} />
          </Pressable>
        </View>
        <Pressable>
          <Feather name="bookmark" size={16} color={theme.text} />
        </Pressable>
      </View>
    </View>
  );
};

// Compact Feed - No gaps, dense
const CompactFeed = ({ onOpenSettings }) => {
  const theme = useAppTheme();
  const navigation = useNavigation();
  const dispatch = useDispatch();
  const insets = useSafeAreaInsets();

  const postsState = useSelector(selectPosts);
  const users = useSelector((state) => state.users.byId);
  const [refreshing, setRefreshing] = useState(false);

  const posts = useMemo(() => {
    return postsState.allIds
      .map((id) => postsState.byId[id])
      .filter((post) => Boolean(post));
  }, [postsState.allIds, postsState.byId]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 500);
  }, []);

  const renderPost = useCallback(({ item }) => (
    <CompactPostCard item={item} users={users} />
  ), [users]);

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <CompactHeader onOpenSettings={onOpenSettings} />
      <CompactStories onOpenSettings={onOpenSettings} />

      <FlatList
        data={posts}
        keyExtractor={(item, index) => `${item.id}-${index}`}
        renderItem={renderPost}
        contentContainerStyle={styles.compactFeedContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.peach}
          />
        }
        showsVerticalScrollIndicator={false}
        ItemSeparatorComponent={() => null}
        ListEmptyComponent={
          <View style={styles.emptyCompact}>
            <Feather name="inbox" size={32} color={theme.subText} />
            <Text style={[styles.emptyTextCompact, { color: theme.text }]}>No posts</Text>
          </View>
        }
      />

      {/* Inline Create FAB */}
      <Pressable
        style={[
          styles.inlineFab,
          {
            bottom: insets.bottom + spacing.lg,
            backgroundColor: colors.peach,
          },
        ]}
        onPress={() => navigation.navigate('CreateModal')}
      >
        <Feather name="plus" size={24} color="white" />
      </Pressable>
    </View>
  );
};



// Main Compact Layout Component
export const LayoutCompact = ({ onOpenSettings }) => {
  const theme = useAppTheme();

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <CompactFeed onOpenSettings={onOpenSettings} />
    </View>
  );
};

const styles = StyleSheet.create({
  // Compact Header
  compactHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.xs,
    paddingVertical: spacing.xs,
    height: 52,
  },
  headerLeft: {
    width: 36,
  },
  headerCenter: {
    flex: 1,
    paddingHorizontal: spacing.sm,
  },
  headerRight: {
    width: 36,
  },
  compactBrand: {
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: -1,
  },
  compactSearch: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 8,
    gap: spacing.xs,
  },
  searchPlaceholder: {
    fontSize: 13,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Compact Stories
  compactStories: {
    paddingVertical: spacing.xs,
  },
  storiesScrollContainer: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(0,0,0,0.05)',
  },
  denseStoriesScroll: {
    paddingHorizontal: spacing.xs,
    gap: spacing.xs,
  },
  denseStoryItem: {
    alignItems: 'center',
    width: 56,
  },
  denseAvatar: {
    width: 48,
    height: 48,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addStoryDense: {
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.peach,
    borderStyle: 'dashed',
  },
  miniPlus: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'white',
  },
  denseStoryName: {
    fontSize: 10,
    marginTop: 2,
    textAlign: 'center',
  },

  // Compact Post Card
  compactPostCard: {
    paddingVertical: spacing.xs,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(0,0,0,0.05)',
  },
  compactPostHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  miniAuthor: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  tinyAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniAuthorName: {
    fontSize: 12,
    fontWeight: '600',
  },
  miniTimestamp: {
    fontSize: 10,
  },
  compactContent: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  compactCaption: {
    fontSize: 12,
    lineHeight: 16,
    marginBottom: spacing.xs,
  },
  compactImage: {
    height: 200,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compactActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  actionRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  compactAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    padding: 4,
  },
  actionCount: {
    fontSize: 11,
    fontWeight: '500',
  },

  // Compact Feed
  compactFeedContent: {
    paddingBottom: spacing.xxl * 2,
  },
  emptyCompact: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xxl * 2,
    gap: spacing.sm,
  },
  emptyTextCompact: {
    fontSize: 14,
    fontWeight: '500',
  },

  // Inline FAB
  inlineFab: {
    position: 'absolute',
    right: spacing.lg,
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },

  // Compact Tab Bar
  compactTabBar: {
    flexDirection: 'row',
    height: 52,
    paddingBottom: spacing.xs,
    borderTopWidth: StyleSheet.hairlineWidth,
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
  compactTabBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default LayoutCompact;

