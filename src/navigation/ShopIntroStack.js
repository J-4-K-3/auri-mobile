import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import ShopIntroFlow from "../components/ShopIntroFlow";
import ProductView from "../components/ProductView";
import DigitalView from "../components/DigitalView";
import SearchResultScreen from "../components/searchResult";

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
    <Stack.Screen
      name="DigitalView"
      component={DigitalView}
      options={{
        presentation: "fullScreenModal",
        animation: "fade",
      }}
    />
    <Stack.Screen
      name="searchResult"
      component={SearchResultScreen}
      options={{
        presentation: "fullScreenModal",
        animation: "fade",
      }}
    />
  </Stack.Navigator>
);
