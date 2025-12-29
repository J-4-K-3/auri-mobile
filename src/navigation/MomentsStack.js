import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import MomentsScreen from "../screens/moments/MomentsScreen";

const Stack = createNativeStackNavigator();

export const MomentsStack = () => (
  <Stack.Navigator>
    <Stack.Screen name="MomentsHome" component={MomentsScreen} options={{ headerShown: false }} />
  </Stack.Navigator>
);

export default MomentsStack;
