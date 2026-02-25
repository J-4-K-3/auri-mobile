import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { View, TouchableOpacity, Animated } from "react-native";
import { Feather } from "@expo/vector-icons";
import Home from "./layout_social/Home";
import Profile from "./layout_social/Profile";
import Create from "./layout_social/Create";
import Search from "./layout_social/Search";
import { ReelsStack } from "../navigation/ReelsStack";
import { useAppTheme } from "../theme";
import { colors } from "../theme/tokens";

const Tab = createBottomTabNavigator();

const CustomTabBar = React.memo(({ state, descriptors, navigation }) => {
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const animatedValues = React.useRef(
    state.routes.map(() => new Animated.Value(0)),
  ).current;

  React.useEffect(() => {
    state.routes.forEach((route, index) => {
      const isFocused = state.index === index;
      Animated.timing(animatedValues[index], {
        toValue: isFocused ? 1 : 0,
        duration: 300,
        useNativeDriver: true,
      }).start();
    });
  }, [state.index, animatedValues]);

  const getIcon = (name) => {
    switch (name) {
      case "Home":
        return "home";
      case "Search":
        return "search";
      case "Create":
        return "plus";
      case "Reels":
        return "play-circle";
      case "Profile":
        return "user";
      default:
        return "circle";
    }
  };

  return (
    <View
      style={{
        flexDirection: "row",
        backgroundColor: theme.card,
        borderTopWidth: 1,
        borderTopColor: theme.border,
        paddingBottom: Math.max(insets.bottom, 4),
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 4,
      }}
    >
      {state.routes.map((route, index) => {
        const isFocused = state.index === index;
        const isCreate = route.name === "Create";
        const scale = animatedValues[index].interpolate({
          inputRange: [0, 1],
          outputRange: [0.9, 1],
        });

        return (
          <TouchableOpacity
            key={route.key}
            onPress={() => navigation.navigate(route.name)}
            style={{
              flex: 1,
              alignItems: "center",
              justifyContent: "center",
              paddingVertical: 8,
            }}
          >
            <Animated.View
              style={{
                width: 50,
                height: 50,
                borderRadius: 25,
                backgroundColor: isFocused ? colors.peach : "transparent",
                alignItems: "center",
                justifyContent: "center",
                marginBottom: 4,
                transform: [{ scale }],
              }}
            >
              <Feather
                name={getIcon(route.name)}
                size={isCreate ? 30 : 27}
                color={isFocused ? "white" : theme.subText}
              />
            </Animated.View>
          </TouchableOpacity>
        );
      })}
    </View>
  );
});

export default function LayoutSocial() {
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();

  return (
    <Tab.Navigator
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{
        headerShown: false,
      }}
    >
      <Tab.Screen name="Home" component={Home} options={{ title: "Home" }} />
      <Tab.Screen
        name="Search"
        component={Search}
        options={{ title: "Search" }}
      />
      <Tab.Screen
        name="Create"
        component={Create}
        options={{ title: "Create" }}
      />
      <Tab.Screen
        name="Reels"
        component={ReelsStack}
        options={{ title: "Reels" }}
      />
      <Tab.Screen
        name="Profile"
        component={Profile}
        options={{ title: "Profile" }}
      />
    </Tab.Navigator>
  );
}
