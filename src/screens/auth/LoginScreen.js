import React, { useState } from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useDispatch } from "react-redux";
import * as Haptics from "expo-haptics";
import { StatusBar } from "expo-status-bar";
import { Input } from "../../components/Input";
import { Button } from "../../components/Button";
import { databases, APPWRITE_DATABASE_ID, COLLECTION_USERS_ID } from "../../lib/Appwrite";
import { upsertUser } from "../../store/slices/usersSlice";
import { safeLogin } from "../../lib/Auth";
import { useAppTheme } from "../../theme";
import { spacing } from "../../theme/tokens";
import { loginSuccess } from "../../store/slices/authSlice";

export const LoginScreen = ({ navigation }) => {
  const theme = useAppTheme();
  const dispatch = useDispatch();
  const [email, setEmail] = useState("you@auri.app");
  const [password, setPassword] = useState("AuriPass1");
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

    const handleLogin = async () => {
    if (!email || !password) {
      setError("Please enter your email and password.");
      return;
    }

    setError(null);
    setLoading(true);

    const normalizedEmail = email.trim();

    try {
      const user = await safeLogin(normalizedEmail, password);
      console.log("Logged in account:", user);

      let profileDoc = null;
      try {
        profileDoc = await databases.getDocument(
          APPWRITE_DATABASE_ID,
          COLLECTION_USERS_ID,
          user.$id
        );
      } catch (profileError) {
        console.warn("Unable to load profile after login", profileError);
      }

      const profilePayload = profileDoc
        ? {
            id: profileDoc.$id,
            name:
              profileDoc.name ??
              user.name ??
              profileDoc.displayName ??
              user.email,
            email: profileDoc.email ?? user.email,
            avatarUri:
              typeof profileDoc.avatarUri === "string" &&
              profileDoc.avatarUri.startsWith("http")
                ? profileDoc.avatarUri
                : null,
            bio: profileDoc.bio ?? "",
            location: profileDoc.location ?? profileDoc.city ?? "",
            city: profileDoc.city ?? "",
            status: profileDoc.status ?? "",
            interests: Array.isArray(profileDoc.interests)
              ? profileDoc.interests
              : [],
            age: profileDoc.age,
            followers: Array.isArray(profileDoc.followers)
              ? profileDoc.followers
              : [],
            following: Array.isArray(profileDoc.following)
              ? profileDoc.following
              : [],
          }
        : {
            id: user.$id,
            name: user.name || normalizedEmail,
            email: user.email,
            avatarUri: null,
            bio: "",
            location: "",
            city: "",
            status: "",
            interests: [],
            followers: [],
            following: [],
          };

      dispatch(loginSuccess({ userId: user.$id }));
      dispatch(upsertUser(profilePayload));

      navigation.getParent()?.navigate("Main");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
    } catch (err) {
      console.error("Login failed", err);
      const friendly = typeof err?.message === "string"
        ? err.message.replace("AppwriteException:", "").trim()
        : null;
      setError(friendly || "Login failed. Please check your credentials.");
    } finally {
      setLoading(false);
    }
  };

  const handleForgot = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setError("Password reset link (mock) sent to your inbox.");
  };

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: theme.background }]}
    >
      <StatusBar style={theme.statusBar} />
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.text }]}>Welcome back</Text>
        <Text style={[styles.subtitle, { color: theme.subText }]}>
          Your circle has been waiting.
        </Text>
      </View>
      <View style={styles.form}>
        <Input
          label="Email"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
        />
        <Input
          label="Password"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
          error={error}
        />
        <Pressable onPress={handleForgot}>
          <Text style={{ color: theme.subText }}>Trouble signing in?</Text>
        </Pressable>
      </View>
      <View style={styles.footer}>
        <Button title="Sign in" onPress={handleLogin} loading={loading} />
        <Text style={{ color: theme.subText }}>
          New here?{" "}
          <Text
            style={{ color: theme.text, fontWeight: "600", opacity: 0.75 }}
            //onPress={() => navigation.navigate("SignupCreds")}
          >
            Create account
          </Text>
        </Text>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xxl,
  },
  header: {
    gap: spacing.sm,
    marginBottom: spacing.xxl,
  },
  title: {
    fontSize: 28,
    fontWeight: "700",
  },
  subtitle: {
    fontSize: 16,
  },
  form: {
    gap: spacing.xl,
  },
  footer: {
    marginTop: spacing.xxl,
    gap: spacing.md,
  },
});



