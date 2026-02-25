import React, { useEffect, useRef, useState } from 'react';
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import * as Linking from 'expo-linking';
import { RootStack } from './RootStack';
import { useAppTheme } from '../theme';
import { colors } from '../theme/tokens';

export const AppNavigator = ({ onReady }) => {
  const theme = useAppTheme();
  const baseTheme = theme.statusBar === 'light' ? DarkTheme : DefaultTheme;
  const navRef = useRef(null);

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

  // Handle deep link navigation
  const handleDeepLink = React.useCallback((url, navigationRef) => {
    if (!url || !navigationRef) return;

    const { path, queryParams } = Linking.parse(url);

    // Handle reel deep links: auri://reel/<reelId>
    if (path?.startsWith('reel/')) {
      const reelId = path.replace('reel/', '');
      if (reelId) {
        navigationRef.navigate('ReelsStack', {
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
        navigationRef.navigate('HomeStack', {
          screen: 'Comments',
          params: { postId },
        });
      }
      return;
    }

    // Handle share deep links
    if (path?.startsWith('share/')) {
      const shareData = queryParams;
      if (shareData?.uri || shareData?.url) {
        navigationRef.navigate('CreateModal', {
          sharedMedia: [{
            uri: shareData.uri || shareData.url,
            type: shareData.mimeType?.startsWith('video') ? 'video' : 'image',
            mimeType: shareData.mimeType,
            name: shareData.name,
          }],
          source: 'share',
        });
      }
      return;
    }

    // Legacy support for query param format
    if (path === 'post/:id') {
      const { id } = queryParams;
      if (id) {
        navigationRef.navigate('HomeStack', {
          screen: 'Comments',
          params: { postId: id },
        });
      }
    }
  }, []);

  // Handle cold start deep link
  useEffect(() => {
    const getInitialURL = async () => {
      try {
        const url = await Linking.getInitialURL();
        if (url != null && navRef.current) {
          handleDeepLink(url, navRef.current);
        }
      } catch (error) {
        console.warn('Unable to get initial URL', error);
      }
    };

    getInitialURL();
  }, [handleDeepLink]);

  // Handle runtime deep links
  useEffect(() => {
    const subscription = Linking.addEventListener('url', (event) => {
      if (navRef.current) {
        handleDeepLink(event.url, navRef.current);
      }
    });

    return () => {
      subscription.remove();
    };
  }, [handleDeepLink]);

  // Notify parent when navigation is ready
  const onNavigationReady = () => {
    if (onReady && navRef.current) {
      onReady(navRef.current);
    }
  };

  return (
    <NavigationContainer 
      ref={navRef}
      theme={navigationTheme}
      onReady={onNavigationReady}
    >
      <RootStack />
    </NavigationContainer>
  );
};

