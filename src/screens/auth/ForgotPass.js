import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  TextInput,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as MailComposer from "expo-mail-composer";
import { useNavigation } from "@react-navigation/native";

import { useAppTheme } from "../../theme";
import { spacing, radii, colors } from "../../theme/tokens";

const SUPPORT_EMAIL = "innoxation.tech@gmail.com";
const EMAIL_SUBJECT = "Auri - I lost my account";
const FIXED_MESSAGE = "Auri I lost my account";
const MAX_NOTE_WORDS = 15;

export default function ForgotPass() {
  const navigation = useNavigation();
  const theme = useAppTheme();

  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  const [email, setEmail] = useState("");
  const [isSending, setIsSending] = useState(false);

  const handleBackPress = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    }
  }, [navigation]);

  const handleNoteChange = useCallback((text) => {
    const words = text.trim().split(/\s+/).filter(Boolean);
    if (words.length <= MAX_NOTE_WORDS) {
      setNote(text);
    }
  }, []);

  const getWordCount = () => {
    const words = note.trim().split(/\s+/).filter(Boolean);
    return words.length;
  };

  const handleSendSupport = useCallback(async () => {
    if (!name.trim() || !email.trim()) {
      return;
    }

    const noteText = note.trim()
      ? `\n\nNote (${getWordCount()}/${MAX_NOTE_WORDS} words):\n${note.trim()}`
      : "";

    const fullBody = `${FIXED_MESSAGE}

From: ${name.trim()}
Email: ${email.trim()}${noteText}`;

    setIsSending(true);
    try {
      const result = await MailComposer.composeAsync({
        subject: EMAIL_SUBJECT,
        body: fullBody,
        recipients: [SUPPORT_EMAIL],
      });
      console.log("Email composer result:", result);

      // Reset form on success
      if (result.status === "sent" || result.status === "saved") {
        setName("");
        setNote("");
        setEmail("");
      }
    } catch (error) {
      console.warn("Failed to open email composer", error);
    } finally {
      setIsSending(false);
    }
  }, [name, email, note]);

  const isFormValid = name.trim().length > 0 && email.trim().length > 0;

  return (
    <SafeAreaView
      edges={["top", "left", "right"]}
      style={[styles.container, { backgroundColor: theme.background }]}
    >
      {/* Header - matching NotificationsScreen.js style */}
      <View style={[styles.headerRow, { borderBottomColor: theme.border }]}>
        <Pressable
          onPress={handleBackPress}
          hitSlop={8}
          style={[
            styles.backButton,
            { borderColor: theme.border, backgroundColor: theme.card },
          ]}
        >
          <Feather name="arrow-left" size={18} color={theme.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: theme.text }]}>
          Account Recovery
        </Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Intro Text */}
        <View style={styles.introSection}>
          <Text style={[styles.introSubtitle, { color: theme.subText }]}>
            Fill out the form below and our support team will help you recover
            your account.
          </Text>
        </View>

        {/* Support Form */}
        <View style={styles.formSection}>
          {/* Name Input */}
          <View style={styles.inputGroup}>
            <Text style={[styles.inputLabel, { color: theme.text }]}>
              Your Name
            </Text>
            <View
              style={[
                styles.inputContainer,
                { backgroundColor: theme.card, borderColor: theme.border },
              ]}
            >
              <TextInput
                style={[styles.input, { color: theme.text }]}
                placeholder="Enter your name"
                placeholderTextColor={theme.subText}
                value={name}
                onChangeText={setName}
                autoCapitalize="words"
              />
            </View>
          </View>

          {/* Fixed Message */}
          <View style={styles.inputGroup}>
            <Text style={[styles.inputLabel, { color: theme.text }]}>
              Message
            </Text>
            <View
              style={[
                styles.fixedMessageContainer,
                {
                  backgroundColor: `${colors.peach}15`,
                  borderColor: `${colors.peach}30`,
                },
              ]}
            >
              <Text style={[styles.fixedMessageText, { color: theme.text }]}>
                {FIXED_MESSAGE}
              </Text>
              <Text
                style={[styles.fixedMessageSubtext, { color: theme.subText }]}
              >
                This message cannot be changed
              </Text>
            </View>
          </View>

          {/* Note Input */}
          <View style={styles.inputGroup}>
            <View style={styles.labelRow}>
              <Text style={[styles.inputLabel, { color: theme.text }]}>
                Add a Note (Optional)
              </Text>
              <Text
                style={[
                  styles.wordCount,
                  {
                    color:
                      getWordCount() > 0
                        ? getWordCount() >= MAX_NOTE_WORDS
                          ? colors.blush
                          : colors.peach
                        : theme.subText,
                  },
                ]}
              >
                {getWordCount()}/{MAX_NOTE_WORDS} words
              </Text>
            </View>
            <View
              style={[
                styles.inputContainer,
                { backgroundColor: theme.card, borderColor: theme.border },
              ]}
            >
              <TextInput
                style={[styles.input, { color: theme.text }]}
                placeholder="Add anything you would like us to know about"
                placeholderTextColor={theme.subText}
                value={note}
                onChangeText={handleNoteChange}
                multiline
                textAlignVertical="top"
              />
            </View>
          </View>

          {/* Email Input */}
          <View style={styles.inputGroup}>
            <Text style={[styles.inputLabel, { color: theme.text }]}>
              Your Email
            </Text>
            <View
              style={[
                styles.inputContainer,
                { backgroundColor: theme.card, borderColor: theme.border },
              ]}
            >
              <TextInput
                style={[styles.input, { color: theme.text }]}
                placeholder="Enter your Auri email if you remember it"
                placeholderTextColor={theme.subText}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>
          </View>

          {/* Send Button */}
          <Pressable
            style={[
              styles.sendButton,
              {
                backgroundColor: isFormValid
                  ? colors.peach
                  : `${colors.peach}50`,
              },
            ]}
            onPress={handleSendSupport}
            disabled={!isFormValid || isSending}
          >
            {isSending ? (
              <ActivityIndicator size="small" color={colors.white} />
            ) : (
              <>
                <Feather name="send" size={18} color={colors.white} />
                <Text style={styles.sendButtonText}>Send to Support</Text>
              </>
            )}
          </Pressable>
        </View>

        {/* Security Note */}
        <View style={styles.securityNote}>
          <Feather name="shield" size={16} color={colors.teal} />
          <Text style={[styles.securityText, { color: theme.subText }]}>
            Your account security is our priority. We&apos;ll respond within
            24-48 hours.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.slate900,
    paddingHorizontal: spacing.md,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingBottom: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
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
  scrollContent: {
    paddingBottom: spacing.xxl,
  },
  introSection: {
    marginTop: spacing.lg,
    marginBottom: spacing.xl,
  },
  introTitle: {
    fontSize: 24,
    fontWeight: "700",
    marginBottom: spacing.sm,
  },
  introSubtitle: {
    fontSize: 15,
    lineHeight: 22,
  },
  formSection: {
    gap: spacing.lg,
  },
  inputGroup: {
    gap: spacing.sm,
  },
  labelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: "600",
  },
  wordCount: {
    fontSize: 12,
    fontWeight: "500",
  },
  inputContainer: {
    borderRadius: radii.input,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  input: {
    fontSize: 15,
    minHeight: 44,
  },
  fixedMessageContainer: {
    borderRadius: radii.input,
    borderWidth: 1,
    padding: spacing.md,
  },
  fixedMessageText: {
    fontSize: 15,
    fontWeight: "600",
    marginBottom: spacing.xs,
  },
  fixedMessageSubtext: {
    fontSize: 12,
  },
  sendButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    paddingVertical: spacing.md,
    borderRadius: radii.button,
    marginTop: spacing.sm,
  },
  sendButtonText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: "600",
  },
  securityNote: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
    paddingHorizontal: spacing.sm,
    marginTop: spacing.lg,
  },
  securityText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
  },
});
