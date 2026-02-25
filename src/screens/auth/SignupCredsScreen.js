import React, { useState } from "react";
import { View, Text, StyleSheet, Linking, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button } from "../../components/Button";
import { Input } from "../../components/Input";
import { signupWithEmail } from "../../lib/Auth";
import { useAppTheme } from "../../theme";
import { spacing } from "../../theme/tokens";
import { validatePassword } from "../../utils/validators";

export const SignupCredsScreen = ({ navigation }) => {
  const theme = useAppTheme();
  const [email, setEmail] = useState("you@auri.app");
  const [password, setPassword] = useState("AuriPass1");
  const [confirm, setConfirm] = useState("AuriPass1");
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleContinue = async () => {
    const pwdError = validatePassword(password);
    if (pwdError) return setError(pwdError);
    if (password !== confirm) return setError("Passwords must match.");

    setLoading(true);
    try {
      // Create new Appwrite account with default name
      await signupWithEmail(email, password, "Auri User");

      // Continue to profile setup
      navigation.navigate("SignupProfile", { email, password });
      setError(null);
    } catch (err) {
      setError(err?.message || "Signup failed. Try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: theme.background }]}
    >
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.text }]}>
          Secure your space
        </Text>
        <Text style={[styles.subtitle, { color: theme.subText }]}>
          We keep Auri safe for you and your circle.
        </Text>
      </View>
      <View style={styles.form}>
        <Input
          label="Email"
          keyboardType="email-address"
          autoCapitalize="none"
          value={email}
          onChangeText={setEmail}
        />
        <Input
          label="Password"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
          error={error}
        />
        <Input
          label="Confirm Password"
          secureTextEntry
          value={confirm}
          onChangeText={setConfirm}
        />
      </View>
      <View style={styles.footer}>
        <Button title="Continue" onPress={handleContinue} loading={loading} />
      </View>
      <View style={{ marginTop: spacing.md }}>
        <Text style={{ color: theme.subText }}>
          Already have an account?{" "}
          <Text
            style={{ color: theme.text, fontWeight: "600" }}
            onPress={() => navigation.navigate("Login")}
          >
            Login
          </Text>
        </Text>
      </View>
      <View style={styles.termsContainer}>
        <Text style={[styles.termsText, { color: theme.subText }]}>
          By creating an account, you agree to our{" "}
          <Pressable
            onPress={() =>
              Linking.openURL("https://auri-green.vercel.app/terms")
            }
          >
            <Text style={[styles.termsLink, { color: theme.text }]}>
              Terms of Service
            </Text>
          </Pressable>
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
    fontSize: 26,
    fontWeight: "700",
  },
  subtitle: {
    fontSize: 15,
  },
  form: {
    gap: spacing.xl,
  },
  footer: {
    marginTop: spacing.xxl,
  },
  termsContainer: {
    marginTop: 125,
    alignItems: "center",
  },
  termsText: {
    fontSize: 14,
    textAlign: "center",
  },
  termsLink: {
    fontWeight: "700",
  },
});
