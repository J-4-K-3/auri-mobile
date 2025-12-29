import React, { useEffect, useRef, useState } from 'react';
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import * as Linking from 'expo-linking';
import { RootStack } from './RootStack';
import { useAppTheme } from '../theme';
import { colors } from '../theme/tokens';

export const AppNavigator = () => {
  const theme = useAppTheme();
  const baseTheme = theme.statusBar === 'light' ? DarkTheme : DefaultTheme;
  const navigationRef = useRef(null);
  // ADD: queue deep link until navigation is ready
  const [initialDeepLink, setInitialDeepLink] = useState(null);

  const navigationTheme = {
    ...baseTheme,
    colors: {
      ...baseTheme.colors,
      primary: colors.peach,
      background: theme.background,
      card: theme.card,
      text: theme.text,
      border: theme.border,
      notification: colors.blush,
    },
  };

  // ADD: handle deep link navigation
  const handleDeepLink = React.useCallback((url) => {
    if (!url || !navigationRef.current) return;

    const { path, queryParams } = Linking.parse(url);

    // Handle reel deep links: auri://reel/<reelId>
    if (path?.startsWith('reel/')) {
      const reelId = path.replace('reel/', '');
      if (reelId) {
        navigationRef.current.navigate('ReelsStack', {
          screen: 'ReelsHome',
          params: { reelId },
        });
      }
      return;
    }

    // Handle post deep links: auri://post/<postId>
    if (path?.startsWith('post/')) {
      const postId = path.replace('post/', '');
      if (postId) {
        navigationRef.current.navigate('HomeStack', {
          screen: 'Comments',
          params: { postId },
        });
      }
      return;
    }

    // Legacy support for query param format
    if (path === 'post/:id') {
      const { id } = queryParams;
      if (id) {
        navigationRef.current.navigate('HomeStack', {
          screen: 'Comments',
          params: { postId: id },
        });
      }
    }
  }, []);

  // ADD: handle cold start deep link
  useEffect(() => {
    const getInitialURL = async () => {
      try {
        const url = await Linking.getInitialURL();
        if (url != null) {
          setInitialDeepLink(url);
        }
      } catch (error) {
        console.warn('Unable to get initial URL', error);
      }
    };

    getInitialURL();
  }, []);

  // ADD: process queued deep link once navigation is ready
  useEffect(() => {
    if (initialDeepLink && navigationRef.current) {
      handleDeepLink(initialDeepLink);
      setInitialDeepLink(null);
    }
  }, [initialDeepLink, handleDeepLink]);

  // ADD: handle runtime deep links (app already running)
  useEffect(() => {
    const subscription = Linking.addEventListener('url', (event) => {
      handleDeepLink(event.url);
    });

    return () => {
      subscription.remove();
    };
  }, [handleDeepLink]);

  return (
    <NavigationContainer ref={navigationRef} theme={navigationTheme}>
      <RootStack />
    </NavigationContainer>
  );
};

