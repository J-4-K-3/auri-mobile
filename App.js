import 'react-native-gesture-handler';
import React, { useEffect, useState, useCallback, useRef } from 'react';
import { Platform, Alert, ActivityIndicator, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Provider } from 'react-redux';
import { PersistGate } from 'redux-persist/integration/react';
import * as NavigationBar from 'expo-navigation-bar';
import * as SystemUI from 'expo-system-ui';
import { setStatusBarBackgroundColor } from 'expo-status-bar';
import * as Notifications from 'expo-notifications';
import * as Sharing from 'expo-sharing';
import * as Linking from 'expo-linking';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { store, persistor } from './src/store';
import { resetOnboarding, setUserId } from './src/store/slices/authSlice';
import { ThemeProvider, useAppTheme } from './src/theme';
import { AppNavigator } from './src/navigation';
import { useRegisterPushNotifications } from './src/hooks/useRegisterPushNotifications';
import { useUpdateCheck } from './src/hooks/useUpdateCheck';
import { GlobalNotificationProvider, useGlobalNotification } from './src/context/GlobalNotificationContext';
import GlobalSnackbar from './src/components/GlobalSnackbar';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

const AppContent = () => {
  const theme = useAppTheme();
  const [sharedContent, setSharedContent] = useState(null);
  const [isProcessingShare, setIsProcessingShare] = useState(false);
  const [isNavReady, setIsNavReady] = useState(false);
  const navigationContainerRef = useRef(null);

  useRegisterPushNotifications();
  useUpdateCheck(); // Check for OTA updates on app load

  const { showNotification } = useGlobalNotification();

  // when the app is in the foreground we still want to display a snackbar for
  // any incoming notification. Expo Go doesn’t deliver pushes so this callback
  // will only fire in a development/standalone build, but it’s handy during
  // migration to FCM.
  useEffect(() => {
    const sub = Notifications.addNotificationReceivedListener((notification) => {
      const body = notification.request?.content?.body;
      if (body) {
        showNotification(body, { type: 'info' });
      }
    });
    return () => sub.remove();
  }, [showNotification]);

  // track taps on notifications (optional)
  useEffect(() => {
    const respSub = Notifications.addNotificationResponseReceivedListener((response) => {
      console.log('Notification tapped', response);
    });
    return () => respSub.remove();
  }, []);

  // Function to process shared files
  const processSharedContent = useCallback(async (shareData) => {
    if (!shareData) return null;

    setIsProcessingShare(true);
    try {
      let assets = [];

      // Handle different share formats
      if (Array.isArray(shareData)) {
        // Multiple files shared
        for (const item of shareData) {
          if (item?.url || item?.uri || item?.fileUri) {
            const uri = item.url || item.uri || item.fileUri;
            const mimeType = item?.mimeType || detectMimeType(uri);
            assets.push({
              uri,
              type: mimeType.startsWith('video') ? 'video' : 'image',
              mimeType: mimeType,
              name: item?.name || uri.split('/').pop() || `auri-${Date.now()}.${mimeType.split('/')[1] || 'file'}`
            });
          }
        }
      } else if (shareData?.url || shareData?.uri || shareData?.fileUri) {
        // Single file shared
        const uri = shareData.url || shareData.uri || shareData.fileUri;
        const mimeType = shareData?.mimeType || detectMimeType(uri);
        assets.push({
          uri,
          type: mimeType.startsWith('video') ? 'video' : 'image',
          mimeType: mimeType,
          name: shareData?.name || uri.split('/').pop() || `auri-${Date.now()}.${mimeType.split('/')[1] || 'file'}`
        });
      }

      if (assets.length > 0) {
        return assets;
      }
      return null;
    } catch (error) {
      console.warn('Error processing shared content:', error);
      return null;
    } finally {
      setIsProcessingShare(false);
    }
  }, []);

  // Helper function to detect MIME type from file extension
  const detectMimeType = (uri) => {
    if (!uri) return 'application/octet-stream';
    const extension = uri.split('.').pop()?.toLowerCase();
    const mimeTypes = {
      'jpg': 'image/jpeg',
      'jpeg': 'image/jpeg',
      'png': 'image/png',
      'gif': 'image/gif',
      'webp': 'image/webp',
      'heic': 'image/heic',
      'heif': 'image/heif',
      'mp4': 'video/mp4',
      'mov': 'video/quicktime',
      'avi': 'video/x-msvideo',
      'mkv': 'video/x-matroska',
      'webm': 'video/webm',
      '3gp': 'video/3gpp',
    };
    return mimeTypes[extension] || 'application/octet-stream';
  };

  // Handle incoming share URL
  const handleShareUrl = useCallback(async (url) => {
    if (!url) return;

    try {
      const parsedUrl = Linking.parse(url);
      
      // Check if this is a share intent
      if (parsedUrl.queryParams?.url || parsedUrl.queryParams?.fileUri) {
        const shareData = parsedUrl.queryParams;
        const assets = await processSharedContent(shareData);
        
        if (assets && assets.length > 0 && navigationContainerRef.current) {
          // Navigate to CreateModal with shared content
          setSharedContent(assets);
          navigationContainerRef.current.navigate('CreateModal', { 
            sharedMedia: assets,
            source: 'share'
          });
        }
      }
    } catch (error) {
      console.warn('Error handling share URL:', error);
    }
  }, [processSharedContent]);

  // Handle initial URL on app launch
  useEffect(() => {
    const getInitialURL = async () => {
      try {
        const url = await Linking.getInitialURL();
        if (url) {
          // Check if URL contains share data
          if (url.includes('share') || url.includes('fileUri') || url.includes('uri=')) {
            handleShareUrl(url);
          }
        }
      } catch (error) {
        console.warn('Error getting initial URL:', error);
      }
    };

    // Wait for navigation to be ready
    if (isNavReady) {
      getInitialURL();
    }
  }, [handleShareUrl, isNavReady]);

  // Listen for share events while app is running
  useEffect(() => {
    const subscription = Linking.addEventListener('url', (event) => {
      const url = event.url;
      if (url && navigationContainerRef.current) {
        handleShareUrl(url);
      }
    });

    return () => {
      subscription.remove();
    };
  }, [handleShareUrl]);

  useEffect(() => {
    if (Platform.OS === 'android') {
      NavigationBar.setPositionAsync('relative').catch(() => undefined);
      NavigationBar.setBackgroundColorAsync(theme.navBar).catch(() => undefined);
      NavigationBar.setButtonStyleAsync(theme.statusBar === 'light' ? 'light' : 'dark').catch(() => undefined);
      try {
        setStatusBarBackgroundColor(theme.background, true);
      } catch (error) {
        // noop if unsupported
      }
    }
    SystemUI.setBackgroundColorAsync(theme.background).catch(() => undefined);
  }, [theme]);

  // Handle navigation ready
  const handleNavigationReady = (ref) => {
    if (ref) {
      navigationContainerRef.current = ref;
      setIsNavReady(true);
    }
  };

  return (
    <>
      <AppNavigator onReady={handleNavigationReady} />
      <GlobalSnackbar />
      {isProcessingShare && (
        <View style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.5)',
          justifyContent: 'center',
          alignItems: 'center',
        }}>
          <ActivityIndicator size="large" color={theme.primary} />
        </View>
      )}
    </>
  );
};

export default function App() {
  const handleBeforeLift = React.useCallback(async () => {
    try {
      const reviewed = await AsyncStorage.getItem('auri:onboarding-reviewed');
      if (reviewed) return;
      store.dispatch(resetOnboarding());
      await AsyncStorage.setItem('auri:onboarding-reviewed', 'true');
    } catch (error) {
      console.warn('Unable to reset onboarding state', error);
    }

    // Load active account from AsyncStorage if persisted state lacks userId
    try {
      const currentUserId = store.getState().auth.userId;
      if (!currentUserId) {
        const accountsStr = await AsyncStorage.getItem('@auri_accounts');
        if (accountsStr) {
          const accounts = JSON.parse(accountsStr);
          const activeAccount = accounts.find(acc => acc.isActive);
          if (activeAccount?.id) {
            store.dispatch(setUserId(activeAccount.id));
          }
        }
      }
    } catch (error) {
      console.warn('Unable to load active account', error);
    }
  }, []);

  return (
    <Provider store={store}>
      <PersistGate loading={null} persistor={persistor} onBeforeLift={handleBeforeLift}>
        <GestureHandlerRootView style={{ flex: 1 }}>
          <SafeAreaProvider>
            <ThemeProvider>
              <GlobalNotificationProvider>
                <AppContent />
              </GlobalNotificationProvider>
            </ThemeProvider>
          </SafeAreaProvider>
        </GestureHandlerRootView>
      </PersistGate>
    </Provider>
  );
}