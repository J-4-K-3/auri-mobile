import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import ShopIntroFlow from "../components/ShopIntroFlow";
import ProductView from "../components/ProductView";

const Stack = createNativeStackNavigator();

export const ShopIntroStack = () => (
  <Stack.Navigator
    screenOptions={{
      headerShown: false,
      presentation: "fullScreenModal",
      animation: "fade",
    }}
  >
    <Stack.Screen name="ShopIntroFlow">
      {(props) => <ShopIntroFlow {...props} />}
    </Stack.Screen>
    <Stack.Screen 
      name="ProductView" 
      component={ProductView}
      options={{
        presentation: "fullScreenModal",
        animation: "fade",
      }}
    />
  </Stack.Navigator>
);
