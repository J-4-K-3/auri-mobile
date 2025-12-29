import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useDispatch, useSelector } from "react-redux";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Swipeable } from "react-native-gesture-handler";
import { useAppTheme } from "../../theme";
import { spacing, colors, radii } from "../../theme/tokens";
import { Avatar } from "../../components/Avatar";
import { logout, setUserId } from "../../store/slices/authSlice";
import { upsertUser } from "../../store/slices/usersSlice";
import { resetSavedPostsForUser } from "../../store/slices/savedPostsSlice";
import { account, databases, APPWRITE_DATABASE_ID, COLLECTION_USERS_ID, Query } from "../../lib/Appwrite";

const ACCOUNTS_KEY = "@auri_accounts";

export const SwitchAccountsScreen = () => {
  const theme = useAppTheme();
  const navigation = useNavigation();
  const dispatch = useDispatch();
  const currentUserId = useSelector((state) => state.auth.userId);
  const usersById = useSelector((state) => state.users.byId);

  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadAccounts = async () => {
      try {
        const stored = await AsyncStorage.getItem(ACCOUNTS_KEY);
        if (stored) {
          const parsed = JSON.parse(stored);

          // Fetch existing user IDs from Appwrite to filter out deleted accounts
          try {
            const response = await databases.listDocuments(
              APPWRITE_DATABASE_ID,
              COLLECTION_USERS_ID,
              [Query.select(["$id"]), Query.limit(100)] // Adjust limit as needed
            );
            const existingUserIds = new Set(response.documents.map(doc => doc.$id));

            // Filter accounts to only include existing users
            const filteredAccounts = parsed.filter(acc => existingUserIds.has(acc.id));
            setAccounts(filteredAccounts);

            // Update AsyncStorage with filtered accounts
            if (filteredAccounts.length !== parsed.length) {
              await AsyncStorage.setItem(ACCOUNTS_KEY, JSON.stringify(filteredAccounts));
            }
          } catch (fetchError) {
            console.warn("Unable to fetch user IDs from Appwrite, using stored accounts:", fetchError);
            setAccounts(parsed);
          }
        } else {
          // Default to current user if no accounts stored
          const currentUser = usersById[currentUserId];
          if (currentUser) {
            const defaultAccounts = [{
              id: currentUserId,
              name: currentUser.name,
              avatarUri: currentUser.avatarUri,
              lastUsed: new Date().toISOString(),
              isActive: true,
            }];
            setAccounts(defaultAccounts);
            await AsyncStorage.setItem(ACCOUNTS_KEY, JSON.stringify(defaultAccounts));
          }
        }
      } catch (error) {
        console.error("Error loading accounts:", error);
      } finally {
        setLoading(false);
      }
    };

    loadAccounts();
  }, [currentUserId, usersById]);

  const handleBackPress = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    }
  }, [navigation]);

  const handleSwitchAccount = useCallback(async (accountToSwitch) => {
    if (accountToSwitch.id === currentUserId) {
      return; // Already active
    }

    Alert.alert(
      "Switch Account",
      "Are you sure you want to switch to this account?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Switch",
          onPress: async () => {
            try {
              // Step 1: Fetch the target account's data from Appwrite
              // This ensures we have the latest user data for the account we're switching to
              const userData = await account.get();
              if (userData) {
                // Upsert the user data to Redux (preserves existing data for this user)
                dispatch(upsertUser({
                  id: accountToSwitch.id,
                  ...userData,
                }));
              }

              // Step 2: Update account active status in AsyncStorage
              // This ensures the correct account is marked as active
              const updatedAccounts = accounts.map(acc => ({
                ...acc,
                isActive: acc.id === accountToSwitch.id,
                lastUsed: acc.id === accountToSwitch.id ? new Date().toISOString() : acc.lastUsed,
              }));
              setAccounts(updatedAccounts);
              await AsyncStorage.setItem(ACCOUNTS_KEY, JSON.stringify(updatedAccounts));

              // Step 3: Reset saved posts for the new user
              // This ensures each user has their own saved posts list
              dispatch(resetSavedPostsForUser({ userId: accountToSwitch.id }));

              // Step 4: Switch the auth state to the new account
              // This triggers Redux to persist the new userId
              dispatch(setUserId(accountToSwitch.id));

              // Step 5: Navigate to home
              // Smooth transition to home
              navigation.reset({
                index: 0,
                routes: [{ name: "Home" }],
              });
            } catch (error) {
              console.error("Error switching account:", error);
              Alert.alert("Error", "Unable to switch account. Please try again.");
            }
          },
        },
      ]
    );
  }, [accounts, currentUserId, dispatch, navigation]);

  const handleRemoveAccount = useCallback(async (accountId) => {
    if (accountId === currentUserId) {
      Alert.alert("Cannot Remove", "You cannot remove the currently active account.");
      return;
    }

    Alert.alert(
      "Remove Account",
      "Are you sure you want to remove this account?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove",
          style: "destructive",
          onPress: async () => {
            const updatedAccounts = accounts.filter(acc => acc.id !== accountId);
            setAccounts(updatedAccounts);
            await AsyncStorage.setItem(ACCOUNTS_KEY, JSON.stringify(updatedAccounts));
          },
        },
      ]
    );
  }, [accounts, currentUserId]);

  const handleAddAccount = useCallback(() => {
    Alert.alert(
      "Add Account",
      "This will log you out and take you to the login screen. Continue?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Continue",
          onPress: async () => {
            try {
              // Step 1: Ensure current account is saved in accounts list
              // This preserves the current account so it can be switched back to
              const currentUser = usersById[currentUserId];
              if (currentUser && currentUserId) {
                const accountExists = accounts.some(acc => acc.id === currentUserId);
                if (!accountExists) {
                  // Add current account to the list before logging out
                  const newAccount = {
                    id: currentUserId,
                    name: currentUser.name,
                    avatarUri: currentUser.avatarUri,
                    lastUsed: new Date().toISOString(),
                    isActive: true,
                  };
                  const updatedAccounts = [...accounts, newAccount];
                  await AsyncStorage.setItem(ACCOUNTS_KEY, JSON.stringify(updatedAccounts));
                }
              }

              // Step 2: Logout and navigate to auth
              dispatch(logout());
              navigation.reset({
                index: 0,
                routes: [{ name: "Auth" }],
              });
            } catch (error) {
              console.error("Error adding account:", error);
              Alert.alert("Error", "Unable to add account. Please try again.");
            }
          },
        },
      ]
    );
  }, [dispatch, navigation, currentUserId, usersById, accounts]);

  const formatLastUsed = (lastUsed) => {
    if (!lastUsed) return "";
    const date = new Date(lastUsed);
    const now = new Date();
    const diffDays = Math.floor((now - date) / (1000 * 60 * 60 * 24));
    if (diffDays === 0) return "Today";
    if (diffDays === 1) return "Yesterday";
    return `${diffDays} days ago`;
  };

  const renderAccount = ({ item }) => {
    const isActive = item.isActive;
    const lastUsedText = formatLastUsed(item.lastUsed);

    const renderRightActions = () => (
      <TouchableOpacity
        style={styles.deleteAction}
        onPress={() => handleRemoveAccount(item.id)}
      >
        <Feather name="trash-2" size={20} color={colors.white} />
        <Text style={styles.deleteText}>Delete</Text>
      </TouchableOpacity>
    );

    return (
      <Swipeable
        renderRightActions={!isActive ? renderRightActions : null}
        rightThreshold={40}
      >
        <View style={[styles.accountRow, isActive && styles.activeAccountRow]}>
          <TouchableOpacity
            style={styles.accountInfo}
            onPress={() => handleSwitchAccount(item)}
            disabled={isActive}
          >
            <Avatar uri={item.avatarUri} size={50} />
            <View style={styles.accountDetails}>
              <View style={styles.nameRow}>
                <Text style={[styles.accountName, { color: theme.text }]}>
                  {item.name}
                </Text>
                {isActive && (
                  <View style={styles.activeBadge}>
                    <Text style={styles.activeText}>Active</Text>
                  </View>
                )}
              </View>
              {lastUsedText && (
                <Text style={[styles.lastUsed, { color: theme.subText }]}>
                  Last used: {lastUsedText}
                </Text>
              )}
            </View>
          </TouchableOpacity>
        </View>
      </Swipeable>
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={styles.headerRow}>
          <TouchableOpacity
            onPress={handleBackPress}
            hitSlop={8}
            style={[styles.backButton, { borderColor: theme.border, backgroundColor: theme.card }]}
          >
            <Feather name="arrow-left" size={18} color={theme.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.text }]}>Switch Accounts</Text>
          <View style={styles.headerSpacer} />
        </View>
        <View style={styles.loadingContainer}>
          <Text style={[styles.loadingText, { color: theme.subText }]}>Loading accounts...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={styles.headerRow}>
        <TouchableOpacity
          onPress={handleBackPress}
          hitSlop={8}
          style={[styles.backButton, { borderColor: theme.border, backgroundColor: theme.card }]}
        >
          <Feather name="arrow-left" size={18} color={theme.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.text }]}>Switch Accounts</Text>
        <View style={styles.headerSpacer} />
      </View>

      <FlatList
        data={accounts}
        keyExtractor={(item) => item.id}
        renderItem={renderAccount}
        contentContainerStyle={styles.listContainer}
        ListFooterComponent={
          <View style={styles.addAccountContainer}>
            <TouchableOpacity
              style={[styles.addAccountButton, styles.addAccountButtonDisabled]}
              onPress={handleAddAccount}
              disabled={true}
            >
              <Feather name="plus" size={20} color={colors.peach} />
              <Text style={[styles.addAccountText, { color: colors.peach }]}>Add Account</Text>
            </TouchableOpacity>
            <Text style={[styles.comingSoonText, { color: theme.subText }]}>Coming soon</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.lg,
  },
  headerSpacer: {
    width: 36,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "700",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    fontSize: 16,
  },
  listContainer: {
    paddingBottom: spacing.xxl,
  },
  accountRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.card,
    backgroundColor: "rgba(255,255,255,0.04)",
    marginBottom: spacing.sm,
  },
  activeAccountRow: {
    borderWidth: 1,
    borderColor: colors.peach,
  },
  accountInfo: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  accountDetails: {
    marginLeft: spacing.md,
    flex: 1,
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: spacing.xs,
  },
  accountName: {
    fontSize: 16,
    fontWeight: "600",
    flex: 1,
  },
  activeBadge: {
    backgroundColor: colors.peach,
    borderRadius: radii.chip,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  activeText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: "600",
  },
  lastUsed: {
    fontSize: 12,
  },
  actionsRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  removeButton: {
    padding: spacing.sm,
  },
  addAccountContainer: {
    alignItems: "center",
    marginTop: spacing.md,
  },
  addAccountButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.xl,
    borderRadius: radii.card,
    backgroundColor: "rgba(255,255,255,0.04)",
  },
  addAccountButtonDisabled: {
    opacity: 0.5,
  },
  addAccountText: {
    fontSize: 16,
    fontWeight: "600",
    marginLeft: spacing.sm,
  },
  comingSoonText: {
    fontSize: 12,
    fontWeight: "500",
    marginTop: spacing.sm,
  },
  deleteAction: {
    backgroundColor: colors.red,
    justifyContent: "center",
    alignItems: "center",
    width: 80,
    borderRadius: radii.card,
    marginBottom: spacing.sm,
  },
  deleteText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: "600",
    marginTop: spacing.xs,
  },
});
