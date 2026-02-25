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
  Modal,
  TouchableWithoutFeedback,
  Dimensions,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather, Ionicons } from '@expo/vector-icons';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigation } from '@react-navigation/native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { PanGestureHandler, State } from 'react-native-gesture-handler';

import { useAppTheme } from '../theme';
import { colors, spacing } from '../theme/tokens';
import { selectPosts, selectStories } from '../store';
import { PostCard } from '../components/PostCard';
import { switchTab } from '../navigation/navigationRef';
import { tabConfig } from '../navigation/tabConfig';

const { width, height } = Dimensions.get('window');

// Canvas Configuration State
const CANVAS_CONFIG = {
  storiesStyle: 'circle', // circle, square, hidden
  feedStyle: 'clean', // clean, card, masonry
  fabType: 'create', // create, search, chat, hidden
  tabBarVisible: true,
  headerStyle: 'brand', // brand, minimal, hidden
};

// Available Options for Customization
const STYLES = {
  stories: [
    { id: 'circle', label: 'Circle', icon: 'circle' },
    { id: 'square', label: 'Square', icon: 'square' },
    { id: 'hidden', label: 'Hidden', icon: 'eye-off' },
  ],
  feed: [
    { id: 'clean', label: 'Clean', icon: 'layout' },
    { id: 'card', label: 'Card', icon: 'credit-card' },
    { id: 'masonry', label: 'Masonry', icon: 'grid' },
  ],
  fab: [
    { id: 'create', label: 'Create', icon: 'plus-circle' },
    { id: 'search', label: 'Search', icon: 'search' },
    { id: 'chat', label: 'Chat', icon: 'message-circle' },
    { id: 'hidden', label: 'Hidden', icon: 'eye-off' },
  ],
};

// Canvas Settings Modal
const CanvasSettingsModal = ({ visible, onClose, config, onConfigChange }) => {
  const theme = useAppTheme();
  const [localConfig, setLocalConfig] = useState(config);

  const handleSave = () => {
    onConfigChange(localConfig);
    onClose();
  };

  const renderOptionSection = (title, options, currentValue, onSelect, key) => (
    <View key={key} style={styles.settingsSection}>
      <Text style={[styles.settingsSectionTitle, { color: theme.text }]}>{title}</Text>
      <View style={styles.optionsRow}>
        {options.map((option) => (
          <Pressable
            key={option.id}
            style={[
              styles.optionBtn,
              { backgroundColor: theme.background },
              currentValue === option.id && { borderColor: colors.peach, borderWidth: 2 },
            ]}
            onPress={() => onSelect(option.id)}
          >
            <Feather
              name={option.icon}
              size={24}
              color={currentValue === option.id ? colors.peach : theme.text}
            />
            <Text style={[styles.optionLabel, { color: theme.text }]}>{option.label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.settingsOverlay}>
          <TouchableWithoutFeedback onPress={(e) => e.stopPropagation()}>
            <View style={[styles.settingsContent, { backgroundColor: theme.card }]}>
              <View style={styles.settingsHeader}>
                <Text style={[styles.settingsTitle, { color: theme.text }]}>Canvas Customizer</Text>
                <Pressable onPress={onClose} hitSlop={10}>
                  <Feather name="x" size={24} color={theme.text} />
                </Pressable>
              </View>

              <ScrollView style={styles.settingsBody}>
                {renderOptionSection(
                  'Stories Style',
                  STYLES.stories,
                  localConfig.storiesStyle,
                  (val) => setLocalConfig({ ...localConfig, storiesStyle: val }),
                  'stories'
                )}

                {renderOptionSection(
                  'Feed Style',
                  STYLES.feed,
                  localConfig.feedStyle,
                  (val) => setLocalConfig({ ...localConfig, feedStyle: val }),
                  'feed'
                )}

                {renderOptionSection(
                  'Quick Action (FAB)',
                  STYLES.fab,
                  localConfig.fabType,
                  (val) => setLocalConfig({ ...localConfig, fabType: val }),
                  'fab'
                )}

                {/* Toggle Options */}
                <View style={styles.settingsSection}>
                  <Text style={[styles.settingsSectionTitle, { color: theme.text }]}>Display</Text>
                  <View style={styles.toggleRow}>
                    <Text style={[styles.toggleLabel, { color: theme.text }]}>Show Tab Bar</Text>
                    <Pressable
                      style={[styles.toggle, localConfig.tabBarVisible && styles.toggleActive]}
                      onPress={() =>
                        setLocalConfig({
                          ...localConfig,
                          tabBarVisible: !localConfig.tabBarVisible,
                        })
                      }
                    >
                      <View
                        style={[
                          styles.toggleKnob,
                          localConfig.tabBarVisible && styles.toggleKnobActive,
                        ]}
                      />
                    </Pressable>
                  </View>
                </View>
              </ScrollView>

              <Pressable style={[styles.applyBtn, { backgroundColor: colors.peach }]} onPress={handleSave}>
                <Text style={styles.applyBtnText}>Apply Changes</Text>
              </Pressable>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

// Canvas Header
const CanvasHeader = ({ style, onOpenSettings }) => {
  const theme = useAppTheme();

  if (style === 'hidden') return null;

  return (
    <View style={[styles.canvasHeader, { backgroundColor: theme.background }]}>
      <View style={styles.headerLeft}>
        <Text style={[styles.canvasBrand, { color: theme.text }]}>Auri</Text>
      </View>
      <View style={styles.headerCenter}>
        {style === 'minimal' ? (
          <View style={{ width: 24 }} />
        ) : null}
      </View>
      <View style={styles.headerRight}>
        <Pressable style={[styles.canvasIconBtn, { backgroundColor: theme.card }]} onPress={onOpenSettings}>
          <Feather name="edit-3" size={18} color={theme.text} />
        </Pressable>
      </View>
    </View>
  );
};

// Canvas Stories - Style dependent
const CanvasStories = ({ style, onOpenSettings }) => {
  const theme = useAppTheme();
  const navigation = useNavigation();
  const storiesState = useSelector(selectStories);
  const currentUserId = useSelector((state) => state.auth.userId);

  if (style === 'hidden') return null;

  const storyEntries = useMemo(() => {
    const byUser = storiesState?.byUser ?? {};
    return Object.values(byUser);
  }, [storiesState]);

  if (style === 'square') {
    return (
      <View style={styles.canvasStories}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.squareStoriesScroll}
        >
          <Pressable style={styles.squareStoryItem} onPress={onOpenSettings}>
            <View style={[styles.squareStory, { backgroundColor: theme.border }]}>
              <Feather name="layout" size={20} color={colors.peach} />
            </View>
            <Text style={[styles.storyLabel, { color: theme.text }]}>Layouts</Text>
          </Pressable>

          {storyEntries.slice(0, 10).map((story) => (
            <Pressable
              key={story.id ?? story.userId}
              style={styles.squareStoryItem}
              onPress={() => navigation.navigate('StoriesViewer', { userId: story.userId })}
            >
              <View style={[styles.squareStory, { backgroundColor: theme.card }]}>
                <Feather name="image" size={20} color={theme.subText} />
              </View>
              <Text style={[styles.storyLabel, { color: theme.text }]} numberOfLines={1}>
                {story.name?.split(' ')[0] ?? 'User'}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>
    );
  }

  // Default: Circle style
  return (
    <View style={styles.canvasStories}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.circleStoriesScroll}
      >
        <Pressable style={styles.circleStoryItem} onPress={onOpenSettings}>
          <View style={[styles.circleStory, styles.addStoryCanvas, { borderColor: colors.peach }]}>
            <Feather name="layout" size={20} color={colors.peach} />
          </View>
          <Text style={[styles.storyLabel, { color: theme.text }]}>Layouts</Text>
        </Pressable>

        {storyEntries.slice(0, 10).map((story) => (
          <Pressable
            key={story.id ?? story.userId}
            style={styles.circleStoryItem}
            onPress={() => navigation.navigate('StoriesViewer', { userId: story.userId })}
          >
            <View style={[styles.circleStory, { borderColor: colors.peach }]}>
              <Feather name="image" size={18} color={theme.subText} />
            </View>
            <Text style={[styles.storyLabel, { color: theme.text }]} numberOfLines={1}>
              {story.name?.split(' ')[0] ?? 'User'}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
};

// Canvas Post Card - Style dependent
const CanvasPostCard = ({ item, users, style }) => {
  const theme = useAppTheme();
  const navigation = useNavigation();
  const author = users[item.userId] ?? { name: 'Auri Friend', avatarUri: null };

  if (style === 'masonry') {
    // Masonry-style card
    return (
      <View style={[styles.masonryCard, { backgroundColor: theme.card }]}>
        <View style={[styles.masonryImage, { backgroundColor: theme.border }]}>
          <Feather name="image" size={32} color={theme.subText} />
        </View>
        <View style={styles.masonryContent}>
          <Text style={[styles.masonryCaption, { color: theme.text }]} numberOfLines={2}>
            {item.caption ?? 'Shared a moment'}
          </Text>
          <View style={styles.masonryFooter}>
            <View style={[styles.miniAvatar, { backgroundColor: theme.border }]} />
            <Text style={[styles.masonryAuthor, { color: theme.subText }]} numberOfLines={1}>
              {author.name}
            </Text>
          </View>
        </View>
      </View>
    );
  }

  if (style === 'card') {
    // Card-style with borders
    return (
      <View style={[styles.cardPost, { backgroundColor: theme.card }]}>
        <View style={styles.cardHeader}>
          <View style={[styles.cardAvatar, { backgroundColor: theme.border }]}>
            <Feather name="user" size={18} color={theme.text} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardAuthor, { color: theme.text }]}>{author.name}</Text>
            <Text style={[styles.cardTime, { color: theme.subText }]}>2h ago</Text>
          </View>
          <Feather name="more-horizontal" size={20} color={theme.text} />
        </View>
        <View style={[styles.cardImage, { backgroundColor: theme.border }]}>
          <Feather name="image" size={48} color={theme.subText} />
        </View>
        <View style={styles.cardActions}>
          <View style={styles.cardActionIcons}>
            <Feather name="heart" size={22} color={theme.text} />
            <Feather name="message-circle" size={22} color={theme.text} />
            <Feather name="send" size={22} color={theme.text} />
          </View>
          <Feather name="bookmark" size={22} color={theme.text} />
        </View>
        <View style={styles.cardCaption}>
          <Text style={[styles.captionText, { color: theme.text }]} numberOfLines={2}>
            <Text style={{ fontWeight: '600' }}>{author.name}</Text> {item.caption ?? 'Shared a moment'}
          </Text>
        </View>
      </View>
    );
  }

  // Clean style (default)
  return (
    <View style={styles.cleanPost}>
      <PostCard
        post={item}
        author={author}
        onCommentPress={() => navigation.navigate('Comments', { postId: item.id })}
        onShare={() => {}}
        onDonate={() => {}}
      />
    </View>
  );
};

// Canvas Feed
const CanvasFeed = ({ config, onOpenSettings }) => {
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
    <CanvasPostCard item={item} users={users} style={config.feedStyle} />
  ), [users, config.feedStyle]);

  // Masonry columns
  const masonryColumns = config.feedStyle === 'masonry' ? 2 : 1;
  const columnWrapperStyle = config.feedStyle === 'masonry'
    ? styles.masonryColumns
    : undefined;

  return (
    <FlatList
      data={posts}
      keyExtractor={(item, index) => `${item.id}-${index}`}
      renderItem={renderPost}
      contentContainerStyle={styles.canvasFeedContent}
      columnWrapperStyle={columnWrapperStyle}
      numColumns={masonryColumns}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={handleRefresh}
          tintColor={colors.peach}
        />
      }
      showsVerticalScrollIndicator={false}
      ListEmptyComponent={
        <View style={styles.emptyCanvas}>
          <Feather name="grid" size={48} color={theme.subText} />
          <Text style={[styles.emptyTextCanvas, { color: theme.text }]}>Canvas is empty</Text>
          <Text style={[styles.emptySubCanvas, { color: theme.subText }]}>
            Start creating to fill your canvas
          </Text>
        </View>
      }
    />
  );
};

// Canvas FAB
const CanvasFAB = ({ type, onPress }) => {
  const theme = useAppTheme();

  if (type === 'hidden') return null;

  const getIcon = () => {
    switch (type) {
      case 'search':
        return 'search';
      case 'chat':
        return 'message-circle';
      default:
        return 'plus-circle';
    }
  };

  const getLabel = () => {
    switch (type) {
      case 'search':
        return 'Search';
      case 'chat':
        return 'Chat';
      default:
        return 'Create';
    }
  };

  return (
    <Pressable style={[styles.canvasFab, { backgroundColor: colors.peach }]} onPress={onPress}>
      <Feather name={getIcon()} size={24} color="white" />
    </Pressable>
  );
};



// Main Canvas Layout Component
export const LayoutCanvas = ({ onOpenSettings }) => {
  const theme = useAppTheme();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();

  const [settingsVisible, setSettingsVisible] = useState(false);
  const [config, setConfig] = useState({ ...CANVAS_CONFIG });

  const handleCreatePress = useCallback(() => {
    navigation.navigate('CreateModal');
  }, [navigation]);

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <CanvasHeader style={config.headerStyle} onOpenSettings={() => setSettingsVisible(true)} />
      <CanvasStories style={config.storiesStyle} onOpenSettings={() => setSettingsVisible(true)} />
      <CanvasFeed config={config} onOpenSettings={() => setSettingsVisible(true)} />
      
      <CanvasFAB type={config.fabType} onPress={handleCreatePress} />

      <CanvasSettingsModal
        visible={settingsVisible}
        onClose={() => setSettingsVisible(false)}
        config={config}
        onConfigChange={setConfig}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  // Canvas Header
  canvasHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  headerLeft: {
    flex: 1,
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  headerRight: {
    flex: 1,
    alignItems: 'flex-end',
  },
  canvasBrand: {
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: 1,
  },
  canvasIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Canvas Stories
  canvasStories: {
    paddingVertical: spacing.md,
  },
  circleStoriesScroll: {
    paddingHorizontal: spacing.md,
    gap: spacing.md,
  },
  squareStoriesScroll: {
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
  },
  circleStoryItem: {
    alignItems: 'center',
    width: 72,
  },
  squareStoryItem: {
    alignItems: 'center',
    width: 80,
  },
  circleStory: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
    backgroundColor: 'rgba(0,0,0,0.05)',
  },
  addStoryCanvas: {
    borderStyle: 'dashed',
  },
  squareStory: {
    width: 72,
    height: 72,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
    backgroundColor: 'rgba(0,0,0,0.05)',
  },
  storyLabel: {
    fontSize: 11,
    marginTop: 4,
    textAlign: 'center',
  },

  // Canvas Feed
  canvasFeedContent: {
    paddingBottom: spacing.xxl * 2,
    paddingTop: spacing.sm,
  },
  emptyCanvas: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xxl * 3,
    gap: spacing.md,
  },
  emptyTextCanvas: {
    fontSize: 18,
    fontWeight: '600',
  },
  emptySubCanvas: {
    fontSize: 14,
    textAlign: 'center',
  },

  // Clean Post
  cleanPost: {
    paddingHorizontal: spacing.sm,
    marginBottom: spacing.md,
  },

  // Card Style
  cardPost: {
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
    borderRadius: 16,
    overflow: 'hidden',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.sm,
    gap: spacing.sm,
  },
  cardAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardAuthor: {
    fontSize: 14,
    fontWeight: '600',
  },
  cardTime: {
    fontSize: 11,
  },
  cardImage: {
    height: 280,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.sm,
  },
  cardActionIcons: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  cardCaption: {
    paddingHorizontal: spacing.sm,
    paddingBottom: spacing.md,
  },
  captionText: {
    fontSize: 13,
    lineHeight: 18,
  },

  // Masonry Style
  masonryColumns: {
    flexDirection: 'row',
    paddingHorizontal: spacing.xs,
    gap: spacing.xs,
  },
  masonryCard: {
    flex: 1,
    margin: spacing.xs,
    borderRadius: 12,
    overflow: 'hidden',
  },
  masonryImage: {
    height: 150,
    alignItems: 'center',
    justifyContent: 'center',
  },
  masonryContent: {
    padding: spacing.sm,
  },
  masonryCaption: {
    fontSize: 12,
    lineHeight: 16,
    marginBottom: spacing.xs,
  },
  masonryFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  miniAvatar: {
    width: 20,
    height: 20,
    borderRadius: 10,
  },
  masonryAuthor: {
    fontSize: 11,
    flex: 1,
  },

  // Canvas FAB
  canvasFab: {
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

  // Canvas Tab Bar
  canvasTabBar: {
    flexDirection: 'row',
    height: 64 + spacing.sm,
    paddingBottom: spacing.sm,
    paddingTop: spacing.xs,
    borderTopWidth: StyleSheet.hairlineWidth,
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
  canvasTabBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Settings Modal
  settingsOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  settingsContent: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingBottom: 40,
    maxHeight: '80%',
  },
  settingsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(0,0,0,0.1)',
  },
  settingsTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  settingsBody: {
    padding: spacing.md,
  },
  settingsSection: {
    marginBottom: spacing.lg,
  },
  settingsSectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: spacing.sm,
  },
  optionsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  optionBtn: {
    flex: 1,
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'transparent',
  },
  optionLabel: {
    fontSize: 11,
    marginTop: spacing.xs,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
  },
  toggleLabel: {
    fontSize: 14,
  },
  toggle: {
    width: 48,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(0,0,0,0.2)',
    padding: 2,
  },
  toggleActive: {
    backgroundColor: colors.peach,
  },
  toggleKnob: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'white',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  toggleKnobActive: {
    transform: [{ translateX: 20 }],
  },
  applyBtn: {
    marginHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: 12,
    alignItems: 'center',
  },
  applyBtnText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: '600',
  },
});



