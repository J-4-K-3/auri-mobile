import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SplashScreen } from '../screens/splash/SplashScreen';
import { OnboardingScreen } from '../screens/onboarding/OnboardingScreen';
import { AuthStack } from './AuthStack';
import { MainTabs } from './MainTabs';
import { CreateModal } from '../screens/create/CreateModal';
import { StoriesViewerScreen } from '../screens/stories/StoriesViewerScreen';
import { ShopIntroStack } from './ShopIntroStack';

const Stack = createNativeStackNavigator();

export const RootStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="Splash" component={SplashScreen} />
    <Stack.Screen name="Onboarding" component={OnboardingScreen} />
    <Stack.Screen name="Auth" component={AuthStack} />
    <Stack.Screen name="Main" component={MainTabs} />
    <Stack.Screen name="ShopIntroStack" component={ShopIntroStack} />
    <Stack.Group screenOptions={{ presentation: 'transparentModal' }}>
      <Stack.Screen name="CreateModal" component={CreateModal} />
    </Stack.Group>
    <Stack.Group screenOptions={{ presentation: 'containedTransparentModal', headerShown: false }}>
      <Stack.Screen name="StoriesViewer" component={StoriesViewerScreen} />
    </Stack.Group>
  </Stack.Navigator>
);

