import 'react-native-gesture-handler';
import React, { useEffect } from 'react';
import { Platform } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Provider } from 'react-redux';
import { PersistGate } from 'redux-persist/integration/react';
import * as NavigationBar from 'expo-navigation-bar';
import * as SystemUI from 'expo-system-ui';
import { setStatusBarBackgroundColor } from 'expo-status-bar';
import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { store, persistor } from './src/store';
import { resetOnboarding, setUserId } from './src/store/slices/authSlice';
import { ThemeProvider, useAppTheme } from './src/theme';
import { AppNavigator } from './src/navigation';
import { useRegisterPushNotifications } from './src/hooks/useRegisterPushNotifications';
import { useUpdateCheck } from './src/hooks/useUpdateCheck';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

const AppContent = () => {
  const theme = useAppTheme();
  useRegisterPushNotifications();
  useUpdateCheck(); // Check for OTA updates on app load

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

  return <AppNavigator />;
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
              <AppContent />
            </ThemeProvider>
          </SafeAreaProvider>
        </GestureHandlerRootView>
      </PersistGate>
    </Provider>
  );
}
