// ChatsScreen.js
import React, { useState } from "react";
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  TextInput,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useSelector } from "react-redux";
import { spacing, colors, gradients } from "../../theme/tokens";
import { useAppTheme } from "../../theme";
import { LinearGradient } from "expo-linear-gradient";

export const ChatsScreen = ({ navigation }) => {
  const theme = useAppTheme();
  const chats = useSelector((state) => state.chat.chats);
  const users = useSelector((state) => state.users.byId);

  const [activeTab, setActiveTab] = useState("All");

  const filteredChats = chats.filter((chat) => {
    if (activeTab === "All") return true;
    if (activeTab === "Group") return chat.isGroup;
    if (activeTab === "Requests") return chat.isRequest;
    return true;
  });

  const renderChat = ({ item }) => {
    const partnerId = item.participants.find((id) => id !== "you");
    const partner = users[partnerId] || {};
    const lastMessage =
      item.messages && item.messages.length > 0
        ? item.messages[item.messages.length - 1]
        : {};

    return (
      <TouchableOpacity
        style={[styles.chatRow, { backgroundColor: theme.background }]}
        onPress={() => navigation.navigate("Thread", { chatId: item.id })}
      >
        <View style={[styles.avatar, { backgroundColor: theme.border }]} />
        <View style={styles.chatContent}>
          <Text style={[styles.chatName, { color: theme.text }]}>
            {partner.name || "Auri Friend"}
          </Text>
          <Text
            style={[
              styles.chatMessage,
              { color: theme.subText },
              lastMessage.isTyping && {
                fontStyle: "italic",
                color: colors.peach,
              },
            ]}
            numberOfLines={1}
          >
            {lastMessage.isTyping
              ? "typing..."
              : lastMessage.payload || "No messages yet"}
          </Text>
        </View>
        <View style={styles.chatMeta}>
          <Text style={[styles.timestamp, { color: theme.subText }]}>2m ago</Text>
          {item.unreadCount > 0 && (
            <View style={styles.unreadBadge}>
              <Text style={styles.unreadText}>{item.unreadCount}</Text>
            </View>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[styles.container, { backgroundColor: theme.background }]}
    >
      {/*<View style={styles.header}>
        <Text style={styles.title}>Chats</Text>
        <TextInput placeholder="Search" style={styles.searchInput} />
      </View>

      <View style={styles.tabs}>
        {["All", "Group", "Requests"].map((tab) => (
          <TouchableOpacity key={tab} onPress={() => setActiveTab(tab)}>
            {activeTab === tab ? (
              <LinearGradient
                colors={gradients.warm}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.activeTab}
              >
                <Text style={styles.activeTabText}>{tab}</Text>
              </LinearGradient>
            ) : (
              <View style={styles.inactiveTab}>
                <Text style={styles.inactiveTabText}>{tab}</Text>
              </View>
            )}
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={filteredChats}
        renderItem={renderChat}
        keyExtractor={(item) => item.id}
        ItemSeparatorComponent={() => (
          <View style={{ height: 1, backgroundColor: colors.slate700 }} />
        )}
      />

      <TouchableOpacity activeOpacity={0.8} style={styles.fab}>
        <LinearGradient
          colors={gradients.warm}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.fabInner}
        >
          <Feather name="more-horizontal" size={24} color={colors.white} />
        </LinearGradient>
      </TouchableOpacity>*/}
      <Text
        style={{ color: theme.subText, alignSelf: "center", marginTop: 50 }}
      >
        Chat's coming soon
      </Text>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.slate900,
  },
  header: {
    padding: spacing.lg,
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    color: colors.white,
  },
  searchInput: {
    marginTop: spacing.md,
    padding: 15,
    backgroundColor: colors.slate700,
    borderRadius: 10,
    color: colors.white,
    fontSize: 16,
  },
  headerIcons: {
    flexDirection: "row",
    gap: spacing.lg,
  },
  tabs: {
    flexDirection: "row",
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  activeTab: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: 20,
  },
  activeTabText: {
    color: colors.white,
    fontWeight: "600",
  },
  inactiveTab: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.slate700,
  },
  inactiveTabText: {
    color: colors.slate100,
  },
  chatRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: spacing.lg,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.slate700,
    marginRight: spacing.md,
  },
  chatContent: {
    flex: 1,
  },
  chatName: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.white,
  },
  chatMessage: {
    fontSize: 14,
    color: colors.slate100,
    marginTop: 2,
  },
  chatMeta: {
    alignItems: "flex-end",
    gap: 4,
  },
  timestamp: {
    fontSize: 12,
    color: colors.slate100,
  },
  unreadBadge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.peach,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 6,
  },
  unreadText: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.white,
  },
  fab: {
    position: "absolute",
    bottom: 24,
    right: 24,
  },
  fabInner: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
  },
});
