import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { LoginScreen } from '../screens/auth/LoginScreen';
import ForgotPass from '../screens/auth/ForgotPass';
import { SignupCredsScreen } from '../screens/auth/SignupCredsScreen';
import { SignupProfileScreen } from '../screens/auth/SignupProfileScreen';
import { TutorialScreen } from '../screens/auth/TutorialScreen';

const Stack = createNativeStackNavigator();

export const AuthStack = () => (
  <Stack.Navigator>
    <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
    <Stack.Screen name="ForgotPass" component={ForgotPass} options={{ headerShown: false }} />
    <Stack.Screen name="SignupCreds" component={SignupCredsScreen} options={{ headerShown: false }} />
    <Stack.Screen name="SignupProfile" component={SignupProfileScreen} options={{ headerShown: false }} />
    <Stack.Screen name="Tutorial" component={TutorialScreen} options={{ headerShown: false }} />
  </Stack.Navigator>
);

