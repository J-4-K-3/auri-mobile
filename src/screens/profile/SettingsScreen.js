import React from "react";
import {
  View,
  Text,
  Switch,
  Pressable,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Image,
  Linking,
  Alert,
  Share,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useDispatch, useSelector } from "react-redux";
import { Feather } from "@expo/vector-icons";
import { useAppTheme } from "../../theme";
import { spacing, colors, radii } from "../../theme/tokens";
import * as MailComposer from "expo-mail-composer";
import * as Clipboard from "expo-clipboard";
import { logout } from "../../store/slices/authSlice";
import { Button } from "../../components/Button";
import * as FileSystem from "expo-file-system";
import { Asset } from "expo-asset";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  ThemeSwitches,
  PreferenceSwitches,
  Row,
  Section,
} from "./SettingsThemePreferences";
import {
  CardsPopup,
  PaypalPopup,
  GcashPopup,
  CashPopup,
} from "../../popup/ShopPopups";
import { styles } from "./SettingsScreen.styles";

const GCASH_QR_IMAGE = require("../../../assets/photos/gcash_qr.jpeg");
const WISHLIST_TICKET_KEY = "@auri_wishlist_ticket";

export const SettingsScreen = ({ navigation }) => {
  const theme = useAppTheme();
  const dispatch = useDispatch();
  const authUserId = useSelector((state) => state.auth.userId);
  const currentUser = useSelector((state) =>
    authUserId ? state.users.byId[authUserId] : null
  );

  const [selectedSetting, setSelectedSetting] = React.useState(null);
  const [wishlistItems, setWishlistItems] = React.useState({
    item1: "",
    item2: "",
    item3: "",
  });
  const [newPassword, setNewPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [isSyncEnabled, setIsSyncEnabled] = React.useState(false);
  const [isTwoFactorEnabled, setIsTwoFactorEnabled] = React.useState(false);
  const [showActivityStatus, setShowActivityStatus] = React.useState(true);
  const [commentsVisibility, setCommentsVisibility] =
    React.useState("everyone");
  const [notificationPreferences, setNotificationPreferences] = React.useState({
    push: true,
    email: true,
    likes: true,
    comments: true,
    follows: true,
    mentions: true,
  });
  const [autoplayVideos, setAutoplayVideos] = React.useState(true);
  const [highQualityUploads, setHighQualityUploads] = React.useState(false);
  const [supportTier, setSupportTier] = React.useState("none");
  const [supportMessage, setSupportMessage] = React.useState("");
  const [processingTicket, setProcessingTicket] = React.useState(false);
  const [secondsLeft, setSecondsLeft] = React.useState(0);
  const timerRef = React.useRef(null);
  const [ticketPurchasedAt, setTicketPurchasedAt] = React.useState(null);
  const [ticketExpiration, setTicketExpiration] = React.useState(null);
  const [blockedAccountsSearch, setBlockedAccountsSearch] = React.useState("");
  const [blockedAccounts, setBlockedAccounts] = React.useState([]);
  const [showCardsPopup, setShowCardsPopup] = React.useState(false);
  const [showPaypalPopup, setShowPaypalPopup] = React.useState(false);
  const [showGcashPopup, setShowGcashPopup] = React.useState(false);
  const [showCashPopup, setShowCashPopup] = React.useState(false);

  // track which wishlist input (if any) is focused so we can avoid updating UI every second
  const focusedWishlistInputRef = React.useRef(null);
  // keep the latest seconds count in a ref so we don't lose the actual countdown while avoiding state updates
  const lastSecondsRef = React.useRef(secondsLeft);
  // ref to track the countdown interval so we can clear it properly
  const countdownIntervalRef = React.useRef(null);
  // ref to track if blocked accounts search is focused
  const focusedBlockedAccountsSearchRef = React.useRef(false);

  // Keep lastSecondsRef in sync with secondsLeft
  React.useEffect(() => {
    lastSecondsRef.current = secondsLeft;
  }, [secondsLeft]);

  React.useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, []);

  const [supportDetails, setSupportDetails] = React.useState({
    donationInput: "",
    donationUSD: 0,
    methods: { paypal: false, gcash: false, ticket: false },
    gcashVisible: false,
    gcashQR: "",
    wishlistSubmitted: false,
  });
  const unlockedSlots = React.useMemo(() => {
    if (supportTier === "full") {
      return 3;
    }
    if (supportTier === "ticket") {
      return 1;
    }
    return 0;
  }, [supportTier]);
  const wishlistProgramDisabled = false;
  const canJoinWishlist = unlockedSlots > 0 && !wishlistProgramDisabled;
  const supportStatusMessage = React.useMemo(() => {
    if (supportTier === "full") {
      return "You've unlocked the full Wishlist Program (3 items).";
    }
    if (supportTier === "ticket") {
      return "You have 1 Wishlist entry unlocked.";
    }
    return "You haven't donated yet.";
  }, [supportTier]);

  const showWishlistSyncError = React.useCallback(() => {
    Alert.alert("Could not sync wishlist");
  }, []);

  const persistWishlistTicket = React.useCallback(
    async (data) => {
      try {
        await AsyncStorage.setItem(WISHLIST_TICKET_KEY, JSON.stringify(data));
      } catch (error) {
        showWishlistSyncError();
      }
    },
    [showWishlistSyncError]
  );

  const clearWishlistTicket = React.useCallback(async () => {
    try {
      await AsyncStorage.removeItem(WISHLIST_TICKET_KEY);
    } catch (error) {
      showWishlistSyncError();
    }
  }, [showWishlistSyncError]);

  const handleTicketExpiration = React.useCallback(async () => {
    setTicketPurchasedAt(null);
    setTicketExpiration(null);
    setProcessingTicket(false);
    setSecondsLeft(0);
    setSupportDetails((prev) => ({
      ...prev,
      methods: { ...prev.methods, ticket: false },
      wishlistSubmitted:
        supportTier === "full" ? prev.wishlistSubmitted : false,
    }));
    if (supportTier !== "full") {
      setSupportTier("none");
      setSupportMessage(
        "Your wishlist ticket has expired. Please purchase a new one."
      );
      setWishlistItems({ item1: "", item2: "", item3: "" });
    }
    await clearWishlistTicket();
  }, [clearWishlistTicket, supportTier]);

  React.useEffect(() => {
    const restoreWishlistTicket = async () => {
      try {
        const storedRaw = await AsyncStorage.getItem(WISHLIST_TICKET_KEY);
        if (!storedRaw) {
          return;
        }
        const stored = JSON.parse(storedRaw);
        const now = Date.now();
        if (!stored?.expiresAt || stored.expiresAt <= now) {
          await handleTicketExpiration();
          return;
        }
        setTicketPurchasedAt(stored.purchasedAt ?? now);
        setTicketExpiration(stored.expiresAt);
        setProcessingTicket(true); // ✅ Keep ticket active during cooldown
        setSupportTier((current) => (current === "full" ? current : "ticket"));
        setSupportDetails((prev) => ({
          ...prev,
          methods: { ...prev.methods, ticket: true },
        }));
        if (stored.items) {
          setWishlistItems((prev) => ({
            ...prev,
            ...stored.items,
          }));
        }
      } catch (error) {
        showWishlistSyncError();
      }
    };

    restoreWishlistTicket();
  }, [handleTicketExpiration, showWishlistSyncError]);

  React.useEffect(() => {
    if (!ticketExpiration) {
      return;
    }
    const now = Date.now();
    if (ticketExpiration <= now) {
      handleTicketExpiration();
      return;
    }
    const timeout = setTimeout(() => {
      handleTicketExpiration();
    }, ticketExpiration - now);

    return () => clearTimeout(timeout);
  }, [ticketExpiration, handleTicketExpiration]);

  // Update countdown timer for 24-hour cooldown
  React.useEffect(() => {
    if (!processingTicket || !ticketExpiration) {
      if (countdownIntervalRef.current) {
        clearInterval(countdownIntervalRef.current);
        countdownIntervalRef.current = null;
      }
      return;
    }

    const updateCountdown = () => {
      const now = Date.now();
      const timeLeft = ticketExpiration - now;

      if (timeLeft <= 0) {
        lastSecondsRef.current = 0;
        // if nothing focused, update UI immediately, otherwise leave the ref and update later
        if (!focusedWishlistInputRef.current) setSecondsLeft(0);
        return;
      }

      // Convert milliseconds to seconds
      const secondsRemaining = Math.ceil(timeLeft / 1000);
      lastSecondsRef.current = secondsRemaining;

      // only update visible UI when no wishlist input is focused — prevents input losing focus
      if (!focusedWishlistInputRef.current) {
        setSecondsLeft(secondsRemaining);
      }
    };

    // Update immediately
    updateCountdown();

    // Set interval - use 1 second normally
    countdownIntervalRef.current = setInterval(updateCountdown, 1000);

    return () => {
      if (countdownIntervalRef.current) {
        clearInterval(countdownIntervalRef.current);
        countdownIntervalRef.current = null;
      }
    };
  }, [processingTicket, ticketExpiration]);

  React.useEffect(() => {
    if (
      !ticketExpiration ||
      !ticketPurchasedAt ||
      ticketExpiration <= Date.now()
    ) {
      return;
    }

    const syncWishlistItems = async () => {
      await persistWishlistTicket({
        purchasedAt: ticketPurchasedAt,
        expiresAt: ticketExpiration,
        items: wishlistItems,
      });
    };

    syncWishlistItems();
  }, [
    wishlistItems,
    ticketExpiration,
    ticketPurchasedAt,
    persistWishlistTicket,
  ]);

  // Generate unique referral code based on user name
  const generateReferralCode = React.useMemo(() => {
    if (!currentUser?.name) return "AURI-GROW-2025";
    const namePart = currentUser.name
      .toUpperCase()
      .replace(/\s+/g, "")
      .slice(0, 8);
    const randomPart = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `${namePart}-${randomPart}`;
  }, [currentUser?.name]);

  const [referralDetails] = React.useState({
    code: generateReferralCode,
    invitesSent: 12,
    successfulReferrals: 5,
    pendingRewards: 2,
    totalRewardsUSD: 36,
    leaderboardPosition: 17,
  });

  const settingTitleMap = React.useMemo(
    () => ({
      supportAuri: "Support Auri",
      wishlistProgram: "Wishlist Program",
      shopping: "Shopping",
      shoppingPreferences: "Preferences",
      becomeSeller: "Become a Seller",
      account: "Account Settings",
      changePassword: "Change Password",
      syncPlatforms: "Sync Platforms",
      twoFactorAuth: "Two-Factor Auth",
      payments: "Payments",
      privacySecurity: "Privacy & Security",
      blockedAccounts: "Blocked Accounts",
      activityStatus: "Activity Status",
      commentsMessages: "Interactions",
      notifications: "Notifications",
      pushNotifications: "Push Notifications",
      emailNotifications: "Email Notifications",
      notificationCategories: "Notification Categories",
      contentMedia: "Content & Media Preferences",
      autoplayVideos: "Autoplay Videos",
      highQualityMedia: "High Quality Media",
      support: "Support & Help",
      helpCenter: "Help Center",
      reportProblem: "Report a Problem",
      aboutSupport: "About",
      referrals: "Referral Rewards",
    }),
    []
  );

  const headerTitle = selectedSetting
    ? settingTitleMap[selectedSetting] || "Settings"
    : "Settings";
  const handleHeaderBack = () => {
    if (selectedSetting) {
      setSelectedSetting(null);
      return;
    }

    navigation.goBack();
  };

  const handleCommentVisibilityChange = (value) => {
    setCommentsVisibility(value);
  };

  const handleNotificationToggle = (key) => {
    setNotificationPreferences((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleWishlistChange = React.useCallback((key, value) => {
    setWishlistItems((prev) => ({
      ...prev,
      [key]: value,
    }));
  }, []);

  const handleWishlistFocus = React.useCallback((itemKey) => {
    focusedWishlistInputRef.current = itemKey;
  }, []);

  const handleWishlistBlur = React.useCallback((itemKey) => {
    // clear focused marker
    if (focusedWishlistInputRef.current === itemKey) {
      focusedWishlistInputRef.current = null;
    }
    // Don't update UI on blur - let the timer continue updating naturally
  }, []);

  const WishlistItemInput = React.memo(
    ({ itemKey, index, isEditable, value }) => {
      // keep a ref so we could focus programmatically later if needed
      const inputRef = React.useRef(null);

      return (
        <TextInput
          ref={inputRef}
          style={[
            styles.textInput,
            !isEditable && styles.textInputDisabled,
            { color: theme.text, opacity: isEditable ? 1 : 0.5 },
          ]}
          placeholder={`Item ${index + 1}`}
          placeholderTextColor={theme.subText}
          value={value}
          onChangeText={(text) => handleWishlistChange(itemKey, text)}
          editable={isEditable}
          scrollEnabled={false}
          multiline={false}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="done"
          blurOnSubmit={false}
          onFocus={() => handleWishlistFocus(itemKey)}
          onBlur={() => handleWishlistBlur(itemKey)}
        />
      );
    }
  );

  const openPayPal = async () => {
    try {
      await Linking.openURL("https://www.paypal.me/aurisupport/10");
      setSupportDetails((prev) => ({
        ...prev,
        methods: { ...prev.methods, paypal: true },
      }));
      // PayPal donation unlocks FULL tier (3 items)
      setSupportTier("full");
      setSupportMessage(
        "PayPal donation confirmed! You've unlocked the full Wishlist Program (3 items)."
      );

      // Start countdown timer for 3 minutes
      const purchasedAt = Date.now();
      const expiresAt = purchasedAt + 24 * 60 * 60 * 1000;
      setTicketPurchasedAt(purchasedAt);
      setTicketExpiration(expiresAt);
      setProcessingTicket(true);

      // Save to AsyncStorage
      persistWishlistTicket({
        purchasedAt,
        expiresAt,
        items: wishlistItems,
        method: "PayPal",
      });
    } catch (error) {
      Alert.alert("Unable to open PayPal", "Please try again later.");
    }
  };

  const toggleGcashQR = () => {
    setSupportDetails((prev) => ({
      ...prev,
      methods: { ...prev.methods, gcash: true },
      gcashVisible: !prev.gcashVisible,
    }));
    // Start countdown timer to activate 3 items input within 3 minutes
    if (!supportDetails.gcashVisible) {
      // GCash donation unlocks FULL tier (3 items)
      setSupportTier("full");
      setSupportMessage(
        "GCash donation confirmed! You've unlocked the full Wishlist Program (3 items)."
      );

      // Start countdown timer for 24 hours
      const purchasedAt = Date.now();
      const expiresAt = purchasedAt + 24 * 60 * 60 * 1000;
      setTicketPurchasedAt(purchasedAt);
      setTicketExpiration(expiresAt);
      setProcessingTicket(true);

      // Save to AsyncStorage
      persistWishlistTicket({
        purchasedAt,
        expiresAt,
        items: wishlistItems,
        method: "GCash",
      });
    }
  };

  const downloadGcashQR = async () => {
    try {
      if (!FileSystem.documentDirectory) {
        Alert.alert(
          "Download unavailable",
          "Device storage is not accessible."
        );
        return;
      }

      const targetUri = `${FileSystem.documentDirectory}auri-gcash-qr.png`;
      await FileSystem.deleteAsync(targetUri, { idempotent: true });

      const remoteSource = supportDetails.gcashQR?.startsWith("http")
        ? supportDetails.gcashQR
        : null;

      if (remoteSource) {
        await FileSystem.downloadAsync(remoteSource, targetUri);
      } else {
        const asset = Asset.fromModule(GCASH_QR_IMAGE);
        await asset.downloadAsync();
        const localUri = asset.localUri ?? asset.uri;

        if (!localUri) {
          Alert.alert("Download failed", "Unable to access the QR image.");
          return;
        }

        await FileSystem.copyAsync({ from: localUri, to: targetUri });
      }

      Alert.alert("Saved", "GCash QR saved to your documents folder.");
      setSupportDetails((prev) => ({
        ...prev,
        methods: { ...prev.methods, gcash: true },
      }));
    } catch (error) {
      Alert.alert("Download failed", error?.message ?? String(error));
    }
  };

  const buyTicket = () => {
    // Prevent buying a ticket when there are unlocked but unfilled wishlist slots.
    const hasUnfilledItems =
      unlockedSlots > 0 &&
      ((unlockedSlots >= 1 && !wishlistItems.item1?.trim()) ||
        (unlockedSlots >= 2 && !wishlistItems.item2?.trim()) ||
        (unlockedSlots >= 3 && !wishlistItems.item3?.trim()));

    if (hasUnfilledItems) {
      Alert.alert(
        "Fill available wishlist slots first",
        `You currently have ${unlockedSlots} unlocked wishlist slot${
          unlockedSlots > 1 ? "s" : ""
        }. Please fill ${
          unlockedSlots === 1 ? "Item 1" : "your available items"
        } before buying another ticket. After you submit, you can buy another ticket or donate again after 24 hours.`,
        [{ text: "OK", onPress: () => {} }]
      );
      return;
    }

    // present choices
    Alert.alert(
      "Buy Ticket",
      "Choose your payment method",
      [
        {
          text: "PayPal",
          onPress: async () => {
            try {
              // open PayPal with prefilled amount (you can update amount if needed)
              await Linking.openURL("https://www.paypal.me/aurisupport/5");
            } catch (e) {
              Alert.alert("Unable to open PayPal", "Please try again later.");
              return;
            }
            // $5 ticket unlocks TICKET tier (1 item only)
            setSupportTier("ticket");
            setSupportMessage(
              "$5 Ticket confirmed! You have 1 Wishlist entry unlocked."
            );

            // Set 24-hour expiration
            const purchasedAt = Date.now();
            const expiresAt = purchasedAt + 24 * 60 * 60 * 1000;
            setTicketPurchasedAt(purchasedAt);
            setTicketExpiration(expiresAt);
            setProcessingTicket(true);

            // Save to AsyncStorage
            persistWishlistTicket({
              purchasedAt,
              expiresAt,
              items: wishlistItems,
              method: "Ticket",
            });
          },
        },
        {
          text: "GCash (Scan QR)",
          onPress: () => {
            // show QR and start processing
            setSupportDetails((prev) => ({
              ...prev,
              gcashVisible: true,
              methods: { ...prev.methods, gcash: true },
            }));

            // $5 ticket unlocks TICKET tier (1 item only)
            setSupportTier("ticket");
            setSupportMessage(
              "$5 Ticket confirmed! You have 1 Wishlist entry unlocked."
            );

            // Set 24-hour expiration
            const purchasedAt = Date.now();
            const expiresAt = purchasedAt + 24 * 60 * 60 * 1000;
            setTicketPurchasedAt(purchasedAt);
            setTicketExpiration(expiresAt);
            setProcessingTicket(true);

            // Save to AsyncStorage
            persistWishlistTicket({
              purchasedAt,
              expiresAt,
              items: wishlistItems,
              method: "Ticket",
            });
          },
        },
        { text: "Cancel", style: "cancel" },
      ],
      { cancelable: true }
    );
  };

  const startProcessingTimer = (method, duration = 60) => {
    // avoid double starts
    if (processingTicket) return;

    setProcessingTicket(true);
    setSecondsLeft(duration);

    // clear any existing timer (safety)
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    // Show 60-second payment processing countdown
    timerRef.current = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          clearInterval(timerRef.current);
          timerRef.current = null;
          finalizeTicket(method);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
  };

  const finalizeTicket = (method) => {
    // mark ticket delivered in UI
    setSupportDetails((prev) => ({
      ...prev,
      methods: { ...prev.methods, ticket: true },
    }));
    setSupportTier((current) => (current === "full" ? current : "ticket"));
    setSupportMessage(
      `Ticket confirmed via ${method}. You have 1 Wishlist entry unlocked.`
    );

    // Keep processing state true for 24 hours (cooldown period)
    const purchasedAt = Date.now();
    const expiresAt = purchasedAt + 24 * 60 * 60 * 1000;

    // Stop the 60-second payment processing timer
    setSecondsLeft(0);

    // Keep processingTicket true for the full 24-hour cooldown
    // It will be set to false when handleTicketExpiration is called
    setTicketPurchasedAt(purchasedAt);
    setTicketExpiration(expiresAt);

    // Save to AsyncStorage
    const ticketData = {
      purchasedAt,
      expiresAt,
      items: wishlistItems,
      method,
    };
    persistWishlistTicket(ticketData);

    Alert.alert(
      "Success",
      "Your ticket has been confirmed! You have 24 hours to use your wishlist entry."
    );
  };

  const joinWishlist = () => {
    if (!canJoinWishlist) {
      Alert.alert(
        "Wishlist locked",
        "Donate $10+ or buy a ticket to unlock Wishlist access."
      );
      return;
    }
    setSelectedSetting("wishlistProgram");
  };

  const submitWishlist = async () => {
    if (unlockedSlots === 0) {
      Alert.alert(
        "Wishlist locked",
        "Donate or buy a ticket to unlock the Wishlist Program."
      );
      return;
    }
    const trimmed = {
      item1: (wishlistItems.item1 || "").trim(),
      item2: (wishlistItems.item2 || "").trim(),
      item3: (wishlistItems.item3 || "").trim(),
    };
    if (unlockedSlots === 1 && !trimmed.item1) {
      Alert.alert("Missing item", "Please fill Item 1 before submitting.");
      return;
    }
    if (
      unlockedSlots === 3 &&
      (!trimmed.item1 || !trimmed.item2 || !trimmed.item3)
    ) {
      Alert.alert(
        "Missing items",
        "Please fill Item 1, Item 2 and Item 3 before submitting."
      );
      return;
    }

    try {
      // Check if mail is available
      const isAvailable = await MailComposer.isAvailableAsync();
      if (!isAvailable) {
        Alert.alert(
          "Mail not available",
          "Please set up an email account on your device."
        );
        return;
      }

      // Format wishlist items
      const wishlistText = `
Item 1: ${trimmed.item1 || "Not specified"}
Item 2: ${trimmed.item2 || "Not specified"}
Item 3: ${trimmed.item3 || "Not specified"}
      `.trim();

      // Show alert about screenshot proof
      Alert.alert(
        "Screenshot for Proof",
        "Please take a screenshot of this submission. Our team may ask to see it as proof of your wishlist submission.",
        [
          {
            text: "OK",
            onPress: async () => {
              // Open mail composer with pre-filled data
              await MailComposer.composeAsync({
                recipients: ["innoxation.tech@gmail.com"],
                subject: `Wishlist Submission from ${
                  currentUser?.name || "Auri User"
                }`,
                body: `
User: ${currentUser?.name || "Auri User"}
Email: ${currentUser?.email || "unknown@email.com"}
User ID: ${authUserId}
Support Tier: ${supportTier}
Submitted: ${new Date().toLocaleString()}

📋 Wishlist Items:
${wishlistText}

---
This email was sent from the Auri app.
                `.trim(),
              });

              setWishlistItems((prev) => ({
                ...prev,
                ...trimmed,
              }));
              setSupportDetails((prev) => ({
                ...prev,
                wishlistSubmitted: true,
              }));
            },
          },
        ]
      );
    } catch (error) {
      console.error("Wishlist submission error:", error);
      Alert.alert(
        "Error",
        error?.message || "Unable to open email. Please try again."
      );
    }
  };

  const openExternalLink = React.useCallback(
    async (url, fallbackMessage = "Unable to open link.") => {
      try {
        const supported = await Linking.canOpenURL(url);
        if (!supported) {
          Alert.alert("Unavailable", fallbackMessage);
          return;
        }
        await Linking.openURL(url);
      } catch (error) {
        Alert.alert("Unavailable", fallbackMessage);
      }
    },
    []
  );

  const handleHelpCenter = React.useCallback(() => {
    openExternalLink(
      "mailto:innoxation.tech@gmail.com",
      "Unable to open the Help Center."
    );
  }, [openExternalLink]);

  const handleSupportEmail = React.useCallback(() => {
    openExternalLink(
      "mailto:innoxation.tech@gmail.com",
      "Unable to open your mail app."
    );
  }, [openExternalLink]);

  const handleSystemStatus = React.useCallback(() => {
    openExternalLink(
      "https://status.auri.app",
      "Unable to open the status page."
    );
  }, [openExternalLink]);

  const handleAbout = React.useCallback(() => {
    Alert.alert("About Auri", "Version 1.0.0\n© Innoxation Tech Inc. 2025.");
  }, []);

  const handleUpdatePassword = React.useCallback(() => {
    Alert.alert(
      "Update Password",
      "Password updates will be available in a future release."
    );
  }, []);

  const handleVerifyEmail = React.useCallback(() => {
    Alert.alert("Verify Email", "We'll send you a verification email shortly.");
  }, []);

  const handleShareReferral = React.useCallback(async () => {
    try {
      const shareMessage = `Download Auri so we can get the best of what it offers, use my code ${referralDetails.code} so we know`;
      await Share.share({
        message: shareMessage,
        title: "Share Auri Referral Code",
      });
    } catch (error) {
      if (error.message !== "User did not share") {
        Alert.alert("Error", "Failed to share referral code.");
      }
    }
  }, [referralDetails.code]);

  const handleCopyReferral = React.useCallback(async () => {
    try {
      await Clipboard.setStringAsync(referralDetails.code);
      Alert.alert(
        "Copied!",
        `Referral code "${referralDetails.code}" copied to clipboard.`
      );
    } catch (error) {
      Alert.alert("Error", "Failed to copy code to clipboard.");
    }
  }, [referralDetails.code]);

  const handleManageReferrals = React.useCallback(() => {
    Alert.alert(
      "Manage Referrals",
      "Referral dashboard coming soon inside the app."
    );
  }, []);
  const handleManageIntegrations = React.useCallback(() => {
    Alert.alert(
      "Sync Platforms",
      "Cross-app syncing is rolling out soon. Email labs@innoxation.com to request early access."
    );
  }, []);

  const handleTwoFactorLearnMore = React.useCallback(() => {
    openExternalLink(
      "https://www.csoonline.com/article/563753/two-factor-authentication-2fa-explained.html",
      "Unable to open the security guide."
    );
  }, [openExternalLink]);

  const handleManageBlockedAccounts = React.useCallback(() => {
    Alert.alert(
      "Block Account",
      "Search for a user to block them from viewing your profile and contacting you.",
      [
        {
          text: "Search Users",
          onPress: () => {
            // Navigate to search/explore screen to find users to block
            Alert.alert(
              "Coming Soon",
              "Block account search feature is coming soon. For now, you can manage blocked accounts from the Explore screen."
            );
          },
        },
        { text: "Cancel", onPress: () => {} },
      ]
    );
  }, []);

  const handlePrivacyGuide = React.useCallback(() => {
    openExternalLink(
      "https://www.profiletrace.ai/resources/privacy-guide/",
      "Unable to open the privacy guide."
    );
  }, [openExternalLink]);

  const handleScheduleQuietHours = React.useCallback(() => {
    Alert.alert(
      "Quiet Hours",
      "Custom quiet hours will be available in an upcoming update"
    );
  }, []);

  const handleMediaHelpArticle = React.useCallback(() => {
    openExternalLink(
      "https://www.grabdigitalmarketing.com/learn-digital-marketing/uploading-managing-videos/",
      "Unable to open media tips."
    );
  }, [openExternalLink]);

  const renderAccountChangePasswordContent = () => (
    <View style={styles.subBlock}>
      <TextInput
        style={[styles.textInput, { color: theme.text }]}
        placeholder="New Password"
        placeholderTextColor={theme.subText}
        secureTextEntry
        value={newPassword}
        onChangeText={setNewPassword}
      />
      <TextInput
        style={[styles.textInput, { color: theme.text }]}
        placeholder="Confirm Password"
        placeholderTextColor={theme.subText}
        secureTextEntry
        value={confirmPassword}
        onChangeText={setConfirmPassword}
      />
      <View style={styles.inlineActions}>
        <TouchableOpacity
          style={[styles.actionButton, { backgroundColor: colors.peach }]}
          onPress={handleUpdatePassword}
        >
          <Text style={styles.actionButtonText}>Update Password</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.secondaryButton, { borderColor: colors.peach }]}
          onPress={handleVerifyEmail}
        >
          <Text style={[styles.secondaryButtonText, { color: colors.peach }]}>
            Verify Email
          </Text>
        </TouchableOpacity>
      </View>
      <Text style={[styles.subText, { color: theme.subText }]}>
        Use at least 8 characters with a mix of letters, numbers and symbols for
        stronger protection
      </Text>
      <Text style={[styles.subText, { color: theme.subText }]}>
        Reusing passwords across apps increases risk. Keep your Auri password
        unique
      </Text>
    </View>
  );

  const renderAccountSyncPlatformsContent = () => (
    <View style={styles.subBlock}>
      <Text style={[styles.subText, { color: theme.subText }]}>
        Sync Auri with other Innoxation platforms for a seamless and connected
        experience
      </Text>
      <View style={styles.toggleRow}>
        <Text style={[styles.label, { color: theme.text }]}>Sync Auri</Text>
        <Switch
          value={isSyncEnabled}
          onValueChange={() => setIsSyncEnabled((value) => !value)}
          trackColor={{ true: colors.peach }}
        />
      </View>
      <TouchableOpacity activeOpacity={1}>
        <Text style={[styles.footerText, { color: theme.subText }]}>
          Auri support is handled by Innoxation. If you need help or have any
          questions about Auri, feel free to reach out to the Innoxation team
          directly
        </Text>
        <TouchableOpacity
          onPress={() => Linking.openURL("mailto:innoxation.tech@gmail.com")}
          style={[
            styles.secondaryButton,
            { borderColor: colors.peach, marginTop: spacing.md },
          ]}
        >
          <Text style={[styles.footerText, { color: colors.peach }]}>
            Contact Support
          </Text>
        </TouchableOpacity>
      </TouchableOpacity>
    </View>
  );

  const renderAccountTwoFactorContent = () => (
    <View style={styles.subBlock}>
      <View style={styles.toggleRow}>
        <Text style={[styles.label, { color: theme.text }]}>
          Two-Factor Auth
        </Text>
        <Switch
          value={isTwoFactorEnabled}
          onValueChange={() => setIsTwoFactorEnabled((value) => !value)}
          trackColor={{ true: colors.peach }}
        />
      </View>
      <Text style={[styles.subText, { color: theme.subText }]}>
        Adds extra protection to your Auri account
      </Text>
      <TouchableOpacity
        style={[styles.secondaryButton, { borderColor: colors.peach }]}
        onPress={handleTwoFactorLearnMore}
      >
        <Text style={[styles.secondaryButtonText, { color: colors.peach }]}>
          Learn How 2FA Works
        </Text>
      </TouchableOpacity>
    </View>
  );

  const renderAccountPaymentsContent = () => (
    <View style={styles.subBlock}>
      <Text
        style={[styles.label, { color: theme.text, marginBottom: spacing.sm }]}
      >
        Manage Payment Methods
      </Text>
      <Text
        style={[
          styles.subText,
          { color: theme.subText, marginBottom: spacing.lg },
        ]}
      >
        Save your preferred payment methods for quick checkout. These will be
        available when making purchases on Auri.
      </Text>

      {/* GCash */}
      <Pressable
        style={styles.paymentRow}
        onPress={() => setShowGcashPopup(true)}
      >
        <Image
          source={require("../../../assets/photos/gcash_logo.png")}
          style={[styles.paymentIcon, { borderRadius: 10 }]}
        />
        <View style={{ flex: 1 }}>
          <Text style={[styles.label, { color: theme.text }]}>GCash</Text>
          <Text style={[styles.subText, { color: theme.subText }]}>
            Southern Asia mobile wallet - Available
          </Text>
        </View>
      </Pressable>

      {/* PayPal */}
      <Pressable
        style={styles.paymentRow}
        onPress={() => setShowPaypalPopup(true)}
      >
        <Image
          source={require("../../../assets/photos/paypal_logo.png")}
          style={styles.paymentIcon}
        />
        <View style={{ flex: 1 }}>
          <Text style={[styles.label, { color: theme.text }]}>PayPal</Text>
          <Text style={[styles.subText, { color: theme.subText }]}>
            Global payment platform - Available
          </Text>
        </View>
      </Pressable>

      {/* Cards */}
      <Pressable
        style={styles.paymentRow}
        onPress={() => setShowCardsPopup(true)}
      >
        <Image
          source={require("../../../assets/photos/cards.png")}
          style={styles.paymentIcon}
        />
        <View style={{ flex: 1 }}>
          <Text style={[styles.label, { color: theme.text }]}>
            Credit/Debit Cards
          </Text>
          <Text style={[styles.subText, { color: theme.subText }]}>
            Visa, Mastercard, etc. - Available
          </Text>
        </View>
      </Pressable>

      {/* Cash */}
      <Pressable
        style={styles.paymentRow}
        onPress={() => setShowCashPopup(true)}
      >
        <Image
          source={require("../../../assets/photos/cash.png")}
          style={styles.paymentIcon}
        />
        <View style={{ flex: 1 }}>
          <Text style={[styles.label, { color: theme.text }]}>
            Cash on Delivery
          </Text>
          <Text style={[styles.subText, { color: theme.subText }]}>
            Pay in person when receiving items - If seller accepts
          </Text>
        </View>
      </Pressable>

      <View
        style={[
          styles.placeholderCard,
          {
            borderColor: "rgba(255,255,255,0.2)",
            backgroundColor: "rgba(255,255,255,0.05)",
            marginTop: spacing.lg,
          },
        ]}
      >
        <Text
          style={[
            styles.subText,
            { color: theme.subText, textAlign: "center" },
          ]}
        >
          💡 If there is a method you would like to add to make Auri feel more secure, easy and seamless please let us know.
        </Text>
      </View>

      <TouchableOpacity
        style={[
          styles.secondaryButton,
          { borderColor: colors.peach, marginTop: spacing.lg },
        ]}
        onPress={handleSupportEmail}
      >
        <Text style={[styles.secondaryButtonText, { color: colors.peach }]}>
          Contact Support for Payment Issues
        </Text>
      </TouchableOpacity>

      <Text
        style={[
          styles.footerText,
          { color: theme.subText, marginTop: spacing.md },
        ]}
      >
        Need help with payments? Our support team is here to assist. Include
        your order details when contacting us for faster resolution.
      </Text>
    </View>
  );

  const renderPrivacyBlockedAccountsContent = () => {
    return (
      <View style={styles.subBlock}>
        <View
          style={[
            styles.placeholderCard,
            {
              borderColor: "rgba(255,255,255,0.2)",
              backgroundColor: "rgba(255,255,255,0.05)",
            },
          ]}
        >
          <Text
            style={[
              styles.label,
              { color: theme.text, marginBottom: spacing.sm },
            ]}
          >
            Manage Blocked Accounts
          </Text>
          <Text
            style={[
              styles.subText,
              { color: theme.subText, textAlign: "left" },
            ]}
          >
            This section is under development. We're working on improving the
            blocked accounts management feature.
          </Text>
        </View>
        <View style={{ marginBottom: spacing.md }}>
          <TextInput
            style={[
              styles.textInput,
              { color: theme.text, marginBottom: spacing.sm, opacity: 0.5 },
            ]}
            placeholder="Search blocked accounts..."
            placeholderTextColor={theme.subText}
            editable={false}
          />
        </View>
      </View>
    );
  };

  const renderPrivacyActivityStatusContent = () => (
    <View style={styles.subBlock}>
      <View style={styles.toggleRow}>
        <Text style={[styles.label, { color: theme.text }]}>
          Show Activity Status
        </Text>
        <Switch
          value={showActivityStatus}
          onValueChange={() => setShowActivityStatus((value) => !value)}
          trackColor={{ true: colors.peach }}
        />
      </View>
      <Text style={[styles.subText, { color: theme.subText }]}>
        Turning this off hides when you were last active across Auri surfaces
      </Text>
    </View>
  );

  const renderPrivacyCommentsContent = () => (
    <View style={styles.subBlock}>
      <View style={styles.pillGroup}>
        {[
          { label: "Everyone", value: "everyone" },
          { label: "Followers", value: "followers" },
          { label: "No one", value: "none" },
        ].map((option) => {
          const isSelected = commentsVisibility === option.value;
          return (
            <TouchableOpacity
              key={option.value}
              style={[
                styles.optionPill,
                isSelected && styles.optionPillSelected,
              ]}
              onPress={() => handleCommentVisibilityChange(option.value)}
            >
              <Text
                style={[
                  styles.optionPillText,
                  { color: theme.subText },
                  isSelected && styles.optionPillTextSelected,
                ]}
              >
                {option.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
      <Text style={[styles.subText, { color: theme.subText }]}>
        Choose who can reply or send message requests to keep your space
        comfortable
      </Text>
      <TouchableOpacity
        style={[styles.secondaryButton, { borderColor: colors.peach }]}
        onPress={handlePrivacyGuide}
      >
        <Text style={[styles.secondaryButtonText, { color: colors.peach }]}>
          View Privacy Tips
        </Text>
      </TouchableOpacity>
    </View>
  );

  const renderPrivacyFooter = () => (
    <>
      <Text style={[styles.footerText, { color: theme.subText }]}>
        Your privacy matters. Manage how people interact with you on Auri
      </Text>
      <Text style={[styles.subText, { color: theme.subText }]}>
        Need help choosing the right settings? Review the Privacy Guide any time
      </Text>
    </>
  );

  const renderNotificationToggleItem = (key, label) => (
    <View style={styles.toggleRow}>
      <Text style={[styles.label, { color: theme.text }]}>{label}</Text>
      <Switch
        value={notificationPreferences[key]}
        onValueChange={() => handleNotificationToggle(key)}
        trackColor={{ true: colors.peach }}
      />
    </View>
  );

  const renderNotificationsPushContent = () => (
    <View style={styles.subBlock}>
      {renderNotificationToggleItem("push", "Push Notifications")}
      <Text style={[styles.subText, { color: theme.subText }]}>
        Keep push alerts on to hear about new followers, mentions and feature
        drops right away
      </Text>
      <TouchableOpacity
        style={[
          styles.secondaryButton,
          { borderColor: colors.peach, opacity: 0.4 },
        ]}
        onPress={handleScheduleQuietHours}
      >
        <Text style={[styles.secondaryButtonText, { color: colors.peach }]}>
          Schedule Quiet Hours
        </Text>
      </TouchableOpacity>
    </View>
  );

  const renderNotificationsEmailContent = () => (
    <View style={styles.subBlock}>
      {renderNotificationToggleItem("email", "Email Notifications")}
      <Text style={[styles.subText, { color: theme.subText }]}>
        We'll only send the essentials: activity recaps, billing updates and
        security alerts
      </Text>
    </View>
  );

  const renderNotificationsCategoriesContent = () => (
    <View style={styles.subBlock}>
      {[
        { key: "likes", label: "Likes" },
        { key: "comments", label: "Comments" },
        { key: "follows", label: "Follows" },
      ].map((item) => (
        <View key={item.key} style={styles.toggleRow}>
          <Text style={[styles.label, { color: theme.text }]}>
            {item.label}
          </Text>
          <Switch
            value={notificationPreferences[item.key]}
            onValueChange={() => handleNotificationToggle(item.key)}
            trackColor={{ true: colors.peach }}
          />
        </View>
      ))}
      <Text style={[styles.subText, { color: theme.subText }]}>
        Fine-tune which events reach you on each channel. We'll remember your
        choices across devices
      </Text>
    </View>
  );

  const renderNotificationsFooter = () => (
    <>
      <Text style={[styles.footerText, { color: theme.subText }]}>
        Stay connected to the Auri community. Customize what alerts you receive
      </Text>
    </>
  );

  const renderContentAutoplayContent = () => (
    <View style={styles.subBlock}>
      <View style={styles.toggleRow}>
        <Text style={[styles.label, { color: theme.text }]}>
          Autoplay Videos
        </Text>
        <Switch
          value={autoplayVideos}
          onValueChange={() => setAutoplayVideos((value) => !value)}
          trackColor={{ true: colors.peach }}
        />
      </View>
      <Text style={[styles.subText, { color: theme.subText }]}>
        Autoplay previews clips in your feed without sound so you can decide
        what to watch
      </Text>
    </View>
  );

  const renderContentHighQualityContent = () => (
    <View style={styles.subBlock}>
      <View style={styles.toggleRow}>
        <Text style={[styles.label, { color: theme.text }]}>
          High-Quality Uploads
        </Text>
        <Switch
          value={highQualityUploads}
          onValueChange={() => setHighQualityUploads((value) => !value)}
          trackColor={{ true: colors.peach }}
        />
      </View>
      <Text style={[styles.subText, { color: theme.subText }]}>
        When enabled, media is uploaded at the highest available resolution,
        great for portfolios and branded work
      </Text>
    </View>
  );

  const renderContentMediaFooter = () => (
    <>
      <Text style={[styles.subText, { color: theme.subText }]}>
        For smoother performance, high-quality uploads and autoplay are
        recommended only on Wi-Fi
      </Text>
      <TouchableOpacity
        style={[styles.secondaryButton, { borderColor: colors.peach }]}
        onPress={handleMediaHelpArticle}
      >
        <Text style={[styles.secondaryButtonText, { color: colors.peach }]}>
          Media Upload Tips
        </Text>
      </TouchableOpacity>
    </>
  );

  const renderSupportHelpCenterContent = () => (
    <View style={styles.subBlock}>
      <Text style={[styles.label, { color: theme.text }]}>Need help?</Text>
      <Text style={[styles.subText, { color: theme.subText }]}>
        Contact Innoxation or explore resources to get the most out of Auri
      </Text>
      <TouchableOpacity
        style={[styles.secondaryButton, { borderColor: colors.peach }]}
        onPress={handleHelpCenter}
      >
        <Text style={[styles.secondaryButtonText, { color: colors.peach }]}>
          Contact Innoxation
        </Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[
          styles.secondaryButton,
          { borderColor: colors.peach, opacity: 0.4 },
        ]}
        //onPress={handleSystemStatus}
      >
        <Text style={[styles.secondaryButtonText, { color: colors.peach }]}>
          System Status
        </Text>
      </TouchableOpacity>
    </View>
  );

  const renderSupportReportProblemContent = () => (
    <View style={styles.subBlock}>
      <Text style={[styles.subText, { color: theme.subText }]}>
        Reach Innoxation support team directly if something isn't working as
        expected
      </Text>
      <TouchableOpacity
        style={[styles.secondaryButton, { borderColor: colors.peach }]}
        onPress={handleSupportEmail}
      >
        <Text style={[styles.secondaryButtonText, { color: colors.peach }]}>
          Contact Support
        </Text>
      </TouchableOpacity>
      <View
        style={[
          styles.placeholderCard,
          {
            borderColor: "rgba(255,255,255,0.2)",
            backgroundColor: "rgba(255,255,255,0.05)",
          },
        ]}
      >
        <Text style={[styles.subText, { color: theme.subText }]}>
          Typical reply time: under 24 hours on weekdays
        </Text>
      </View>
      <Text style={[styles.subText, { color: theme.subText }]}>
        Include device info and steps to reproduce so we can squash bugs faster
      </Text>
      <TouchableOpacity
        style={[
          styles.secondaryButton,
          { borderColor: colors.peach, opacity: 0.4 },
        ]}
        // onPress={handleSystemStatus}
      >
        <Text style={[styles.secondaryButtonText, { color: colors.peach }]}>
          Check System Status
        </Text>
      </TouchableOpacity>
    </View>
  );

  const renderSupportAboutContent = () => (
    <View style={styles.subBlock}>
      <TouchableOpacity
        style={[styles.secondaryButton, { borderColor: colors.peach }]}
        onPress={handleAbout}
      >
        <Text style={[styles.secondaryButtonText, { color: colors.peach }]}>
          About Auri
        </Text>
      </TouchableOpacity>
      <Text style={[styles.subText, { color: theme.subText }]}>
        Auri is crafted by Innoxation Tech to help everyone grow intentionally
        and feel supported
      </Text>
      <Text style={[styles.label, { color: theme.text }]}>
        Community resources
      </Text>
      <Text style={[styles.subText, { color: theme.subText }]}>
        Chat with other creators, swap ideas and catch live release notes from
        the team
      </Text>
      <TouchableOpacity
        style={[
          styles.secondaryButton,
          { borderColor: colors.peach, opacity: 0.4 },
        ]}
        //onPress={() =>
        //  openExternalLink("https://discord.gg/auri", "Unable to open Discord.")
        //}
      >
        <Text style={[styles.secondaryButtonText, { color: colors.peach }]}>
          Open Discord Community
        </Text>
      </TouchableOpacity>
      <Text style={[styles.footerText, { color: theme.subText }]}>
        Version 1.0.0 - Innoxation Tech Inc, 2025. Together, we build the future
      </Text>
    </View>
  );

  const [shoppingPreferences, setShoppingPreferences] = React.useState({
    region: "Local",
    currency: "USD",
    priceComfort: "Balanced",
    deliveryAddress: "",
    autoplay: true,
    deliveryTime: "Any",
    sortBy: "Relevance",
    minRating: 0,
    discountOnly: false,
    freeShipping: false,
    inStock: false,
    onSale: false,
    gridView: true,
    itemsPerPage: 20,
    dataSaverMode: false,
    offlineBrowsing: false,
    pushNotificationsDeals: true,
    autoRefresh: false,
    minimumRating: 0,
  });

  const handleShoppingPreferenceToggle = (key) => {
    setShoppingPreferences((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleShoppingPreferenceChange = (key, value) => {
    setShoppingPreferences((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const renderShoppingPreferencesContent = () => (
    <View style={styles.shoppingCard}>
      <Text style={[styles.shoppingCardSubtitle, { color: theme.subText }]}>
            Customize your shopping experience with personalized preferences and advanced settings.
          </Text>

      <View style={styles.shoppingCardContent}>
        <View style={styles.shoppingPreferenceGroup}>
          <Text style={[styles.shoppingPreferenceHeader, { color: theme.text }]}>
            Basic Preferences
          </Text>
        
        {/* Region */}
        <Text style={[styles.subText, { color: theme.subText, marginBottom: spacing.xs }]}>
          Show items from
        </Text>
        <View style={styles.pillGroup}>
          {["Local", "Nationwide", "Global"].map((item) => (
            <TouchableOpacity
              key={item}
              style={[
                styles.optionPill,
                shoppingPreferences.region === item && styles.optionPillSelected,
              ]}
              onPress={() => handleShoppingPreferenceChange("region", item)}
            >
              <Text
                style={[
                  styles.optionPillText,
                  { color: theme.subText },
                  shoppingPreferences.region === item && styles.optionPillTextSelected,
                ]}
              >
                {item}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Price Comfort */}
        <Text style={[styles.subText, { color: theme.subText, marginBottom: spacing.xs, marginTop: spacing.md }]}>
          Price comfort
        </Text>
        <View style={styles.pillGroup}>
          {["Budget-friendly", "Balanced", "Premium"].map((item) => (
            <TouchableOpacity
              key={item}
              style={[
                styles.optionPill,
                shoppingPreferences.priceComfort === item && styles.optionPillSelected,
              ]}
              onPress={() => handleShoppingPreferenceChange("priceComfort", item)}
            >
              <Text
                style={[
                  styles.optionPillText,
                  { color: theme.subText },
                  shoppingPreferences.priceComfort === item && styles.optionPillTextSelected,
                ]}
              >
                {item}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Delivery Time */}
        <Text style={[styles.subText, { color: theme.subText, marginBottom: spacing.xs, marginTop: spacing.md }]}>
          Preferred delivery time
        </Text>
        <View style={styles.pillGroup}>
          {["Any", "Same day", "Next day"].map((item) => (
            <TouchableOpacity
              key={item}
              style={[
                styles.optionPill,
                shoppingPreferences.deliveryTime === item && styles.optionPillSelected,
              ]}
              onPress={() => handleShoppingPreferenceChange("deliveryTime", item)}
            >
              <Text
                style={[
                  styles.optionPillText,
                  { color: theme.subText },
                  shoppingPreferences.deliveryTime === item && styles.optionPillTextSelected,
                ]}
              >
                {item}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Autoplay */}
        <View style={styles.toggleRow}>
          <Text style={[styles.label, { color: theme.text }]}>Autoplay highlights</Text>
          <Switch
            value={shoppingPreferences.autoplay}
            onValueChange={() => handleShoppingPreferenceToggle("autoplay")}
            trackColor={{ true: colors.peach }}
          />
        </View>
      </View>

      <View style={styles.divider} />

      {/* Sort & Filter Settings */}
      <View style={styles.subBlock}>
        <Text style={[styles.label, { color: theme.text, marginBottom: spacing.sm }]}>
          Sort & Filter Settings
        </Text>

        {/* Sort By */}
        <Text style={[styles.subText, { color: theme.subText, marginBottom: spacing.xs }]}>
          Default sorting
        </Text>
        <View style={styles.pillGroup}>
          {["Relevance", "Price Low-High", "Price High-Low", "Newest", "Rating"].map((item) => (
            <TouchableOpacity
              key={item}
              style={[
                styles.optionPill,
                shoppingPreferences.sortBy === item && styles.optionPillSelected,
              ]}
              onPress={() => handleShoppingPreferenceChange("sortBy", item)}
            >
              <Text
                style={[
                  styles.optionPillText,
                  { color: theme.subText },
                  shoppingPreferences.sortBy === item && styles.optionPillTextSelected,
                ]}
              >
                {item}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Filter Options */}
        <View style={styles.toggleRow}>
          <Text style={[styles.label, { color: theme.text }]}>Minimum 4★ rating</Text>
          <Switch
            value={shoppingPreferences.minimumRating >= 4}
            onValueChange={(value) => handleShoppingPreferenceChange("minimumRating", value ? 4 : 0)}
            trackColor={{ true: colors.peach }}
          />
        </View>

        <View style={styles.toggleRow}>
          <Text style={[styles.label, { color: theme.text }]}>Discount only</Text>
          <Switch
            value={shoppingPreferences.discountOnly}
            onValueChange={() => handleShoppingPreferenceToggle("discountOnly")}
            trackColor={{ true: colors.peach }}
          />
        </View>

        <View style={styles.toggleRow}>
          <Text style={[styles.label, { color: theme.text }]}>Free shipping</Text>
          <Switch
            value={shoppingPreferences.freeShipping}
            onValueChange={() => handleShoppingPreferenceToggle("freeShipping")}
            trackColor={{ true: colors.peach }}
          />
        </View>

        <View style={styles.toggleRow}>
          <Text style={[styles.label, { color: theme.text }]}>In stock only</Text>
          <Switch
            value={shoppingPreferences.inStock}
            onValueChange={() => handleShoppingPreferenceToggle("inStock")}
            trackColor={{ true: colors.peach }}
          />
        </View>

        <View style={styles.toggleRow}>
          <Text style={[styles.label, { color: theme.text }]}>On sale items</Text>
          <Switch
            value={shoppingPreferences.onSale}
            onValueChange={() => handleShoppingPreferenceToggle("onSale")}
            trackColor={{ true: colors.peach }}
          />
        </View>
      </View>

      <View style={styles.divider} />

      {/* Customization Choices */}
      <View style={styles.subBlock}>
        <Text style={[styles.label, { color: theme.text, marginBottom: spacing.sm }]}>
          Customization Choices
        </Text>

        {/* Grid/List View */}
        <View style={styles.toggleRow}>
          <Text style={[styles.label, { color: theme.text }]}>Grid view (vs List view)</Text>
          <Switch
            value={shoppingPreferences.gridView}
            onValueChange={() => handleShoppingPreferenceToggle("gridView")}
            trackColor={{ true: colors.peach }}
          />
        </View>

        {/* Items per Page */}
        <View style={styles.toggleRow}>
          <Text style={[styles.label, { color: theme.text }]}>Show {shoppingPreferences.itemsPerPage} items per page</Text>
          <Switch
            value={shoppingPreferences.itemsPerPage === 20}
            onValueChange={(value) => handleShoppingPreferenceChange("itemsPerPage", value ? 20 : 10)}
            trackColor={{ true: colors.peach }}
          />
        </View>

        {/* Auto-refresh */}
        <View style={styles.toggleRow}>
          <Text style={[styles.label, { color: theme.text }]}>Auto-refresh listings</Text>
          <Switch
            value={shoppingPreferences.autoRefresh}
            onValueChange={() => handleShoppingPreferenceToggle("autoRefresh")}
            trackColor={{ true: colors.peach }}
          />
        </View>
      </View>

      <View style={styles.divider} />

      {/* Advanced Settings */}
      <View style={styles.subBlock}>
        <Text style={[styles.label, { color: theme.text, marginBottom: spacing.sm }]}>
          Advanced Settings
        </Text>

        {/* Data Saver Mode */}
        <View style={styles.toggleRow}>
          <Text style={[styles.label, { color: theme.text }]}>Data saver mode</Text>
          <Switch
            value={shoppingPreferences.dataSaverMode}
            onValueChange={() => handleShoppingPreferenceToggle("dataSaverMode")}
            trackColor={{ true: colors.peach }}
          />
        </View>

        {/* Offline Browsing */}
        <View style={styles.toggleRow}>
          <Text style={[styles.label, { color: theme.text }]}>Offline browsing</Text>
          <Switch
            value={shoppingPreferences.offlineBrowsing}
            onValueChange={() => handleShoppingPreferenceToggle("offlineBrowsing")}
            trackColor={{ true: colors.peach }}
          />
        </View>

        {/* Push Notifications for Deals */}
        <View style={styles.toggleRow}>
          <Text style={[styles.label, { color: theme.text }]}>Push notifications for deals</Text>
          <Switch
            value={shoppingPreferences.pushNotificationsDeals}
            onValueChange={() => handleShoppingPreferenceToggle("pushNotificationsDeals")}
            trackColor={{ true: colors.peach }}
          />
        </View>
      </View>

      <Text style={[styles.footerText, { color: theme.subText }]}>
        Your preferences are automatically saved and will enhance your shopping experience across Auri.
      </Text>
    </View>
  </View>
  );

  const renderBecomeSellerContent = () => (
    <View style={styles.subBlock}>
      <Text style={[styles.subText, { color: theme.subText, marginBottom: spacing.lg }]}>
        Ready to start selling on Auri? Join our marketplace and start reaching customers today.
      </Text>

      <View
        style={[
          styles.placeholderCard,
          {
            borderColor: "rgba(255,255,255,0.2)",
            backgroundColor: "rgba(255,255,255,0.05)",
            marginBottom: spacing.lg,
          },
        ]}
      >
        <Text style={[styles.label, { color: theme.text, marginBottom: spacing.sm }]}>
          🚀 Why Sell on Auri?
        </Text>
        <Text style={[styles.subText, { color: theme.subText, marginBottom: spacing.xs }]}>
          • Reach outside engaged
        </Text>
        <Text style={[styles.subText, { color: theme.subText, marginBottom: spacing.xs }]}>
          • Low fees and secure payments
        </Text>
        <Text style={[styles.subText, { color: theme.subText, marginBottom: spacing.xs }]}>
          • Built-in analytics and insights
        </Text>
        <Text style={[styles.subText, { color: theme.subText }]}>
          • 24/7 seller support
        </Text>
      </View>

      <Button
        title="Go to Dashboard"
        variant="ghost"
        onPress={() => Linking.openURL("https://auri-sellers.vercel.app")}
        style={{ marginBottom: spacing.md }}
      />

      <Text style={[styles.subText, { color: theme.subText }]}>
        By clicking "Go to Dashboard", you'll be redirected to our seller portal where you can set up your shop, add products, and start selling.
      </Text>
    </View>
  );

  const renderShoppingContent = () => (
    <View style={styles.subBlock}>
      <Text style={[styles.subText, { color: theme.subText, marginBottom: spacing.lg }]}>
        Customize your shopping experience and explore selling opportunities on Auri.
      </Text>
      
      {/* Shopping Preferences */}
      <View style={styles.subBlock}>
        <Text style={[styles.label, { color: theme.text, marginBottom: spacing.sm }]}>
          Shopping Preferences
        </Text>
        <Text style={[styles.subText, { color: theme.subText, marginBottom: spacing.md }]}>
          Set up your personalized shopping preferences including region, pricing, and delivery options.
        </Text>
        <Button
          title="Customize Preferences"
          variant="ghost"
          onPress={() => setSelectedSetting("shoppingPreferences")}
        />
      </View>
      
      <View style={styles.divider} />
      
      {/* Become a Seller */}
      <View style={styles.subBlock}>
        <Text style={[styles.label, { color: theme.text, marginBottom: spacing.sm }]}>
          Become a Seller
        </Text>
        <Text style={[styles.subText, { color: theme.subText, marginBottom: spacing.md }]}>
          Ready to start selling on Auri? Set up your seller dashboard and start reaching customers today.
        </Text>
        <Button
          title="Go to Dashboard"
          variant="ghost"
          onPress={() => Linking.openURL("https://auri-green.vercel.app/")}
        />
      </View>
    </View>
  );

  const renderSubSetting = () => {
    switch (selectedSetting) {
      case "supportAuri":
        return (
          <Section title="Support Auri">
            <View style={styles.subSectionContent}>
              <Text style={[styles.subTextLarge, { color: theme.subText }]}>
                Support Auri's growth by donating $10 and gain access to the
                Wishlist Program
              </Text>
              <View style={styles.subBlock}>
                <Text style={[styles.label, { color: theme.subText }]}>
                  Donate via PayPal
                </Text>
                <TouchableOpacity
                  style={[
                    styles.actionButton,
                    { backgroundColor: colors.peach },
                  ]}
                  onPress={openPayPal}
                >
                  <Text style={styles.actionButtonText}>Go to PayPal</Text>
                </TouchableOpacity>
              </View>
              <View style={styles.subBlock}>
                <Text style={[styles.label, { color: theme.subText }]}>
                  Donate via GCash
                </Text>
                <TouchableOpacity
                  style={[
                    styles.secondaryButton,
                    { borderColor: colors.peach },
                  ]}
                  onPress={toggleGcashQR}
                >
                  <Text
                    style={[
                      styles.secondaryButtonText,
                      { color: colors.peach },
                    ]}
                  >
                    {supportDetails.gcashVisible
                      ? "Hide QR Code"
                      : "Show QR Code"}
                  </Text>
                </TouchableOpacity>
                {supportDetails.gcashVisible ? (
                  <View
                    style={[
                      styles.qrPlaceholder,
                      { borderColor: "rgba(255,255,255,0.2)" },
                    ]}
                  >
                    <Image
                      source={
                        supportDetails.gcashQR?.startsWith("http")
                          ? { uri: supportDetails.gcashQR }
                          : GCASH_QR_IMAGE
                      }
                      style={styles.qrPlaceholder}
                    />
                  </View>
                ) : null}
                {supportDetails.gcashVisible ? (
                  <TouchableOpacity
                    style={[
                      styles.secondaryButton,
                      { borderColor: colors.peach },
                    ]}
                    onPress={downloadGcashQR}
                  >
                    <Text
                      style={[
                        styles.secondaryButtonText,
                        { color: colors.peach },
                      ]}
                    >
                      Download QR Code
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </View>
              <View style={styles.subBlock}>
                <Text
                  style={[
                    styles.label,
                    { color: theme.subText, marginTop: spacing.md },
                  ]}
                >
                  Buy a wishlist ticket for $5 instead
                </Text>
                <TouchableOpacity
                  style={[
                    styles.actionButton,
                    { backgroundColor: colors.peach },
                    (processingTicket || wishlistProgramDisabled) &&
                      styles.disabledActionButton,
                  ]}
                  onPress={wishlistProgramDisabled ? undefined : buyTicket}
                  disabled={processingTicket || wishlistProgramDisabled}
                >
                  <Text style={styles.actionButtonText}>Buy $5 Ticket</Text>
                </TouchableOpacity>
                {wishlistProgramDisabled ? (
                  <Text
                    style={[
                      styles.footerText,
                      { color: theme.subText, textAlign: "center" },
                    ]}
                  >
                    Ticket sales are paused while cooling down
                  </Text>
                ) : null}
              </View>
              <View
                style={[
                  styles.placeholderCard,
                  {
                    borderColor: "rgba(255,255,255,0.2)",
                    backgroundColor: processingTicket
                      ? "rgba(0,0,0,0.06)"
                      : "rgba(255,255,255,0.05)",
                    opacity: processingTicket ? 0.9 : 1,
                  },
                ]}
              >
                <Text style={[styles.label, { color: theme.text }]}>
                  Your Current Support Tier
                </Text>

                {processingTicket ? (
                  <View
                    style={{
                      alignItems: "center",
                      paddingVertical: spacing.md,
                    }}
                  >
                    <Text style={[styles.footerText, { color: theme.subText }]}>
                      Ticket Active — 24-hour cooldown
                    </Text>
                    <Text
                      style={[
                        styles.sectionTitle,
                        { color: theme.text, marginTop: 8 },
                      ]}
                    >
                      {Math.floor(secondsLeft / 3600)}h{" "}
                      {Math.floor((secondsLeft % 3600) / 60)}m{" "}
                      {secondsLeft % 60}s
                    </Text>
                    <Text
                      style={[
                        styles.subText,
                        { color: theme.subText, marginTop: 6 },
                      ]}
                    >
                      Your wishlist entry is active. You can add items to your
                      wishlist during this period
                    </Text>

                    <Text
                      style={{
                        color: theme.subText,
                        fontSize: 13,
                        marginTop: spacing.sm,
                        textAlign: "center",
                      }}
                    >
                      It is recommended to take a photo of your purchase. Our
                      team may ask for proof of purchase, just in case
                    </Text>
                  </View>
                ) : (
                  <Text style={[styles.footerText, { color: theme.subText }]}>
                    {supportMessage || supportStatusMessage}
                  </Text>
                )}
              </View>
              <View style={styles.subBlock}>
                <TouchableOpacity
                  style={[
                    styles.actionButton,
                    { backgroundColor: colors.peach },
                    (!canJoinWishlist ||
                      processingTicket ||
                      wishlistProgramDisabled) &&
                      styles.disabledActionButton,
                  ]}
                  onPress={wishlistProgramDisabled ? undefined : joinWishlist}
                  disabled={
                    !canJoinWishlist ||
                    processingTicket ||
                    wishlistProgramDisabled
                  }
                >
                  <Text style={styles.actionButtonText}>
                    Join Wishlist Program
                  </Text>
                </TouchableOpacity>
                {wishlistProgramDisabled ? (
                  <Text style={[styles.footerText, { color: theme.subText }]}>
                    Wishlist access is temporarily paused while we revamp the
                    experience.
                  </Text>
                ) : null}
                {!wishlistProgramDisabled && !canJoinWishlist ? (
                  <Text style={[styles.footerText, { color: theme.subText }]}>
                    Donate $10+ or buy a ticket to unlock Wishlist access
                  </Text>
                ) : null}
              </View>
              <Text style={[styles.footerText, { color: theme.subText }]}>
                Every dollar helps Innoxation and Auri build a better platform
                for the community
              </Text>
            </View>
          </Section>
        );

      case "wishlistProgram": {
        const helperText =
          supportTier === "none"
            ? "Donate $10+ or buy a ticket to unlock wishlist submissions"
            : unlockedSlots === 1
            ? "You can submit 1 item"
            : "You can submit up to 3 items";
        const wishlistSubmissionPaused = wishlistProgramDisabled;
        const submitDisabled =
          wishlistSubmissionPaused ||
          unlockedSlots === 0 ||
          supportDetails.wishlistSubmitted;
        return (
          <Section title="Wishlist Program">
            <View style={styles.subSectionContent}>
              <Text style={[styles.subText, { color: theme.subText }]}>
                {helperText}
              </Text>
              <View
                style={[
                  styles.disabledBanner,
                  {
                    borderColor: "rgba(255,255,255,0.2)",
                    backgroundColor: "rgba(255,255,255,0.05)",
                  },
                ]}
              >
                <Text style={[styles.subText, { color: theme.subText }]}>
                  {unlockedSlots === 0
                    ? "Wishlist entries unlock with $10+ donations or ticket purchases."
                    : unlockedSlots === 1
                    ? "Ticket tier unlocked: submit your top dream item."
                    : "Full tier unlocked: submit three dream items."}
                </Text>
              </View>
              <View style={styles.subBlock}>
                {["item1", "item2", "item3"].map((key, index) => {
                  const isEditable = index < unlockedSlots;
                  return (
                    <WishlistItemInput
                      key={key}
                      itemKey={key}
                      index={index}
                      isEditable={isEditable}
                      value={wishlistItems[key]}
                    />
                  );
                })}
              </View>
              {supportDetails.wishlistSubmitted ? (
                <Text style={[styles.footerText, { color: theme.subText }]}>
                  Wishlist submitted. We'll contact you via your email.
                </Text>
              ) : null}
            </View>
            <View style={styles.subBlock}>
              <TouchableOpacity
                style={[
                  styles.actionButton,
                  { backgroundColor: colors.peach },
                  submitDisabled && styles.disabledActionButton,
                ]}
                onPress={submitWishlist}
                disabled={submitDisabled}
              >
                <Text style={styles.actionButtonText}>Submit Wishlist</Text>
              </TouchableOpacity>
              {wishlistSubmissionPaused ? (
                <Text
                  style={[
                    styles.footerText,
                    { color: theme.subText, textAlign: "center" },
                  ]}
                >
                  Wishlist submissions are temporarily disabled while we tidy
                  things up.
                </Text>
              ) : null}
            </View>
          </Section>
        );
      }

      case "account":
        return (
          <Section title="Account Settings">
            <View style={styles.subSectionContent}>
              {renderAccountChangePasswordContent()}
              <View style={styles.divider} />
              {renderAccountSyncPlatformsContent()}
              <View style={styles.divider} />
              {renderAccountTwoFactorContent()}
            </View>
          </Section>
        );

      case "changePassword":
        return (
          <Section title="Change Password">
            <View style={styles.subSectionContent}>
              {renderAccountChangePasswordContent()}
            </View>
          </Section>
        );

      case "syncPlatforms":
        return (
          <Section title="Sync Platforms">
            <View style={styles.subSectionContent}>
              {renderAccountSyncPlatformsContent()}
            </View>
          </Section>
        );

      case "twoFactorAuth":
        return (
          <Section title="Two-Factor Authentication">
            <View style={styles.subSectionContent}>
              {renderAccountTwoFactorContent()}
            </View>
          </Section>
        );

      case "payments":
        return (
          <Section title="Payments">
            <View style={styles.subSectionContent}>
              {renderAccountPaymentsContent()}
            </View>
          </Section>
        );

      case "privacySecurity":
        return (
          <Section title="Privacy & Security">
            <View style={styles.subSectionContent}>
              {renderPrivacyBlockedAccountsContent()}
              <View style={styles.divider} />
              {renderPrivacyActivityStatusContent()}
              <View style={styles.divider} />
              {renderPrivacyCommentsContent()}
              {renderPrivacyFooter()}
            </View>
          </Section>
        );

      case "blockedAccounts":
        return (
          <Section title="Blocked Accounts">
            <View style={styles.subSectionContent}>
              {renderPrivacyBlockedAccountsContent()}
              {renderPrivacyFooter()}
            </View>
          </Section>
        );

      case "activityStatus":
        return (
          <Section title="Activity Status">
            <View style={styles.subSectionContent}>
              {renderPrivacyActivityStatusContent()}
              {renderPrivacyFooter()}
            </View>
          </Section>
        );

      case "commentsMessages":
        return (
          <Section title="Allow Comments & Messages">
            <View style={styles.subSectionContent}>
              {renderPrivacyCommentsContent()}
              {renderPrivacyFooter()}
            </View>
          </Section>
        );

      case "notifications":
        return (
          <Section title="Notifications">
            <View style={styles.subSectionContent}>
              {renderNotificationsPushContent()}
              <View style={styles.divider} />
              {renderNotificationsEmailContent()}
              <View style={styles.divider} />
              {renderNotificationsCategoriesContent()}
              {renderNotificationsFooter()}
            </View>
          </Section>
        );

      case "pushNotifications":
        return (
          <Section title="Push Notifications">
            <View style={styles.subSectionContent}>
              {renderNotificationsPushContent()}
              {renderNotificationsFooter()}
            </View>
          </Section>
        );

      case "emailNotifications":
        return (
          <Section title="Email Notifications">
            <View style={styles.subSectionContent}>
              {renderNotificationsEmailContent()}
              {renderNotificationsFooter()}
            </View>
          </Section>
        );

      case "notificationCategories":
        return (
          <Section title="Notification Categories">
            <View style={styles.subSectionContent}>
              {renderNotificationsCategoriesContent()}
              {renderNotificationsFooter()}
            </View>
          </Section>
        );

      case "contentMedia":
        return (
          <Section title="Content & Media">
            <View style={styles.subSectionContent}>
              {renderContentAutoplayContent()}
              <View style={styles.divider} />
              {renderContentHighQualityContent()}
              {renderContentMediaFooter()}
            </View>
          </Section>
        );

      case "autoplayVideos":
        return (
          <Section title="Autoplay Videos">
            <View style={styles.subSectionContent}>
              {renderContentAutoplayContent()}
              {renderContentMediaFooter()}
            </View>
          </Section>
        );

      case "highQualityMedia":
        return (
          <Section title="High Quality Media">
            <View style={styles.subSectionContent}>
              {renderContentHighQualityContent()}
              {renderContentMediaFooter()}
            </View>
          </Section>
        );

      case "support":
        return (
          <Section title="Support">
            <View style={styles.subSectionContent}>
              {renderSupportHelpCenterContent()}
              <View style={styles.divider} />
              {renderSupportReportProblemContent()}
              <View style={styles.divider} />
              {renderSupportAboutContent()}
            </View>
          </Section>
        );

      case "helpCenter":
        return (
          <Section title="Help Center">
            <View style={styles.subSectionContent}>
              {renderSupportHelpCenterContent()}
            </View>
          </Section>
        );

      case "reportProblem":
        return (
          <Section title="Report a Problem">
            <View style={styles.subSectionContent}>
              {renderSupportReportProblemContent()}
            </View>
          </Section>
        );

      case "aboutSupport":
        return (
          <Section title="About">
            <View style={styles.subSectionContent}>
              {renderSupportAboutContent()}
            </View>
          </Section>
        );

      case "referrals":
        return (
          <Section title="Referral Rewards">
            <View style={styles.subSectionContent}>
              <Text style={[styles.subText, { color: theme.subText }]}>
                Invite friends and earn Auri rewards. Share your referral code
                and track progress right here.
              </Text>
              <View style={styles.subBlock}>
                <Text style={[styles.label, { color: theme.text }]}>
                  Your referral code
                </Text>
                <View
                  style={[
                    styles.placeholderCard,
                    {
                      borderColor: "rgba(255,255,255,0.2)",
                      backgroundColor: "rgba(255,255,255,0.05)",
                    },
                  ]}
                >
                  <Text style={[styles.sectionTitle, { color: theme.text }]}>
                    {referralDetails.code}
                  </Text>
                  <Text style={[styles.subText, { color: theme.subText }]}>
                    Share this code to unlock extra creator perks for both of
                    you.
                  </Text>
                </View>
                <View style={styles.inlineActions}>
                  <TouchableOpacity
                    style={[
                      styles.secondaryButton,
                      { borderColor: colors.peach },
                    ]}
                    onPress={handleCopyReferral}
                  >
                    <Text
                      style={[
                        styles.secondaryButtonText,
                        { color: colors.peach },
                      ]}
                    >
                      Copy Code
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.secondaryButton,
                      { borderColor: colors.peach },
                    ]}
                    onPress={handleShareReferral}
                  >
                    <Text
                      style={[
                        styles.secondaryButtonText,
                        { color: colors.peach },
                      ]}
                    >
                      Share Code
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
              <View style={styles.subBlock}>
                <Text style={[styles.subText, { color: theme.subText }]}>
                  Your success rate is tracked in real-time behind the scenes.
                  Earn rewards as your friends join and create with Auri.
                </Text>
              </View>
            </View>
          </Section>
        );

      case "shopping":
        return (
          <Section title="Shopping">
            <View style={styles.subSectionContent}>
              {renderShoppingContent()}
            </View>
          </Section>
        );

      case "shoppingPreferences":
        return (
          <Section title="Shopping Preferences">
            <View style={styles.subSectionContent}>
              {renderShoppingPreferencesContent()}
            </View>
          </Section>
        );

      case "becomeSeller":
        return (
          <Section title="Become a Seller">
            <View style={styles.subSectionContent}>
              {renderBecomeSellerContent()}
            </View>
          </Section>
        );

      default:
        return null;
    }
  };
  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: theme.background }}
      edges={["top", "left", "right"]}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="always"
      >
        {/* Header */}
        <View style={styles.header}>
          <Pressable onPress={handleHeaderBack}>
            <Feather name="chevron-left" size={24} color={theme.text} />
          </Pressable>
          <Text style={[styles.title, { color: theme.text }]}>
            {headerTitle}
          </Text>
          <View style={{ width: 24 }} />
        </View>

        {!selectedSetting ? (
          <>
            {/* Theme */}
            <ThemeSwitches />

            {/* Preferences */}
            <PreferenceSwitches />

            <Section title="Support Auri">
              <Row
                label="Support Auri"
                subtext="Help Auri grow with donations"
                icon="heart"
                onPress={() => setSelectedSetting("supportAuri")}
              />
              <Row
                label="Wishlist Program"
                subtext="3 dream items"
                icon="gift"
                onPress={() => setSelectedSetting("wishlistProgram")}
              />
              <Row
                label="Referral Rewards"
                subtext="Invite friends and earn Auri rewards"
                icon="users"
                onPress={() => setSelectedSetting("referrals")}
              />
            </Section>

            {/* Shopping */}
            <Section title="Shopping">
              <Row
                label="Shopping Preferences"
                subtext="Customize your shopping experience"
                icon="shopping-bag"
                onPress={() => setSelectedSetting("shoppingPreferences")}
              />
              <Row
                label="Become a Seller"
                subtext="Start selling on Auri"
                icon="package"
                onPress={() => setSelectedSetting("becomeSeller")}
              />
            </Section>

            {/* Account */}
            <Section title="Account">
              <Row
                label="Change Password"
                subtext="Update your credentials"
                icon="lock"
                onPress={() => setSelectedSetting("changePassword")}
              />
              <Row
                label="Sync Platforms"
                subtext="Seamless data across Innoxation apps"
                icon="refresh-ccw"
                onPress={() => setSelectedSetting("syncPlatforms")}
              />
              <Row
                label="Two-Factor Auth"
                subtext="Add extra security"
                icon="shield"
                onPress={() => setSelectedSetting("twoFactorAuth")}
              />
              <Row
                label="Payments"
                subtext="Manage payment methods"
                icon="credit-card"
                onPress={() => setSelectedSetting("payments")}
              />
            </Section>

            {/* Privacy & Security */}
            <Section title="Privacy & Security">
              <Row
                label="Blocked Accounts"
                subtext="Manage who you've blocked"
                icon="slash"
                onPress={() => setSelectedSetting("blockedAccounts")}
              />
              <Row
                label="Activity Status"
                subtext="Show when you're active"
                icon="eye"
                onPress={() => setSelectedSetting("activityStatus")}
              />
              <Row
                label="Comments & Messages"
                subtext="Control who can interact"
                icon="message-square"
                onPress={() => setSelectedSetting("commentsMessages")}
              />
            </Section>

            {/* Notifications */}
            <Section title="Notifications">
              <Row
                label="Push Notifications"
                icon="bell"
                onPress={() => setSelectedSetting("pushNotifications")}
              />
              <Row
                label="Email Notifications"
                icon="mail"
                onPress={() => setSelectedSetting("emailNotifications")}
              />
              <Row
                label="Categories"
                subtext="Likes, Comments, Follows..."
                icon="sliders"
                onPress={() => setSelectedSetting("notificationCategories")}
              />
            </Section>

            {/* Content & Media */}
            <Section title="Content & Media">
              <Row
                label="Autoplay Videos"
                icon="play"
                onPress={() => setSelectedSetting("autoplayVideos")}
              />
              <Row
                label="High Quality Media"
                subtext="Always or Wi-Fi only"
                icon="image"
                onPress={() => setSelectedSetting("highQualityMedia")}
              />
            </Section>

            {/* Support */}
            <Section title="Support">
              <Row
                label="Take Tutorial"
                subtext="Learn how to use Auri"
                icon="play-circle"
                onPress={() => {
                  navigation.navigate("Tutorial", { fromSettings: true });
                }}
              />
              <Row
                label="Help Center"
                icon="help-circle"
                onPress={() => setSelectedSetting("helpCenter")}
              />
              <Row
                label="Report a Problem"
                icon="alert-triangle"
                onPress={() => setSelectedSetting("reportProblem")}
              />
              <Row
                label="About"
                subtext="Version, Terms, Privacy"
                icon="info"
                onPress={() => setSelectedSetting("aboutSupport")}
              />
            </Section>
          </>
        ) : (
          renderSubSetting()
        )}

        {/* Switch Accounts */}
        <Button
          title="Switch Accounts"
          variant="ghost"
          //onPress={() => navigation.navigate("SwitchAccounts")}
          style={{ opacity: 0.75 }}
        />

        {/* Logout */}
        <Button
          title="Logout"
          variant="ghost"
          //onPress={() => {
          //  dispatch(logout());
          //  navigation.reset({
          //    index: 0,
          //    routes: [{ name: "Auth" }],
          //  });
          //}}
          style={{ opacity: 0.75 }}
        />
      </ScrollView>
      {showCardsPopup && (
        <CardsPopup
          showCards={showCardsPopup}
          setShowCards={setShowCardsPopup}
        />
      )}
      {showPaypalPopup && (
        <PaypalPopup
          showPaypal={showPaypalPopup}
          setShowPaypal={setShowPaypalPopup}
        />
      )}
      {showGcashPopup && (
        <GcashPopup
          showGcash={showGcashPopup}
          setShowGcash={setShowGcashPopup}
        />
      )}
      {showCashPopup && (
        <CashPopup showCash={showCashPopup} setShowCash={setShowCashPopup} />
      )}
    </SafeAreaView>
  );
};
