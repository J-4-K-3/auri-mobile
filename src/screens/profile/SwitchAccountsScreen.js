import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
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
import { loginSuccess, setUserId } from "../../store/slices/authSlice";
import { upsertUser } from "../../store/slices/usersSlice";
import { resetSavedPostsForUser } from "../../store/slices/savedPostsSlice";
import {
  databases,
  APPWRITE_DATABASE_ID,
  COLLECTION_USERS_ID,
  account,
} from "../../lib/Appwrite";
import {
  getUserAccounts,
  deleteUserAccount,
  updateAccountLastActive,
  setActiveAccountId,
  getActiveAccountId,
  fixAccountPermissions,
  ensureOwnerAccountExists,
  createUserAccount,
} from "../../lib/Auth";
import {
  getAccountCredentials,
  saveAccountCredentials,
} from "../../lib/secureStorage";

const ACCOUNTS_CACHE_KEY = "@auri_accounts_cache";
const ACTIVE_ACCOUNT_KEY = "@auri_active_account_id";
const MAX_ACCOUNTS = 5;

export const SwitchAccountsScreen = () => {
  const theme = useAppTheme();
  const navigation = useNavigation();
  const dispatch = useDispatch();
  const currentUserId = useSelector((state) => state.auth.userId);
  const usersById = useSelector((state) => state.users.byId);

  const [accounts, setAccounts] = useState([]);
  const [activeAccountId, setActiveAccountIdState] = useState(null);
  const [loading, setLoading] = useState(true);
  const [headerTapCount, setHeaderTapCount] = useState(0);

  // Load accounts and active account on mount
  useEffect(() => {
    loadAccounts();
  }, [currentUserId]);

  const loadAccounts = async () => {
    if (!currentUserId) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);

      // Step 1: Ensure owner account exists (creates primary account if missing)
      const currentUser = usersById[currentUserId];
      if (currentUser) {
        try {
          await ensureOwnerAccountExists(currentUserId, currentUser);
        } catch (ensureError) {
          console.warn("Failed to ensure owner account exists:", ensureError);
        }
      }

      // Step 2: Fetch ALL accounts from Appwrite (not filtered by ownerId)
      // This shows all accounts created on this device
      const allAccounts = await getUserAccounts();

      // Step 3: Get active account from AsyncStorage
      let storedActiveId = await getActiveAccountId();
      const storedActiveIdRaw = await AsyncStorage.getItem(ACTIVE_ACCOUNT_KEY);
      if (storedActiveIdRaw) {
        storedActiveId = storedActiveIdRaw;
      }

      // If no active account stored, set the first account as active
      const activeId =
        storedActiveId ||
        (allAccounts.length > 0
          ? allAccounts[0].$id || allAccounts[0].id
          : null);

      // Set active account if not set
      if (!storedActiveId && activeId) {
        await setActiveAccountId(activeId);
        await AsyncStorage.setItem(ACTIVE_ACCOUNT_KEY, activeId);
      }

      setAccounts(allAccounts);
      setActiveAccountIdState(activeId);

      // Update AsyncStorage cache with all accounts
      await AsyncStorage.setItem(
        ACCOUNTS_CACHE_KEY,
        JSON.stringify(allAccounts),
      );
    } catch (error) {
      console.error("Error loading accounts:", error);

      // Try loading from cache as fallback
      try {
        const cached = await AsyncStorage.getItem(ACCOUNTS_CACHE_KEY);
        if (cached) {
          const cachedAccounts = JSON.parse(cached);
          setAccounts(cachedAccounts);

          const activeId = await getActiveAccountId();
          const activeIdRaw = await AsyncStorage.getItem(ACTIVE_ACCOUNT_KEY);
          const finalActiveId =
            activeId ||
            activeIdRaw ||
            (cachedAccounts.length > 0
              ? cachedAccounts[0].$id || cachedAccounts[0].id
              : null);

          setActiveAccountIdState(finalActiveId);
        }
      } catch (cacheError) {
        console.warn("Failed to load from cache:", cacheError);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleBackPress = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    }
  }, [navigation]);

  // Secret debug feature: tap header 5 times to fix account permissions
  const handleHeaderTap = useCallback(async () => {
    const newCount = headerTapCount + 1;
    setHeaderTapCount(newCount);

    if (newCount >= 5) {
      setHeaderTapCount(0);

      Alert.alert(
        "Fix Account Permissions",
        "This will update permissions on all accounts so they can be seen by all users on this device. Continue?",
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Fix",
            onPress: async () => {
              try {
                setLoading(true);
                const fixedCount = await fixAccountPermissions();
                Alert.alert(
                  "Success",
                  `Fixed permissions on ${fixedCount} accounts. Please restart the app and check Switch Accounts screen.`,
                );
                // Reload accounts
                await loadAccounts();
              } catch (error) {
                console.error("Failed to fix permissions:", error);
                Alert.alert(
                  "Error",
                  "Failed to fix permissions. Check console for details.",
                );
              } finally {
                setLoading(false);
              }
            },
          },
        ],
      );
    }
  }, [headerTapCount]);

  const handleSwitchAccount = useCallback(
    async (accountItem) => {
      const accountId = accountItem.$id || accountItem.id;

      if (accountId === activeAccountId) {
        return; // Already active
      }

      Alert.alert("Switch Account", `Switch to "${accountItem.username}"?`, [
        { text: "Cancel", style: "cancel" },
        {
          text: "Switch",
          onPress: async () => {
            try {
              // Get stored credentials for this account
              const credentials = await getAccountCredentials(accountId);

              if (!credentials) {
                Alert.alert(
                  "Credentials Required",
                  "Please enter your password to switch to this account.",
                  [
                    { text: "Cancel", style: "cancel" },
                    {
                      text: "Enter Password",
                      onPress: async () => {
                        Alert.prompt(
                          "Enter Password",
                          "Enter the password for this account:",
                          async (password) => {
                            if (password) {
                              await performSwitch(
                                accountItem,
                                accountItem.email || credentials?.email,
                                password,
                              );
                            }
                          },
                          "secure-text",
                        );
                      },
                    },
                  ],
                );
                return;
              }

              await performSwitch(
                accountItem,
                credentials.email,
                credentials.password,
              );
            } catch (error) {
              console.error("Error switching account:", error);
              Alert.alert(
                "Error",
                "Unable to switch account. Please try again.",
              );
            }
          },
        },
      ]);
    },
    [activeAccountId, accounts, dispatch, navigation],
  );

  const performSwitch = async (accountItem, email, password) => {
    try {
      // Step 0: Trim password just in case
      password = password.trim();

      // Step 1: Logout current session (current device only)
      await account.deleteSession("current");

      // Step 2: Login to the new account
      await account.createEmailPasswordSession(email, password);

      // Step 3: Fetch user info
      const user = await account.get();

      // Step 4: Update Redux state
      dispatch(loginSuccess({ userId: user.$id }));
      dispatch(
        upsertUser({
          id: user.$id,
          name: user.name || accountItem.username,
          email: user.email || accountItem.email,
          avatarUri: accountItem.avatarUri || null,
          bio: "",
          location: "",
          city: "",
          status: "",
          interests: [],
          followers: [],
          following: [],
        }),
      );

      // Step 5: Reset user-specific data
      dispatch(resetSavedPostsForUser({ userId: user.$id }));

      // Step 6: Save active account to AsyncStorage
      const newActiveId = accountItem.$id || accountItem.id;
      await AsyncStorage.setItem(ACTIVE_ACCOUNT_KEY, newActiveId);
      setActiveAccountIdState(newActiveId);

      // Step 7: Reload accounts to reflect active account
      await loadAccounts();

      // Step 8: Navigate back
      if (navigation.canGoBack()) {
        navigation.goBack();
      }
    } catch (error) {
      console.error("Error in performSwitch:", error);
      Alert.alert(
        "Switch Failed",
        "Could not switch accounts. Check password or network and try again.",
      );
    }
  };

  const handleRemoveAccount = useCallback(
    async (account) => {
      const accountId = account.$id || account.id;
      const isActive = accountId === activeAccountId;

      if (isActive) {
        Alert.alert(
          "Cannot Remove",
          "You cannot remove the currently active account.",
        );
        return;
      }

      Alert.alert(
        "Remove Account",
        `Are you sure you want to remove "${account.username}"? This cannot be undone.`,
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Remove",
            style: "destructive",
            onPress: async () => {
              try {
                // Delete from Appwrite
                try {
                  await deleteUserAccount(accountId);
                } catch (deleteError) {
                  console.warn("Failed to delete from Appwrite:", deleteError);
                }

                // Update local state
                const updatedAccounts = accounts.filter(
                  (acc) => (acc.$id || acc.id) !== accountId,
                );
                setAccounts(updatedAccounts);

                // Update AsyncStorage cache
                await AsyncStorage.setItem(
                  ACCOUNTS_CACHE_KEY,
                  JSON.stringify(updatedAccounts),
                );
              } catch (error) {
                console.error("Error removing account:", error);
                Alert.alert(
                  "Error",
                  "Unable to remove account. Please try again.",
                );
              }
            },
          },
        ],
      );
    },
    [accounts, activeAccountId],
  );

  const handleAddAccount = useCallback(() => {
    if (accounts.length >= MAX_ACCOUNTS) {
      Alert.alert(
        "Limit Reached",
        `You can only have up to ${MAX_ACCOUNTS} accounts.`,
      );
      return;
    }

    Alert.alert("Add Account", "Enter details for your new account:", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Create",
        onPress: async () => {
          // First prompt for username
          Alert.prompt(
            "New Account",
            "Choose a username for this account:",
            async (username) => {
              if (!username || username.trim().length < 2) {
                Alert.alert(
                  "Invalid",
                  "Username must be at least 2 characters.",
                );
                return;
              }

              // Then prompt for email
              Alert.prompt(
                "Email",
                "Enter email for this account:",
                async (email) => {
                  if (!email || !email.includes("@")) {
                    Alert.alert("Invalid", "Please enter a valid email.");
                    return;
                  }

                  // Finally prompt for password
                  Alert.prompt(
                    "Password",
                    "Create a password for this account:",
                    async (password) => {
                      if (!password || password.length < 6) {
                        Alert.alert(
                          "Invalid",
                          "Password must be at least 6 characters.",
                        );
                        return;
                      }

                      try {
                        // Create the account in user_accounts collection
                        const newAccount = await createUserAccount(
                          currentUserId,
                          {
                            username: username.trim(),
                            avatarUri: null,
                            email: email.trim().toLowerCase(),
                          },
                        );

                        // Save credentials securely
                        await saveAccountCredentials(
                          newAccount.$id,
                          email.trim().toLowerCase(),
                          password,
                        );

                        // Reload accounts
                        await loadAccounts();

                        Alert.alert(
                          "Success",
                          `Account "${username}" created!`,
                        );
                      } catch (error) {
                        console.error("Error creating account:", error);
                        Alert.alert(
                          "Error",
                          "Unable to create account. Please try again.",
                        );
                      }
                    },
                    "secure-text",
                  );
                },
                "plain-text",
              );
            },
            "plain-text",
          );
        },
      },
    ]);
  }, [accounts.length, currentUserId, loadAccounts]);

  const formatLastUsed = (lastActive) => {
    if (!lastActive) return "";
    const date = new Date(lastActive);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays === 0) return "Today";
    if (diffDays === 1) return "Yesterday";
    return `${diffDays}d ago`;
  };

  const renderAccount = ({ item }) => {
    const accountId = item.$id || item.id;
    const isActive = accountId === activeAccountId;
    const lastUsedText = formatLastUsed(item.lastActive);
    const canRemove = !isActive && accounts.length > 1;

    const renderRightActions = () => (
      <TouchableOpacity
        style={styles.deleteAction}
        onPress={() => handleRemoveAccount(item)}
      >
        <Feather name="trash-2" size={20} color={colors.white} />
        <Text style={styles.deleteText}>Delete</Text>
      </TouchableOpacity>
    );

    return (
      <Swipeable
        renderRightActions={canRemove ? renderRightActions : null}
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
                  {item.username}
                </Text>
                {isActive && (
                  <View style={styles.activeBadge}>
                    <Text style={styles.activeText}>Active</Text>
                  </View>
                )}
              </View>
              {lastUsedText && (
                <Text style={[styles.lastUsed, { color: theme.subText }]}>
                  Last active: {lastUsedText}
                </Text>
              )}
            </View>
          </TouchableOpacity>
        </View>
      </Swipeable>
    );
  };

  const canAddAccount = accounts.length < MAX_ACCOUNTS;

  if (loading) {
    return (
      <SafeAreaView
        style={[styles.container, { backgroundColor: theme.background }]}
      >
        <View style={styles.headerRow}>
          <TouchableOpacity
            onPress={handleBackPress}
            hitSlop={8}
            style={[
              styles.backButton,
              { borderColor: theme.border, backgroundColor: theme.card },
            ]}
          >
            <Feather name="arrow-left" size={18} color={theme.text} />
          </TouchableOpacity>
          <TouchableOpacity onPress={handleHeaderTap} hitSlop={8}>
            <Text style={[styles.headerTitle, { color: theme.text }]}>
              Switch Accounts
            </Text>
          </TouchableOpacity>
          <View style={styles.headerSpacer} />
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.peach} />
          <Text
            style={[
              styles.loadingText,
              { color: theme.subText, marginTop: spacing.md },
            ]}
          >
            Loading accounts...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: theme.background }]}
    >
      {/*
      <View style={styles.headerRow}>
        <TouchableOpacity
          onPress={handleBackPress}
          hitSlop={8}
          style={[
            styles.backButton,
            { borderColor: theme.border, backgroundColor: theme.card },
          ]}
        >
          <Feather name="arrow-left" size={18} color={theme.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.text }]}>
          Switch Accounts
        </Text>
        <View style={styles.headerSpacer} />
      </View>

      <View style={styles.infoContainer}>
        <Text style={[styles.infoText, { color: theme.subText }]}>
          {accounts.length} {accounts.length === 1 ? "account" : "accounts"} ·
          Tap to switch
        </Text>
      </View>

      {accounts.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={[styles.emptyText, { color: theme.subText }]}>
            No accounts yet. Add an account to get started.
          </Text>
          <TouchableOpacity
            style={[styles.addAccountButton, { marginTop: spacing.lg }]}
            onPress={handleAddAccount}
          >
            <Feather name="plus" size={20} color={colors.peach} />
            <Text style={[styles.addAccountText, { color: colors.peach }]}>
              Add Account
            </Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={accounts}
          keyExtractor={(item) => item.$id || item.id}
          renderItem={renderAccount}
          contentContainerStyle={styles.listContainer}
          ListFooterComponent={
            <View style={styles.addAccountContainer}>
              {canAddAccount ? (
                <TouchableOpacity
                  style={styles.addAccountButton}
                  onPress={handleAddAccount}
                >
                  <Feather name="plus" size={20} color={colors.peach} />
                  <Text
                    style={[styles.addAccountText, { color: colors.peach }]}
                  >
                    Add Account
                  </Text>
                </TouchableOpacity>
              ) : (
                <View style={[styles.addAccountDisabled, { opacity: 0.4 }]}>
                  <Feather name="plus" size={20} color={colors.peach} />
                  <Text
                    style={[styles.addAccountText, { color: colors.peach }]}
                  >
                    Add Account
                  </Text>
                </View>
              )}
              {!canAddAccount && (
                <Text style={[styles.limitText, { color: theme.subText }]}>
                  Maximum {MAX_ACCOUNTS} accounts reached
                </Text>
              )}
            </View>
          }
        />
      )} */}
      <View style={styles.headerRow}>
        <TouchableOpacity
          onPress={handleBackPress}
          hitSlop={8}
          style={[
            styles.backButton,
            { borderColor: theme.border, backgroundColor: theme.card },
          ]}
        >
          <Feather name="arrow-left" size={18} color={theme.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.text }]}>
          Switch Accounts
        </Text>
        <View style={styles.headerSpacer} />
      </View>
      <View style={{ marginTop: 300, alignItems: "center" }}>
        <Feather name="tool" size={50} color={theme.text} />
        <Text style={{ color: theme.text, fontSize: 18 }}>
          Screen Under Maintenance...
        </Text>
      </View>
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
    marginBottom: spacing.md,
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
  infoContainer: {
    paddingHorizontal: spacing.sm,
    marginBottom: spacing.md,
  },
  infoText: {
    fontSize: 14,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: spacing.xl,
  },
  emptyText: {
    fontSize: 16,
    textAlign: "center",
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
    borderWidth: 1,
    borderColor: "rgba(255,180,140,0.3)",
    borderStyle: "dashed",
  },
  addAccountDisabled: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.xl,
    borderRadius: radii.card,
  },
  addAccountText: {
    fontSize: 16,
    fontWeight: "600",
    marginLeft: spacing.sm,
  },
  limitText: {
    fontSize: 12,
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
