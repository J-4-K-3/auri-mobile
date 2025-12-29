import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import ExploreScreen from '../screens/explore/ExploreScreen';
import { UserProfileScreen } from '../screens/explore/UserProfileScreen';

const Stack = createNativeStackNavigator();

export const ExploreStack = () => (
  <Stack.Navigator>
    <Stack.Screen name="Explore" component={ExploreScreen} options={{ headerShown: false }} />
    <Stack.Screen name="UserProfile" component={UserProfileScreen} options={{ title: 'Profile' }} />
  </Stack.Navigator>
);

