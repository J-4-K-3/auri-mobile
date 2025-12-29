import React, { useEffect } from 'react';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withRepeat,
  Easing,
} from 'react-native-reanimated';
import {
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { Avatar } from './Avatar';
import { colors } from "../theme/tokens";

// StoryRing.js
export const StoryRing = ({ uri, size = 72, isCurrentUser, showPlus }) => {
  const showPlusIcon = showPlus !== undefined ? showPlus : isCurrentUser;
  const rotation = useSharedValue(0);

  useEffect(() => {
    rotation.value = withRepeat(
      withTiming(360, { duration: 6000, easing: Easing.linear }),
      -1,
      false
    );
  }, [rotation]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  return (
    <Animated.View
      style={[{ padding: 3, borderRadius: size / 2, alignItems: "center" }, animatedStyle]}
    >
      <Avatar uri={uri} size={size} ring />
      {showPlusIcon && (
        <View
          style={{
            position: "absolute",
            bottom: -4,
            right: size / 4,
            backgroundColor: colors.peach,
            borderRadius: 12,
            padding: 2,
          }}
        >
          <Feather name="plus" size={14} color="#fff" />
        </View>
      )}
    </Animated.View>
  );
};
