import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { ChatsScreen } from '../screens/chat/ChatsScreen';
import { ThreadScreen } from '../screens/chat/ThreadScreen';

const Stack = createNativeStackNavigator();

export const ChatStack = () => (
  <Stack.Navigator>
    <Stack.Screen name="Chats" component={ChatsScreen} options={{ headerShown: false }} />
    <Stack.Screen name="Thread" component={ThreadScreen} options={{ headerShown: false }} />
  </Stack.Navigator>
);

