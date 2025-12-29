import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { ProfileScreen } from '../screens/profile/ProfileScreen';
import { EditProfileScreen } from '../screens/profile/EditProfileScreen';
import { SettingsScreen } from '../screens/profile/SettingsScreen';
import { SwitchAccountsScreen } from '../screens/profile/SwitchAccountsScreen';
import { FollowersScreen } from '../screens/profile/FollowersScreen';
import { TutorialScreen } from '../screens/auth/TutorialScreen';
import { PostDetailScreen } from '../screens/profile/PostDetailScreen';
import { AccountScreen } from '../screens/profile/AccountScreen';

const Stack = createNativeStackNavigator();

export const ProfileStack = () => (
  <Stack.Navigator>
    <Stack.Screen name="ProfileHome" component={ProfileScreen} options={{ headerShown: false }} />
    <Stack.Screen name="EditProfile" component={EditProfileScreen} options={{ headerShown: false }} />
    <Stack.Screen name="Settings" component={SettingsScreen} options={{ headerShown: false }} />
    <Stack.Screen name="Account" component={AccountScreen} options={{ headerShown: false }} />
    <Stack.Screen name="SwitchAccounts" component={SwitchAccountsScreen} options={{ headerShown: false }} />
    <Stack.Screen name="Followers" component={FollowersScreen} options={{ headerShown: false }} />
    <Stack.Screen name="Tutorial" component={TutorialScreen} options={{ headerShown: false }} />
    <Stack.Screen name="PostDetail" component={PostDetailScreen} options={{ headerShown: false }} />
  </Stack.Navigator>
);
