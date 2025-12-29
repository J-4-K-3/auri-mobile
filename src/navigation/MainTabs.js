import React, { useMemo, useEffect, useCallback, useState } from 'react';
import { Platform, View, Image, AppState } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { upsertUser } from '../store/slices/usersSlice';
import { useSelector, useDispatch } from 'react-redux';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as NavigationBar from 'expo-navigation-bar';
import { HomeStack } from './HomeStack';
import { ReelsStack } from './ReelsStack';
import { MomentsStack } from './MomentsStack';
import { ChatStack } from './ChatStack';
import { ProfileStack } from './ProfileStack';
import { useAppTheme } from '../theme';
import { colors } from '../theme/tokens';
import client, { databases, APPWRITE_DATABASE_ID, COLLECTION_NOTIFICATIONS_ID, COLLECTION_USERS_ID } from '../lib/Appwrite';
import { listNotificationsForUser, mapNotificationDocument } from '../lib/notificationsApi';
import { hydrateNotifications, addNotification, clearNotifications } from '../store/slices/notificationsSlice';

const Tab = createBottomTabNavigator();

const tabConfig = [
  { name: 'HomeStack', label: 'Home', icon: 'home', component: HomeStack },
  { name: 'ReelsStack', label: 'Reels', icon: 'play-circle', component: ReelsStack },
  { name: 'MomentsStack', label: 'Moments', icon: 'sun', component: MomentsStack },
  { name: 'ChatStack', label: 'Chat', icon: 'message-circle', component: ChatStack },
  { name: 'ProfileStack', label: 'Profile', icon: 'user', component: ProfileStack },
];

// { name: 'ExploreStack', label: 'Explore', icon: 'compass', component: ExploreStack },

export const MainTabs = () => {
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const dispatch = useDispatch();
  const navigation = useNavigation();
  const isAuthenticated = useSelector((state) => state.auth.isAuthenticated);
  const currentUserId = useSelector((state) => state.auth.userId);
  const currentUser = useSelector((state) => state.users.byId[currentUserId]);
  const [avatarCache, setAvatarCache] = useState(null);
  const avatarCacheKey = useMemo(
    () => (currentUserId ? `auri:avatar:${currentUserId}` : null),
    [currentUserId]
  );
  const resolvedProfileAvatar = useMemo(() => {
    const candidate = typeof currentUser?.avatarUri === 'string' ? currentUser.avatarUri : null;
    if (candidate && candidate !== 'default-avatar') {
      return candidate;
    }
    return avatarCache || null;
  }, [currentUser?.avatarUri, avatarCache]);

  const loadCachedAvatar = useCallback(async () => {
    if (!avatarCacheKey) {
      setAvatarCache(null);
      return;
    }

    try {
      const cached = await AsyncStorage.getItem(avatarCacheKey);
      const usableAvatar = cached && cached !== 'default-avatar' ? cached : null;
      setAvatarCache(usableAvatar);

      if (usableAvatar && currentUserId && (!currentUser?.avatarUri || currentUser.avatarUri === 'default-avatar')) {
        dispatch(upsertUser({ id: currentUserId, avatarUri: usableAvatar }));
      }
    } catch (error) {
      console.warn('Unable to load cached avatar', error);
    }
  }, [avatarCacheKey, currentUserId, currentUser?.avatarUri, dispatch]);

  const syncCurrentUserProfile = useCallback(async () => {
    if (!currentUserId) {
      return;
    }

    try {
      const doc = await databases.getDocument(
        APPWRITE_DATABASE_ID,
        COLLECTION_USERS_ID,
        currentUserId
      );

      if (!doc) {
        return;
      }

      const remoteAvatar =
        typeof doc.avatarUri === 'string' &&
        doc.avatarUri.length &&
        doc.avatarUri !== 'default-avatar'
          ? doc.avatarUri
          : null;

      const userPayload = { id: doc.$id };

      if (typeof doc.name === 'string' && doc.name.length) {
        userPayload.name = doc.name;
      }
      if (typeof doc.email === 'string' && doc.email.length) {
        userPayload.email = doc.email;
      }
      if (remoteAvatar) {
        userPayload.avatarUri = remoteAvatar;
      }
      if (typeof doc.bio === 'string') {
        userPayload.bio = doc.bio;
      }
      if (typeof doc.location === 'string' && doc.location.length) {
        userPayload.location = doc.location;
      } else if (typeof doc.city === 'string' && doc.city.length) {
        userPayload.location = doc.city;
      }
      if (typeof doc.city === 'string') {
        userPayload.city = doc.city;
      }
      if (typeof doc.status === 'string') {
        userPayload.status = doc.status;
      }
      if (typeof doc.age === 'number') {
        userPayload.age = doc.age;
      }
      if (typeof doc.avatarStorageId === 'string') {
        userPayload.avatarStorageId = doc.avatarStorageId;
      }
      if (Array.isArray(doc.interests)) {
        userPayload.interests = doc.interests;
      }
      if (Array.isArray(doc.followers)) {
        userPayload.followers = doc.followers;
      }
      if (Array.isArray(doc.following)) {
        userPayload.following = doc.following;
      }

      dispatch(upsertUser(userPayload));

      if (remoteAvatar && avatarCacheKey) {
        await AsyncStorage.setItem(avatarCacheKey, remoteAvatar).catch(() => undefined);
        setAvatarCache(remoteAvatar);
      } else if (avatarCacheKey) {
        await AsyncStorage.removeItem(avatarCacheKey).catch(() => undefined);
        setAvatarCache(null);
      }
    } catch (error) {
      console.warn('Unable to refresh profile', error);
    }
  }, [currentUserId, dispatch, avatarCacheKey]);


  const applyNavigationBarAppearance = useCallback(() => {
    if (Platform.OS !== 'android') {
      return;
    }

    NavigationBar.setPositionAsync('relative').catch(() => undefined);
    NavigationBar.setBackgroundColorAsync(theme.navBar).catch(() => undefined);
    NavigationBar.setButtonStyleAsync(theme.statusBar === 'light' ? 'light' : 'dark').catch(() => undefined);
  }, [theme.navBar, theme.statusBar]);

  useEffect(() => {
    loadCachedAvatar();
  }, [loadCachedAvatar]);

  useEffect(() => {
    if (!currentUserId) {
      setAvatarCache(null);
      return;
    }

    syncCurrentUserProfile();
  }, [currentUserId, syncCurrentUserProfile]);

  useEffect(() => {
    if (!avatarCacheKey) {
      return;
    }

    const candidate = typeof currentUser?.avatarUri === 'string' ? currentUser.avatarUri : null;
    if (candidate && candidate !== 'default-avatar' && /^https?:\/\//i.test(candidate) && avatarCache !== candidate) {
      AsyncStorage.setItem(avatarCacheKey, candidate).catch(() => undefined);
      setAvatarCache(candidate);
    }
  }, [avatarCacheKey, currentUser?.avatarUri, avatarCache]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        loadCachedAvatar();
        syncCurrentUserProfile();
      }
    });

    return () => {
      subscription.remove();
    };
  }, [loadCachedAvatar, syncCurrentUserProfile]);

  useEffect(() => {
    applyNavigationBarAppearance();
  }, [applyNavigationBarAppearance]);

  useEffect(() => {
    if (Platform.OS !== 'android') {
      return undefined;
    }

    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        applyNavigationBarAppearance();
      }
    });

    return () => {
      subscription.remove();
    };
  }, [applyNavigationBarAppearance]);

  useEffect(() => {
    if (Platform.OS !== 'android') {
      return undefined;
    }

    const parent = navigation.getParent?.();
    if (!parent) {
      return undefined;
    }

    const unsubscribe = parent.addListener('state', applyNavigationBarAppearance);
    return () => {
      unsubscribe?.();
    };
  }, [navigation, applyNavigationBarAppearance]);

  useEffect(() => {
    if (!isAuthenticated) {
      const parent = navigation.getParent?.();
      parent?.reset({ index: 0, routes: [{ name: 'Auth' }] });
    }
  }, [isAuthenticated, navigation]);

  useEffect(() => {
    if (!currentUserId) {
      dispatch(clearNotifications());
      return;
    }

    let cancelled = false;

    const loadNotifications = async () => {
      try {
        const mapped = await listNotificationsForUser(currentUserId);
        if (cancelled) return;
        dispatch(hydrateNotifications(mapped));
      } catch (error) {
        console.error('Unable to load notifications', error);
      }
    };

    loadNotifications();

    const unsubscribe = client.subscribe(
      `databases.${APPWRITE_DATABASE_ID}.collections.${COLLECTION_NOTIFICATIONS_ID}.documents`,
      (event) => {
        const { events, payload } = event;
        if (!payload) return;
        if (!events.some((evt) => evt.includes('.create'))) {
          return;
        }
        if (payload.toUserId !== currentUserId) {
          return;
        }
        if (payload.archived) {
          return;
        }
        const mapped = mapNotificationDocument({ ...payload, id: payload.$id });
        dispatch(addNotification(mapped));
      }
    );

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [currentUserId, dispatch]);

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: {
          backgroundColor: theme.navBar,
          borderTopColor: theme.border,
          minHeight: 64 + insets.bottom,
          paddingBottom: Math.max(insets.bottom, 12),
          paddingTop: 8,
        },
        tabBarActiveTintColor: colors.peach,
        tabBarInactiveTintColor: theme.subText,
        tabBarHideOnKeyboard: true,
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '600',
        },
        tabBarIcon: ({ color, size, focused }) => {
          const tab = tabConfig.find((item) => item.name === route.name);

          if (route.name === 'ProfileStack') {
            const bubbleOffset = Platform.OS === 'ios' ? 10 : 8;
            const bubbleSize = size + bubbleOffset;
            const avatarSize = focused ? size + 4 : size;
            const borderColor = focused ? colors.peach : theme.border;

            return (
              <View
                style={{
                  width: bubbleSize,
                  height: bubbleSize,
                  borderRadius: bubbleSize / 2,
                  borderWidth: focused ? 2 : 1,
                  borderColor,
                  backgroundColor: theme.card,
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'hidden',
                }}
              >
                {resolvedProfileAvatar ? (
                  <Image
                    source={{ uri: resolvedProfileAvatar }}
                    style={{
                      width: avatarSize,
                      height: avatarSize,
                      borderRadius: avatarSize / 2,
                    }}
                  />
                ) : (
                  <Feather
                    name={tab?.icon ?? 'user'}
                    size={focused ? size + 2 : size}
                    color={color}
                  />
                )}
              </View>
            );
          }

          const iconSize = focused ? size + 2 : size;
          return <Feather name={tab?.icon ?? 'circle'} size={iconSize} color={color} />;
        },
      })}
    >
      {tabConfig.map((tab) => (
        <Tab.Screen key={tab.name} name={tab.name} component={tab.component} options={{ title: tab.label }} />
      ))}
    </Tab.Navigator>
  );
};
