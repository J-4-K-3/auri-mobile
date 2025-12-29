import React, { useMemo } from "react";
import { View, Text, StyleSheet, ScrollView, Image } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { BlurView } from "expo-blur";
import { Feather } from "@expo/vector-icons";
import { useSelector } from "react-redux";
import { useAppTheme } from "../../theme";
import { colors, spacing, radii } from "../../theme/tokens";

const messages = [
  "You'll have your moment soon - the universe is almost ready.",
  "We're still teaching this feature how to be iconic.",
  "Even stars wait before they shine.",
  "Hang tight - your vibe deserves the perfect timing.",
];

const moods = [
  {
    id: "calm",
    label: "Calm",
    tint: "rgba(57,182,179,0.18)",
    icon: require("../../../assets/emojis/calm.png"),
  },
  {
    id: "excited",
    label: "Excited",
    tint: "rgba(255,138,101,0.18)",
    icon: require("../../../assets/emojis/laughing.png"),
  },
  {
    id: "angry",
    label: "Angry",
    tint: "rgba(255,91,91,0.18)",
    icon: require("../../../assets/emojis/angry.png"),
  },
  {
    id: "Thinking",
    label: "Reflective",
    tint: "rgba(247,110,142,0.18)",
    icon: require("../../../assets/emojis/reflective.png"),
  },
  {
    id: "grateful",
    label: "Grateful",
    tint: "rgba(255,193,77,0.2)",
    icon: require("../../../assets/emojis/grateful.png"),
  },
  {
    id: "focused",
    label: "Focused",
    tint: "rgba(77,156,255,0.18)",
    icon: require("../../../assets/emojis/focused.png"),
  },
];

const composerActions = [
  { id: "image", icon: "image", label: "Image" },
  { id: "voice", icon: "mic", label: "Voice" },
  { id: "poll", icon: "bar-chart-2", label: "Poll" },
];

const interestGroups = [
  { id: "golden-hour", label: "Golden Hour", colors: ["#FFC14D", "#FF8A65"] },
  { id: "quiet-wins", label: "Quiet Wins", colors: ["#39B6B3", "#4D9CFF"] },
  { id: "night-owls", label: "Night Owls", colors: ["#F76E8E", "#0F1220"] },
];

const utilityGroups = [
  { id: "explore", label: "Explore More", variant: "gradient", colors: ["#39B6B3", "#FF8A65"] },
  { id: "search", label: "Search Groups", variant: "surface" },
  { id: "create", label: "Create Group", variant: "surfaceAccent" },
];

export const MomentsScreen = () => {
  const theme = useAppTheme();
  const themeMode = useSelector((state) => state.ui.theme);
  const blurIntensity = useMemo(
    () => (themeMode === "light" ? 40 : 80),
    [themeMode]
  );
  const overlayTint =
    themeMode === "light" ? "rgba(15, 18, 32, 0.22)" : "rgba(4, 6, 12, 0.45)";

  const LockedOverlay = ({ intensity }) => (
    <BlurView
      intensity={intensity}
      tint={themeMode === "light" ? "light" : "dark"}
      pointerEvents="auto"
      style={[styles.lockedOverlay, { backgroundColor: overlayTint }]}
    >
      <View style={styles.lockedOverlayContent}>
        <Feather name="lock" size={48} color={colors.white} />
      </View>
    </BlurView>
  );

  const message = useMemo(() => {
    const index = Math.floor(Math.random() * messages.length);
    return messages[index];
  }, []);

  const moodRows = useMemo(() => {
    const rows = [];
    for (let i = 0; i < moods.length; i += 2) {
      rows.push(moods.slice(i, i + 2));
    }
    return rows;
  }, []);

  return (
    <View style={[styles.root, { backgroundColor: theme.background }]}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[styles.container, { backgroundColor: theme.background }]}
        showsVerticalScrollIndicator={false}
        scrollEnabled={false}
      >
        <View style={[styles.composerCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <View style={[styles.textArea, { backgroundColor: theme.background, borderColor: theme.border }]}>
            <Text style={[styles.textPlaceholder, { color: theme.subText }]}>Share a moment...</Text>
          </View>

        <View>
          {moodRows.map((row, rowIndex) => (
            <View key={`mood-row-${rowIndex}`} style={styles.moodRow}>
              {row.map((mood, index) => (
                <View
                  key={mood.id}
                  style={[
                    styles.moodChip,
                    {
                      backgroundColor: mood.tint,
                      borderColor: theme.border,
                      marginRight: index < row.length - 1 ? spacing.sm : 0,
                    },
                  ]}
                >
                  <Image source={mood.icon} style={styles.moodIcon} />
                  <Text style={[styles.moodLabel, { color: theme.text }]}>{mood.label}</Text>
                </View>
              ))}
              {row.length < 2
                ? Array.from({ length: 2 - row.length }).map((_, fillerIndex) => (
                    <View
                      key={`mood-filler-${rowIndex}-${fillerIndex}`}
                      style={[
                        styles.moodChip,
                        styles.moodChipPlaceholder,
                        {
                          marginRight:
                            fillerIndex < 2 - row.length - 1 ? spacing.sm : 0,
                        },
                      ]}
                    />
                  ))
                : null}
            </View>
          ))}
        </View>

        <View style={styles.actionRow}>
          {composerActions.map((action) => (
            <View key={action.id} style={[styles.actionPill, { borderColor: theme.border }]}>
              <Feather name={action.icon} size={16} color={theme.text} />
              <Text style={[styles.actionLabel, { color: theme.text }]}>{action.label}</Text>
            </View>
          ))}
        </View>

        <View style={styles.footerRow}>
          <View style={[styles.groupIndicator, { backgroundColor: theme.background, borderColor: theme.border }]}>
            <Feather name="users" size={16} color={theme.subText} />
            <Text style={[styles.groupIndicatorText, { color: theme.subText }]}>Choose space</Text>
          </View>
          <View style={styles.sendButton}>
            <Text style={styles.sendLabel}>Send</Text>
            <Feather name="arrow-up-right" size={16} color={colors.white} />
          </View>
        </View>
      </View>

      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Suggested spaces</Text>
        <Text style={[styles.sectionSubtitle, { color: theme.subText }]}>Picked from your interests</Text>
      </View>

      <View style={styles.groupRow}>
        {interestGroups.map((group) => (
          <LinearGradient key={group.id} colors={group.colors} style={styles.groupCard}>
            <Text style={styles.groupTitle}>{group.label}</Text>
            <Text style={styles.groupSubtitle}>Launching soon</Text>
          </LinearGradient>
        ))}
      </View>

      <View style={styles.groupRow}>
        {utilityGroups.map((group) => {
          if (group.variant === "gradient") {
            return (
              <LinearGradient key={group.id} colors={group.colors} style={styles.utilityCardGradient}>
                <Text style={styles.utilityTitle}>{group.label}</Text>
              </LinearGradient>
            );
          }
          return (
            <View
              key={group.id}
              style={[
                styles.utilityCard,
                {
                  backgroundColor: group.variant === "surfaceAccent" ? theme.background : theme.card,
                  borderColor: theme.border,
                },
              ]}
            >
              <Text style={[styles.utilityTitleSurface, { color: theme.text }]}>{group.label}</Text>
            </View>
          );
        })}
      </View>

      <Text style={[styles.footerHint, { color: theme.subText }]}>
        Moments are disabled at the "moment". Soon you'll post with moods, voices and polls
      </Text>
      </ScrollView>
      <LockedOverlay intensity={blurIntensity} />
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  container: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xxl,
    paddingBottom: spacing.xl,
    gap: spacing.xxl,
  },
  composerCard: {
    borderRadius: radii.card,
    padding: spacing.lg,
    borderWidth: StyleSheet.hairlineWidth,
    gap: spacing.xl,
  },
  textArea: {
    minHeight: 120,
    borderRadius: radii.card,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.lg,
    justifyContent: "space-between",
  },
  textPlaceholder: {
    fontSize: 16,
  },
  moodRow: {
    flexDirection: "row",
    marginBottom: spacing.sm,
  },
  moodChip: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
    borderWidth: StyleSheet.hairlineWidth,
    gap: spacing.xs,
    flex: 1,
  },
  moodIcon: {
    width: 24,
    height: 24,
    resizeMode: "contain",
  },
  moodChipPlaceholder: {
    flex: 1,
    opacity: 0,
    borderWidth: 0,
    backgroundColor: "transparent",
  },
  moodLabel: {
    fontSize: 13,
    fontWeight: "600",
  },
  actionRow: {
    flexDirection: "row",
    gap: spacing.md,
  },
  actionPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  actionLabel: {
    fontSize: 13,
    fontWeight: "600",
  },
  footerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
  },
  groupIndicator: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  groupIndicatorText: {
    fontSize: 13,
    fontWeight: "600",
  },
  sendButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    backgroundColor: colors.peach,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
  },
  sendLabel: {
    color: colors.white,
    fontSize: 14,
    fontWeight: "700",
    letterSpacing: 0.3,
  },
  sectionHeader: {
    gap: spacing.xs,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
  },
  sectionSubtitle: {
    fontSize: 14,
  },
  groupRow: {
    flexDirection: "row",
    gap: spacing.md,
  },
  groupCard: {
    flex: 1,
    borderRadius: radii.card,
    padding: spacing.lg,
    justifyContent: "space-between",
    minHeight: 120,
  },
  groupTitle: {
    color: colors.white,
    fontSize: 16,
    fontWeight: "700",
  },
  groupSubtitle: {
    color: colors.white,
    opacity: 0.8,
    fontSize: 12,
  },
  utilityCardGradient: {
    flex: 1,
    borderRadius: radii.card,
    padding: spacing.lg,
    justifyContent: "center",
    alignItems: "flex-start",
  },
  utilityCard: {
    flex: 1,
    borderRadius: radii.card,
    padding: spacing.lg,
    borderWidth: StyleSheet.hairlineWidth,
    justifyContent: "center",
  },
  utilityTitle: {
    color: colors.white,
    fontSize: 14,
    fontWeight: "700",
  },
  utilityTitleSurface: {
    fontSize: 14,
    fontWeight: "700",
  },
  footerHint: {
    fontSize: 13,
    lineHeight: 20,
    textAlign: "center",
  },
  lockedOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: "center",
    alignItems: "center",
  },
  lockedOverlayContent: {
    alignItems: "center",
    justifyContent: "center",
  },
});

export default MomentsScreen;
