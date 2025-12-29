import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { ReelsScreen } from '../screens/reels/ReelsScreen';

const Stack = createNativeStackNavigator();

export const ReelsStack = () => (
  <Stack.Navigator>
    <Stack.Screen name="ReelsHome" component={ReelsScreen} options={{ headerShown: false }} />
  </Stack.Navigator>
);
