import React, { useRef, useEffect } from "react";
import { View, StyleSheet, TouchableOpacity, Text, LayoutAnimation, Platform, UIManager } from "react-native";
import Animated, { useSharedValue, useAnimatedStyle, withTiming } from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { colors, spacing, typography } from "../theme/tokens";

// Enable LayoutAnimation on Android
if (Platform.OS === "android" && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const TAB_WIDTH = 96; // Fixed width for each tab

export default function AnimatedTabBackground({
  tabs = ["Feeds", "Moments"],
  activeTab,
  onTabPress,
  activeColor = colors.peach,
  inactiveColor = "#F3F4F6",
  containerStyle,
}) {
  const translateX = useSharedValue(0);

  // Update animation when active tab changes
  useEffect(() => {
    const targetIndex = tabs.indexOf(activeTab);
    const targetPosition = targetIndex * TAB_WIDTH;
    
    // Use LayoutAnimation for smooth transition on both platforms
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    
    // Animate the pill position
    translateX.value = withTiming(targetPosition, {
      duration: 250,
    });
  }, [activeTab, tabs]);

  const pillAnimatedStyle = useAnimatedStyle(() => {
    return {
      transform: [
        {
          translateX: translateX.value,
        },
      ],
    };
  });

  return (
    <View style={[styles.container, { backgroundColor: inactiveColor }, containerStyle]}>
      {/* Animated Pill Background */}
      <Animated.View
        style={[
          styles.pill,
          pillAnimatedStyle,
          { backgroundColor: activeColor },
        ]}
      />

      {/* Tab Buttons */}
      {tabs.map((tab) => {
        const isActive = activeTab === tab;
        return (
          <TouchableOpacity
            key={tab}
            style={[styles.tabButton, { width: TAB_WIDTH }]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              onTabPress(tab);
            }}
            activeOpacity={0.8}
          >
              <Text
                style={[
                  styles.tabText,
                  {
                    color: isActive ? "#FFFFFF" : "#6B7280",
                  },
                ]}
              >
              {tab}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 20,
    padding: 4,
    height: 44,
  },
  pill: {
    position: "absolute",
    width: 96,
    height: 36,
    borderRadius: 18,
    top: 4,
    left: 4,
  },
  tabButton: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: spacing.xs + 2,
    paddingHorizontal: spacing.sm,
    height: 36,
    zIndex: 1,
  },
  tabText: {
    ...typography.body,
    fontWeight: "600",
    fontSize: 14,
    letterSpacing: 0.5,
  },
});

