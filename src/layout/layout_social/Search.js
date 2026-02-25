import React, { useEffect, useRef, useState } from "react";
import { View, TextInput, StyleSheet, Animated, Keyboard } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useAppTheme } from "../../theme";
import { spacing, radii } from "../../theme/tokens";

const PLACEHOLDERS = [
  "Search people",
  "Explore places",
  "Find moments",
  "Discover ideas",
  "Try “#AuriPremium”",
];

export default function Search() {
  const theme = useAppTheme();

  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);

  const opacity = useRef(new Animated.Value(1)).current;
  const intervalRef = useRef(null);

  // Start placeholder carousel
  const startCarousel = () => {
    stopCarousel();

    intervalRef.current = setInterval(() => {
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0,
          duration: 220,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 220,
          useNativeDriver: true,
        }),
      ]).start();

      setIndex((i) => (i + 1) % PLACEHOLDERS.length);
    }, 2800);
  };

  const stopCarousel = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  useEffect(() => {
    if (!query) {
      startCarousel();
    } else {
      stopCarousel();
    }

    return stopCarousel;
  }, [query]);

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: theme.background }]}
      edges={["top", "left", "right"]}
    >
      <View style={styles.center}>
        <View style={[styles.searchBox, { backgroundColor: theme.card }]}>
          <Feather name="search" size={18} color={theme.subText} />

          <TextInput
            value={query}
            onChangeText={setQuery}
            style={[styles.input, { color: theme.text }]}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
            onSubmitEditing={Keyboard.dismiss}
          />

          {!query && (
            <Animated.Text
              pointerEvents="none"
              style={[
                styles.placeholder,
                {
                  opacity,
                  color: theme.subText,
                },
              ]}
            >
              {PLACEHOLDERS[index]}
            </Animated.Text>
          )}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  center: {
    flex: 1,
    paddingHorizontal: spacing.lg,
  },

  searchBox: {
    height: 54,
    borderRadius: radii.input,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.lg,
    marginTop: spacing.md,
  },

  input: {
    flex: 1,
    fontSize: 16,
    marginLeft: spacing.sm,
  },

  placeholder: {
    position: "absolute",
    left: 52,
    fontSize: 16,
  },
});
