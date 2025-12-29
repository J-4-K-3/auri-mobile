import React from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAppTheme } from "../../theme";
import { spacing, colors } from "../../theme/tokens";
import { Button } from "../../components/Button";
import { Feather } from "@expo/vector-icons";

export const TutorialScreen = ({ navigation, route }) => {
  const theme = useAppTheme();
  const isFromSettings = route?.params?.fromSettings ?? false;
  const [currentStep, setCurrentStep] = React.useState(0);

  const tutorialSteps = [
    {
      title: "Welcome to Auri!",
      description: "Connect with people who share your interests and passions. Let's explore what you can do.",
      icon: "heart",
      content: null,
    },
    {
      title: "Home Feed",
      description: "Discover posts from people you follow. Here's how to get started:",
      icon: "home",
      content: (
        <View style={styles.contentBlock}>
          <View style={styles.featureItem}>
            <View style={[styles.buttonPreview, { backgroundColor: theme.card }]}>
              <Feather name="search" size={18} color={theme.text} />
            </View>
            <Text style={[styles.featureTitle, { color: theme.text }]}>Search for Friends</Text>
            <Text style={[styles.featureDesc, { color: theme.subText }]}>
              Tap the search icon to find people. Type their name and Auri will find them for you.
            </Text>
          </View>

          <View style={styles.featureItem}>
            <View style={[styles.fabPreview, { backgroundColor: colors.peach }]}>
              <Feather name="plus" size={20} color={colors.white} />
            </View>
            <Text style={[styles.featureTitle, { color: theme.text }]}>Create a Post</Text>
            <Text style={[styles.featureDesc, { color: theme.subText }]}>
              Tap the floating button to create a post. Share photos, videos, or text with your followers.
            </Text>
          </View>
        </View>
      ),
    },
    {
      title: "Reels",
      description: "Short-form video content at your fingertips.",
      icon: "play-circle",
      content: (
        <View style={styles.contentBlock}>
          <View style={[styles.reelsPreview, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Feather name="play" size={40} color={colors.peach} />
          </View>
          <Text style={[styles.featureDesc, { color: theme.subText, marginTop: spacing.lg }]}>
            Simply scroll, watch, and relax. Tap to like, comment, or share. The rest is straightforward and self-explanatory.
          </Text>
        </View>
      ),
    },
    {
      title: "Moments",
      description: "Coming Soon",
      icon: "sun",
      content: (
        <View style={styles.contentBlock}>
          <View style={[styles.comingSoonBox, { backgroundColor: theme.card, borderColor: colors.peach }]}>
            <Feather name="lock" size={32} color={colors.peach} />
            <Text style={[styles.comingSoonText, { color: theme.text }]}>Coming Soon</Text>
          </View>
          <Text style={[styles.featureDesc, { color: theme.subText, marginTop: spacing.lg }]}>
            Moments are not yet available, but you can preview the feature. We're cooking up something special behind the scenes!
          </Text>
        </View>
      ),
    },
    {
      title: "Chat",
      description: "Direct Messaging",
      icon: "message-circle",
      content: (
        <View style={styles.contentBlock}>
          <View style={[styles.comingSoonBox, { backgroundColor: theme.card, borderColor: colors.peach }]}>
            <Feather name="lock" size={32} color={colors.peach} />
            <Text style={[styles.comingSoonText, { color: theme.text }]}>Coming Soon</Text>
          </View>
          <Text style={[styles.featureDesc, { color: theme.subText, marginTop: spacing.lg }]}>
            Just like Moments, chats are not yet ready. We're building something amazing behind the scenes for seamless communication.
          </Text>
        </View>
      ),
    },
    {
      title: "Profile",
      description: "Manage your presence on Auri.",
      icon: "user",
      content: (
        <View style={styles.contentBlock}>
          <View style={styles.featureItem}>
            <View style={[styles.buttonPreview, { backgroundColor: theme.card }]}>
              <Feather name="edit-2" size={18} color={theme.text} />
            </View>
            <Text style={[styles.featureTitle, { color: theme.text }]}>Edit Profile</Text>
            <Text style={[styles.featureDesc, { color: theme.subText }]}>
              Update your avatar, bio, interests, and location. Make your profile uniquely yours
            </Text>
          </View>

          <View style={styles.featureItem}>
            <View style={[styles.buttonPreview, { backgroundColor: theme.card }]}>
              <Feather name="settings" size={18} color={theme.text} />
            </View>
            <Text style={[styles.featureTitle, { color: theme.text }]}>Settings</Text>
            <Text style={[styles.featureDesc, { color: theme.subText }]}>
              Manage notifications, privacy, blocked accounts and explore the Wishlist Program
            </Text>
          </View>

          <View style={styles.featureItem}>
            <View style={[styles.buttonPreview, { backgroundColor: colors.peach }]}>
              <Feather name="gift" size={18} color={colors.white} />
            </View>
            <Text style={[styles.featureTitle, { color: theme.text }]}>Wishlist Program</Text>
            <Text style={[styles.featureDesc, { color: theme.subText }]}>
              Support your favorite creators by donating or buying tickets. Unlock exclusive wishlist features!
            </Text>
          </View>
        </View>
      ),
    },
    {
      title: "You're All Set!",
      description: "Ready to explore Auri?",
      icon: "check-circle",
      content: (
        <View style={styles.contentBlock}>
          <View style={[styles.successBox, { backgroundColor: colors.peach }]}>
            <Feather name="check" size={40} color={colors.white} />
          </View>
          <Text style={[styles.featureDesc, { color: theme.subText, marginTop: spacing.lg }]}>
            You now know the basics. Go out there and connect with amazing people. Have fun! 🚀
          </Text>
        </View>
      ),
    },
  ];

  const handleNext = () => {
    if (currentStep < tutorialSteps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      handleFinish();
    }
  };

  const handleFinish = () => {
    if (isFromSettings) {
      navigation.goBack();
    } else {
      navigation.getParent()?.navigate("Main");
    }
  };

  const step = tutorialSteps[currentStep];

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.iconContainer}>
          <Feather name={step.icon} size={64} color={colors.peach} />
        </View>

        <Text style={[styles.title, { color: theme.text }]}>
          {step.title}
        </Text>

        <Text style={[styles.description, { color: theme.subText }]}>
          {step.description}
        </Text>

        {step.content}

        <View style={styles.progressContainer}>
          {tutorialSteps.map((_, index) => (
            <View
              key={index}
              style={[
                styles.progressDot,
                {
                  backgroundColor:
                    index === currentStep ? colors.peach : "rgba(255,255,255,0.2)",
                },
              ]}
            />
          ))}
        </View>
      </ScrollView>

      <View style={styles.buttonContainer}>
        <Button
          title={currentStep === tutorialSteps.length - 1 ? "Get Started" : "Next"}
          onPress={handleNext}
          variant="primary"
        />
        <Button
          title={isFromSettings ? "Close" : "Skip Tutorial"}
          onPress={handleFinish}
          variant="ghost"
        />
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    justifyContent: "flex-start",
    alignItems: "center",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xl,
  },
  iconContainer: {
    marginBottom: spacing.lg,
    alignItems: "center",
  },
  title: {
    fontSize: 28,
    fontWeight: "700",
    marginBottom: spacing.md,
    textAlign: "center",
  },
  description: {
    fontSize: 16,
    lineHeight: 24,
    textAlign: "center",
    marginBottom: spacing.lg,
  },
  contentBlock: {
    width: "100%",
    marginBottom: spacing.xl,
  },
  featureItem: {
    marginBottom: spacing.lg,
    alignItems: "center",
  },
  buttonPreview: {
    width: 50,
    height: 50,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: spacing.md,
  },
  fabPreview: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: spacing.md,
  },
  featureTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: spacing.sm,
  },
  featureDesc: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
  },
  reelsPreview: {
    width: "100%",
    height: 200,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
  },
  comingSoonBox: {
    width: "100%",
    height: 150,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
  },
  comingSoonText: {
    fontSize: 18,
    fontWeight: "600",
    marginTop: spacing.md,
  },
  successBox: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: "center",
    alignItems: "center",
    alignSelf: "center",
  },
  progressContainer: {
    flexDirection: "row",
    gap: spacing.sm,
    justifyContent: "center",
    marginBottom: spacing.xl,
  },
  progressDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  buttonContainer: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
    gap: spacing.md,
  },
});

