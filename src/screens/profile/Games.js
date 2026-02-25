import React from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useAppTheme } from "../../theme";
import { spacing, colors, radii } from "../../theme/tokens";

export const Games = () => {
  const theme = useAppTheme();
  const navigation = useNavigation();

  const handleBackPress = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    }
  };

  const handleLearnMore = () => {
    Alert.alert(
      "Learn about Fun Rewards",
      "Fun Rewards is our way of saying thanks to our amazing community! Play simple mini-games for entertainment and earn $0.50 via PayPal as a token of appreciation. The more our community grows, the more rewards we'll be able to share. No promises, just genuine appreciation for being part of Auri."
    );
  };

  return (
    <SafeAreaView
      edges={["top", "left", "right"]}
      style={{ flex: 1, backgroundColor: theme.background }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: spacing.md }}>
        <TouchableOpacity
          onPress={handleBackPress}
          hitSlop={8}
          style={{
            width: 36,
            height: 36,
            borderRadius: 18,
            borderWidth: 1,
            borderColor: theme.border,
            backgroundColor: theme.card,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Feather name="arrow-left" size={18} color={theme.text} />
        </TouchableOpacity>
        <Text style={{ fontSize: 20, fontWeight: "700", color: theme.text }}>Mini Games</Text>
        <TouchableOpacity
          hitSlop={8}
          style={{
            width: 36,
            height: 36,
            borderRadius: 18,
            borderWidth: 1,
            borderColor: theme.border,
            backgroundColor: theme.card,
            alignItems: "center",
            justifyContent: "center",
            opacity: 0.75
          }}
        >
          <Feather name="dollar-sign" size={18} color={theme.text} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={{ padding: spacing.xl, gap: spacing.xl }}>
        {/*<Text style={{ fontSize: 16, lineHeight: 24, color: theme.text, textAlign: "center" }}>
          Play mini-games for fun and earn small rewards as a thank you for being part of our growing community!
        </Text>

        <Text style={{ fontSize: 14, lineHeight: 20, color: theme.subText, textAlign: "center" }}>
          Enjoy simple, relaxing mini-games designed for entertainment and a quick break from the day. As a token of appreciation, earn $0.50 via PayPal for your time and participation.
        </Text>

        <Text style={{ fontSize: 14, lineHeight: 20, color: theme.subText, textAlign: "center" }}>
          The more our community grows, the more rewards and features we'll be able to share with you. This is our way of saying thanks for being here. No promises, just genuine appreciation for our Auri community.
        </Text>*/}

        <View style={{
          borderWidth: 1,
          borderColor: "rgba(255,255,255,0.2)",
          borderRadius: radii.card,
          padding: spacing.xl,
          backgroundColor: "rgba(255,255,255,0.05)",
          alignItems: "center",
          gap: spacing.md,
        }}>
          <Feather name="slack" size={48} color={theme.subText} />
          <Text style={{ fontSize: 18, fontWeight: "600", color: theme.text, textAlign: "center" }}>
            Games Coming Soon!
          </Text>
          <Text style={{ fontSize: 14, color: theme.subText, textAlign: "center" }}>
            We're working on bringing you fun mini-games. Here are some ideas for what we have in mind:
          </Text>
          <View style={{ gap: spacing.sm, alignSelf: "stretch" }}>
            <Text style={{ fontSize: 14, color: theme.subText }}>• Tic-Tac-Toe</Text>
            <Text style={{ fontSize: 14, color: theme.subText }}>• Memory Card Game</Text>
            <Text style={{ fontSize: 14, color: theme.subText }}>• Snake</Text>
            <Text style={{ fontSize: 14, color: theme.subText }}>• Puzzle Slider</Text>
            <Text style={{ fontSize: 14, color: theme.subText }}>• Word Guessing Game</Text>
            <Text style={{ fontSize: 14, color: theme.subText }}>• Simple Trivia</Text>
          </View>
        </View>

        <TouchableOpacity
          style={{
            borderWidth: 1,
            borderColor: colors.peach,
            borderRadius: radii.card,
            paddingVertical: spacing.md,
            alignItems: "center",
          }}
          onPress={handleLearnMore}
        >
          <Text style={{ fontSize: 14, fontWeight: "600", color: colors.peach }}>
            Learn about this
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
};