import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useSelector } from 'react-redux';
import { ProfileScreen } from '../screens/profile/ProfileScreen';
import { EditProfileScreen } from '../screens/profile/EditProfileScreen';
import { SettingsScreen } from '../screens/profile/SettingsScreen';
import { Games } from '../screens/profile/Games';
import { SwitchAccountsScreen } from '../screens/profile/SwitchAccountsScreen';
import { FollowersScreen } from '../screens/profile/FollowersScreen';
import { TutorialScreen } from '../screens/auth/TutorialScreen';
import { PostDetailScreen } from '../screens/profile/PostDetailScreen';
import { AccountScreen } from '../screens/profile/AccountScreen';
import { CartOrderScreen } from '../screens/profile/CartOrderScreen';
import LayoutSocial from '../layout/LayoutSocial';
import LayoutImmersive from '../layout/LayoutImmersive';

const Stack = createNativeStackNavigator();

export const ProfileStack = () => {
  const currentLayout = useSelector((state) => state.ui.layout);

  // Only show LayoutSocial when in 'social' layout mode
  const isSocialLayout = currentLayout === 'social';
  // Only show LayoutImmersive when in 'immersive' layout mode
  const isImmersiveLayout = currentLayout === 'immersive';

  // Default screens for non-social, non-immersive layouts (compact, pulse, canvas, default)
  const defaultScreens = [
    <Stack.Screen 
      key="ProfileHome" 
      name="ProfileHome" 
      component={ProfileScreen} 
      options={{ headerShown: false }} 
    />,
    <Stack.Screen 
      key="EditProfile" 
      name="EditProfile" 
      component={EditProfileScreen} 
      options={{ headerShown: false }} 
    />,
    <Stack.Screen 
      key="Settings" 
      name="Settings" 
      component={SettingsScreen} 
      options={{ headerShown: false }} 
    />,
    <Stack.Screen 
      key="Games" 
      name="Games" 
      component={Games} 
      options={{ headerShown: false }} 
    />,
    <Stack.Screen 
      key="Account" 
      name="Account" 
      component={AccountScreen} 
      options={{ headerShown: false }} 
    />,
    <Stack.Screen 
      key="SwitchAccounts" 
      name="SwitchAccounts" 
      component={SwitchAccountsScreen} 
      options={{ headerShown: false }} 
    />,
    <Stack.Screen 
      key="Followers" 
      name="Followers" 
      component={FollowersScreen} 
      options={{ headerShown: false }} 
    />,
    <Stack.Screen 
      key="Tutorial" 
      name="Tutorial" 
      component={TutorialScreen} 
      options={{ headerShown: false }} 
    />,
    <Stack.Screen 
      key="PostDetail" 
      name="PostDetail" 
      component={PostDetailScreen} 
      options={{ headerShown: false }} 
    />,
    <Stack.Screen 
      key="CartOrder" 
      name="CartOrder" 
      component={CartOrderScreen} 
      options={{ headerShown: false }} 
    />,
  ];

  // Social layout screens
  const socialScreens = [
    <Stack.Screen 
      key="SocialLayout" 
      name="SocialLayout" 
      component={LayoutSocial} 
      options={{ headerShown: false }} 
    />,
    <Stack.Screen 
      key="Settings" 
      name="Settings" 
      component={SettingsScreen} 
      options={{ headerShown: false }} 
    />,
    <Stack.Screen 
      key="SwitchAccounts" 
      name="SwitchAccounts" 
      component={SwitchAccountsScreen} 
      options={{ headerShown: false }} 
    />,
  ];

  // Immersive layout screens
  const immersiveScreens = [
    <Stack.Screen 
      key="ImmersiveLayout" 
      name="ImmersiveLayout" 
      component={LayoutImmersive} 
      options={{ headerShown: false }} 
    />,
    <Stack.Screen 
      key="Settings" 
      name="Settings" 
      component={SettingsScreen} 
      options={{ headerShown: false }} 
    />,
    <Stack.Screen 
      key="SwitchAccounts" 
      name="SwitchAccounts" 
      component={SwitchAccountsScreen} 
      options={{ headerShown: false }} 
    />,
  ];

  return (
    <Stack.Navigator>
      {isSocialLayout ? socialScreens : isImmersiveLayout ? immersiveScreens : defaultScreens}
    </Stack.Navigator>
  );
};
