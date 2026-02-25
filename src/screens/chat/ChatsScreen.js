// ChatsScreen.js
import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useAppTheme } from "../../theme";
import { Input } from "../../components/Input";
import { spacing, colors } from "../../theme/tokens";

export const ChatsScreen = ({ navigation }) => {
  const theme = useAppTheme();
  const [activeTab, setActiveTab] = useState("Chats");

  const shopName = () => {
    navigation.navigate("ShopIntroStack");
  }

  const renderChatsTab = () => (
    <View style={styles.tabContent}>
      <Text style={[styles.developmentText, { color: theme.text }]}>
        Chat's is currently under development
      </Text>
    </View>
  );

  const renderRequestsTab = () => (
    <View style={styles.tabContent}>
      <Text style={[styles.developmentText, { color: theme.text }]}>
        Requests is currently under development
      </Text>
    </View>
  );

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[styles.container, { backgroundColor: theme.background }]}
    >
      {/* Header */}
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.text }]}>Chat</Text>
        <TouchableOpacity style={[styles.headerIcon, { backgroundColor: theme.card }]}>
          <Feather name="more-horizontal" size={20} color={theme.text} />
        </TouchableOpacity>
      </View>

      {/* Search Input */}
      <View style={styles.searchContainer}>
        <Input
          placeholder="Search the Chat..."
          placeholderTextColor={theme.subText}
        />
      </View>

      {/* Pill Tabs */}
      <View style={styles.tabsContainer}>
        <View style={[styles.pillContainer, { backgroundColor: theme.card }]}>
          <TouchableOpacity
            style={[
              styles.pillTab,
              activeTab === "Chats" && { backgroundColor: colors.peach },
            ]}
            onPress={() => setActiveTab("Chats")}
          >
            <Text
              style={[
                styles.pillText,
                { color: activeTab === "Chats" ? colors.white : theme.subText },
              ]}
            >
              Chats
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.pillTab,
              activeTab === "Requests" && { backgroundColor: colors.peach },
            ]}
            onPress={() => setActiveTab("Requests")}
          >
            <Text
              style={[
                styles.pillText,
                { color: activeTab === "Requests" ? colors.white : theme.subText },
              ]}
            >
              Requests
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Tab Content */}
      <ScrollView style={styles.content}>
        {activeTab === "Chats" ? renderChatsTab() : renderRequestsTab()}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
  },
  title: {
    fontSize: 26,
    fontWeight: "700",
    letterSpacing: 1,
  },
  headerIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  searchContainer: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    marginTop: spacing.md,
  },
  tabsContainer: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
  },
  pillContainer: {
    flexDirection: "row",
    borderRadius: 25,
    padding: 4,
    alignSelf: "flex-start",
  },
  pillTab: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.sm,
    borderRadius: 20,
  },
  pillText: {
    fontSize: 14,
    fontWeight: "600",
  },
  content: {
    flex: 1,
  },
  tabContent: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
  },
  developmentText: {
    fontSize: 16,
    fontWeight: "500",
  },
});

export default ChatsScreen;
