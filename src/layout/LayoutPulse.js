import React, { useState, useCallback, useMemo, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  ScrollView,
  RefreshControl,
  Animated,
  Dimensions,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather, Ionicons } from '@expo/vector-icons';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigation } from '@react-navigation/native';

import { useAppTheme } from '../theme';
import { colors, spacing } from '../theme/tokens';
import { selectPosts, selectStories, selectNotifications } from '../store';
import { PostCard } from '../components/PostCard';
import { switchTab } from '../navigation/navigationRef';
import { tabConfig } from '../navigation/tabConfig';

const { width } = Dimensions.get('window');

// Pulse Header - Activity focused
const PulseHeader = ({ onOpenSettings }) => {
  const theme = useAppTheme();
  const pulseAnim = useRef(new Animated.Value(0)).current;

  // Simulated pulse animation
  useMemo(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, [pulseAnim]);

  const unreadNotifications = useSelector((state) => state.notifications?.unreadCount ?? 0);

  return (
    <View style={[styles.pulseHeader, { backgroundColor: theme.background }]}>
      <View style={styles.headerTop}>
        <View style={styles.brandRow}>
          <Animated.View
            style={[
              styles.pulseDot,
              {
                backgroundColor: colors.peach,
                opacity: pulseAnim,
              },
            ]}
          />
          <Text style={[styles.pulseBrand, { color: theme.text }]}>Auri Pulse</Text>
        </View>
        <View style={styles.headerActions}>
          <Pressable style={[styles.pulseIconBtn, { backgroundColor: theme.card }]}>
            <Ionicons name="heart" size={22} color={theme.text} />
            {unreadNotifications > 0 && (
              <View style={[styles.pulseBadge, { backgroundColor: colors.peach }]}>
                <Text style={styles.pulseBadgeText}>
                  {unreadNotifications > 9 ? '9+' : unreadNotifications}
                </Text>
              </View>
            )}
          </Pressable>
          <Pressable style={[styles.pulseIconBtn, { backgroundColor: theme.card }]}>
            <Feather name="bar-chart-2" size={20} color={theme.text} />
          </Pressable>
        </View>
      </View>

      {/* Vibe Check Widget */}
      <View style={[styles.vibeCheck, { backgroundColor: theme.card }]}>
        <View style={styles.vibeCheckContent}>
          <Text style={[styles.vibeCheckTitle, { color: theme.text }]}>Daily Vibe Check</Text>
          <Text style={[styles.vibeCheckSub, { color: theme.subText }]}>How are you feeling?</Text>
        </View>
        <View style={styles.emojiRow}>
          {['😊', '😢', '😡', '😐', '😴'].map((emoji, i) => (
            <Pressable key={i} style={styles.emojiBtn}>
              <Text style={styles.emoji}>{emoji}</Text>
            </Pressable>
          ))}
        </View>
      </View>
    </View>
  );
};

// Pulse Stories - With reaction indicators
const PulseStories = ({ onOpenSettings }) => {
  const theme = useAppTheme();
  const navigation = useNavigation();
  const storiesState = useSelector(selectStories);

  const storyEntries = useMemo(() => {
    const byUser = storiesState?.byUser ?? {};
    return Object.values(byUser);
  }, [storiesState]);

  // Trending reactions for this section
  const trendingReactions = ['❤️', '🔥', '👏', '😂', '😍'];

  return (
    <View style={styles.pulseStories}>
      {/* Reaction Preview Bar */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.reactionBar}
      >
        {trendingReactions.map((reaction, i) => (
          <View key={i} style={[styles.reactionChip, { backgroundColor: theme.card }]}>
            <Text style={styles.reactionChipText}>{reaction}</Text>
            <Text style={[styles.reactionCount, { color: theme.subText }]}>12{i}k</Text>
          </View>
        ))}
      </ScrollView>

      {/* Stories with pulsing indicators */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.pulseStoriesScroll}
      >
        <Pressable style={styles.pulseStoryItem} onPress={onOpenSettings}>
          <View style={[styles.pulseStoryAvatar, { backgroundColor: theme.border }]}>
            <Feather name="layout" size={24} color={colors.peach} />
          </View>
          <Text style={[styles.pulseStoryName, { color: theme.text }]}>Layouts</Text>
        </Pressable>

        {storyEntries.slice(0, 10).map((story) => (
          <Pressable
            key={story.id ?? story.userId}
            style={styles.pulseStoryItem}
            onPress={() => navigation.navigate('StoriesViewer', { userId: story.userId })}
          >
            <View style={styles.pulseStoryWrapper}>
              <View style={[styles.pulseStoryAvatar, { borderColor: colors.peach }]}>
                {story.avatarUri ? (
                  <Feather name="image" size={20} color={theme.subText} />
                ) : (
                  <Feather name="user" size={20} color={theme.text} />
                )}
              </View>
              {/* Reaction indicator */}
              <View style={styles.reactionIndicator}>
                <Text style={styles.reactionEmoji}>❤️</Text>
              </View>
            </View>
            <Text style={[styles.pulseStoryName, { color: theme.text }]} numberOfLines={1}>
              {story.name?.split(' ')[0] ?? 'User'}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
};

// Pulse Post Card - With reaction preview
const PulsePostCard = ({ item, users }) => {
  const theme = useAppTheme();
  const navigation = useNavigation();
  const author = users[item.userId] ?? { name: 'Auri Friend', avatarUri: null };
  const [showReactions, setShowReactions] = useState(false);

  const quickReactions = ['❤️', '😂', '😮', '😢', '👏'];

  return (
    <View style={[styles.pulsePostCard, { backgroundColor: theme.card }]}>
      {/* Activity-style Header */}
      <View style={styles.pulsePostHeader}>
        <View style={styles.activityIndicator}>
          <View style={[styles.activityDot, { backgroundColor: colors.success }]} />
        </View>
        <Text style={[styles.activityText, { color: theme.subText }]}>
          <Text style={{ fontWeight: '600', color: theme.text }}>{author.name}</Text>
          {' '}posted 2h ago
        </Text>
        <Feather name="more-horizontal" size={18} color={theme.subText} />
      </View>

      {/* Content */}
      <View style={styles.pulseContent}>
        <Text style={[styles.pulseCaption, { color: theme.text }]} numberOfLines={4}>
          {item.caption ?? 'Shared a moment on Auri'}
        </Text>
        <View style={[styles.pulseImage, { backgroundColor: theme.border }]}>
          <Feather name="image" size={48} color={theme.subText} />
        </View>
      </View>

      {/* Reaction Preview Bar */}
      {showReactions && (
        <View style={styles.quickReactions}>
          {quickReactions.map((reaction, i) => (
            <Pressable key={i} style={styles.quickReaction}>
              <Text style={styles.quickReactionEmoji}>{reaction}</Text>
            </Pressable>
          ))}
        </View>
      )}

      {/* Action Bar */}
      <View style={styles.pulseActions}>
        <View style={styles.pulseActionLeft}>
          <Pressable
            style={styles.pulseAction}
            onPress={() => setShowReactions(!showReactions)}
          >
            <Text style={styles.actionEmoji}>❤️</Text>
            <Text style={[styles.pulseActionText, { color: theme.text }]}>12.5k</Text>
          </Pressable>
          <Pressable style={styles.pulseAction} onPress={() => {}}>
            <Feather name="message-circle" size={20} color={theme.text} />
            <Text style={[styles.pulseActionText, { color: theme.text }]}>342</Text>
          </Pressable>
          <Pressable style={styles.pulseAction}>
            <Feather name="send" size={20} color={theme.text} />
          </Pressable>
        </View>
        <View style={styles.pulseActionRight}>
          <View style={styles.miniAvatars}>
            {[1, 2, 3].map((i) => (
              <View key={i} style={[styles.miniAvatar, { backgroundColor: theme.border }]} />
            ))}
          </View>
        </View>
      </View>
    </View>
  );
};

// Pulse Feed
const PulseFeed = ({ onOpenSettings }) => {
  const theme = useAppTheme();
  const navigation = useNavigation();
  const dispatch = useDispatch();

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
    setTimeout(() => setRefreshing(false), 1000);
  }, []);

  const renderPost = useCallback(({ item }) => (
    <PulsePostCard item={item} users={users} />
  ), [users]);

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <PulseHeader onOpenSettings={onOpenSettings} />
      <PulseStories onOpenSettings={onOpenSettings} />

      <FlatList
        data={posts}
        keyExtractor={(item, index) => `${item.id}-${index}`}
        renderItem={renderPost}
        contentContainerStyle={styles.pulseFeedContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.peach}
          />
        }
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyPulse}>
            <Feather name="activity" size={48} color={theme.subText} />
            <Text style={[styles.emptyTextPulse, { color: theme.text }]}>No activity yet</Text>
            <Text style={[styles.emptySubPulse, { color: theme.subText }]}>
              Posts from friends will appear here
            </Text>
          </View>
        }
      />

      {/* Quick Action FAB */}
      <Pressable
        style={[styles.pulseFab, { backgroundColor: colors.peach }]}
        onPress={() => navigation.navigate('CreateModal')}
      >
        <Feather name="zap" size={24} color="white" />
      </Pressable>
    </View>
  );
};



// Main Pulse Layout Component
export const LayoutPulse = ({ onOpenSettings }) => {
  const theme = useAppTheme();

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <PulseFeed onOpenSettings={onOpenSettings} />
    </View>
  );
};

const styles = StyleSheet.create({
  // Pulse Header
  pulseHeader: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  pulseDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  pulseBrand: {
    fontSize: 22,
    fontWeight: '700',
  },
  headerActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  pulseIconBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  pulseBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  pulseBadgeText: {
    color: 'white',
    fontSize: 10,
    fontWeight: '700',
  },

  // Vibe Check Widget
  vibeCheck: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    borderRadius: 16,
    marginBottom: spacing.sm,
  },
  vibeCheckContent: {
    gap: 4,
  },
  vibeCheckTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  vibeCheckSub: {
    fontSize: 12,
  },
  emojiRow: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  emojiBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: {
    fontSize: 20,
  },

  // Pulse Stories
  pulseStories: {
    marginBottom: spacing.sm,
  },
  reactionBar: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    gap: spacing.xs,
  },
  reactionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 20,
    gap: 4,
  },
  reactionChipText: {
    fontSize: 16,
  },
  reactionCount: {
    fontSize: 10,
    fontWeight: '500',
  },
  pulseStoriesScroll: {
    paddingHorizontal: spacing.md,
    gap: spacing.md,
  },
  pulseStoryItem: {
    alignItems: 'center',
    width: 68,
  },
  pulseStoryWrapper: {
    position: 'relative',
    marginBottom: 4,
  },
  pulseStoryAvatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reactionIndicator: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'white',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'white',
  },
  reactionEmoji: {
    fontSize: 12,
  },
  pulseStoryName: {
    fontSize: 11,
    textAlign: 'center',
  },

  // Pulse Post Card
  pulsePostCard: {
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
    borderRadius: 16,
    overflow: 'hidden',
  },
  pulsePostHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.sm,
    gap: spacing.sm,
  },
  activityIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  activityDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  activityText: {
    flex: 1,
    fontSize: 12,
  },
  pulseContent: {
    paddingHorizontal: spacing.sm,
  },
  pulseCaption: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: spacing.sm,
  },
  pulseImage: {
    height: 220,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickReactions: {
    flexDirection: 'row',
    justifyContent: 'center',
    padding: spacing.sm,
    gap: spacing.sm,
  },
  quickReaction: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.05)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickReactionEmoji: {
    fontSize: 20,
  },
  pulseActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(0,0,0,0.05)',
  },
  pulseActionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  pulseAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  actionEmoji: {
    fontSize: 16,
  },
  pulseActionText: {
    fontSize: 13,
    fontWeight: '500',
  },
  pulseActionRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  miniAvatars: {
    flexDirection: 'row',
    marginRight: spacing.xs,
  },
  miniAvatar: {
    width: 24,
    height: 24,
    borderRadius: 12,
    marginLeft: -8,
    borderWidth: 2,
    borderColor: 'white',
  },

  // Pulse Feed
  pulseFeedContent: {
    paddingBottom: spacing.xxl * 2,
  },
  emptyPulse: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xxl * 2,
    gap: spacing.md,
  },
  emptyTextPulse: {
    fontSize: 18,
    fontWeight: '600',
  },
  emptySubPulse: {
    fontSize: 14,
    textAlign: 'center',
  },

  // Pulse FAB
  pulseFab: {
    position: 'absolute',
    right: spacing.lg,
    bottom: 180,
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },

  // Pulse Tab Bar
  pulseTabBar: {
    flexDirection: 'row',
    height: 60,
    paddingBottom: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(0,0,0,0.05)',
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
  pulseTabBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
});

export default LayoutPulse;

