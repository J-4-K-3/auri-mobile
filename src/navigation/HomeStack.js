import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { HomeScreen } from "../screens/home/HomeScreen";
import { PostDetailsScreen } from "../screens/home/PostDetailsScreen";
import { CommentsScreen } from "../screens/home/CommentsScreen";
import { RepliesScreen } from "../screens/home/RepliesScreen";
import { NotificationsScreen } from "../screens/home/NotificationsScreen";
import StoriesViewerScreen from "../screens/stories/StoriesViewerScreen";
import ExploreScreen from "../screens/explore/ExploreScreen";
import { UserProfileScreen } from "../screens/explore/UserProfileScreen";
import ShopScreen from "../screens/home/ShopScreen";

const Stack = createNativeStackNavigator();

export const HomeStack = () => (
  <Stack.Navigator>
    <Stack.Screen
      name="Home"
      component={HomeScreen}
      options={{ headerShown: false }}
    />
    <Stack.Screen
      name="PostDetails"
      component={PostDetailsScreen}
      options={{ title: "Post" }}
    />
    <Stack.Screen
      name="Comments"
      component={CommentsScreen}
      options={{ presentation: "modal", title: "Comments", headerShown: false }}
    />
    <Stack.Screen
      name="Replies"
      component={RepliesScreen}
      options={{ presentation: "modal", title: "Replies", headerShown: false }}
    />
    <Stack.Screen
      name="Notifications"
      component={NotificationsScreen}
      options={{ headerShown: false }}
    />
    <Stack.Screen
      name="Explore"
      component={ExploreScreen}
      options={{ headerShown: false }}
    />
    <Stack.Screen
      name="UserProfile"
      component={UserProfileScreen}
      options={{ headerShown: false }}
    />
    <Stack.Screen
      name="Shop"
      component={ShopScreen}
      options={{ headerShown: false }}
    />
    <Stack.Screen
      name="StoriesViewer"
      component={StoriesViewerScreen}
      options={{ headerShown: false, presentation: "fullScreenModal" }}
    />
  </Stack.Navigator>
);
