import React, { useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  Pressable,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather, Ionicons } from "@expo/vector-icons";
import { useSelector } from "react-redux";
import { useAppTheme } from "../../theme";
import { colors, spacing, radii } from "../../theme/tokens";

export default function Details() {
  const theme = useAppTheme();
  const currentUserId = useSelector((state) => state.auth.userId);
  const currentUser = useSelector((state) =>
    currentUserId ? state.users.byId[currentUserId] : null
  );
  const posts = useSelector((state) =>
    currentUserId ? state.posts.allIds.map(id => state.posts.byId[id]).filter(post => post?.userId === currentUserId) : []
  );

  const stats = useMemo(() => ({
    posts: posts.length,
    followers: currentUser?.followers?.length || 0,
    following: currentUser?.following?.length || 0,
  }), [posts.length, currentUser?.followers, currentUser?.following]);

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={[styles.container, { backgroundColor: theme.background }]}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Profile Header */}
        <View style={styles.profileHeader}>
          <View style={styles.avatarContainer}>
            {currentUser?.avatarUri ? (
              <Image source={{ uri: currentUser.avatarUri }} style={styles.avatar} />
            ) : (
              <View style={[styles.avatarPlaceholder, { backgroundColor: theme.border }]}>
                <Feather name="user" size={40} color={theme.subText} />
              </View>
            )}
          </View>

          <Text style={[styles.displayName, { color: theme.text }]}>
            {currentUser?.name || "Auri Friend"}
          </Text>

          <Text style={[styles.username, { color: theme.subText }]}>
            @{currentUser?.name?.toLowerCase().replace(/\s+/g, '_') || "auri_friend"}
          </Text>

          {/* Stats Row */}
          <View style={styles.statsRow}>
            <StatItem count={stats.posts} label="Posts" theme={theme} />
            <StatItem count={stats.followers} label="Followers" theme={theme} />
            <StatItem count={stats.following} label="Following" theme={theme} />
          </View>
        </View>

        {/* Bio Section */}
        <View style={[styles.section, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <View style={styles.sectionHeader}>
            <Feather name="align-left" size={18} color={colors.peach} />
            <Text style={[styles.sectionTitle, { color: theme.text }]}>Bio</Text>
          </View>
          <Text style={[styles.bioText, { color: theme.subText }]}>
            {currentUser?.bio || "No bio yet. Add one in your profile settings."}
          </Text>

          {currentUser?.location && (
            <View style={styles.locationRow}>
              <Ionicons name="location-outline" size={16} color={theme.subText} />
              <Text style={[styles.locationText, { color: theme.subText }]}>
                {currentUser.location}
              </Text>
            </View>
          )}

          {currentUser?.status && (
            <View style={styles.statusRow}>
              <Text style={[styles.statusText, { color: colors.teal }]}>
                {currentUser.status}
              </Text>
            </View>
          )}
        </View>

        {/* Quick Info */}
        <View style={[styles.section, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <View style={styles.sectionHeader}>
            <Feather name="info" size={18} color={colors.peach} />
            <Text style={[styles.sectionTitle, { color: theme.text }]}>Details</Text>
          </View>

          <InfoRow label="Email" value={currentUser?.email || "Not set"} theme={theme} />
          <InfoRow label="Interests" value={currentUser?.interests?.join(", ") || "None"} theme={theme} />
        </View>

        {/* Links */}
        {(currentUser?.links?.website || currentUser?.links?.donation) && (
          <View style={[styles.section, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <View style={styles.sectionHeader}>
              <Feather name="link" size={18} color={colors.peach} />
              <Text style={[styles.sectionTitle, { color: theme.text }]}>Links</Text>
            </View>

            {currentUser?.links?.website && (
              <Pressable
                style={styles.linkRow}
                onPress={() => {/* Open website */}}
              >
                <Feather name="globe" size={16} color={colors.link} />
                <Text style={[styles.linkText, { color: colors.link }]} numberOfLines={1}>
                  Website
                </Text>
              </Pressable>
            )}

            {currentUser?.links?.donation && (
              <Pressable
                style={styles.linkRow}
                onPress={() => {/* Open donation */}}
              >
                <Feather name="heart" size={16} color={colors.peach} />
                <Text style={[styles.linkText, { color: colors.peach }]} numberOfLines={1}>
                  Support with donation
                </Text>
              </Pressable>
            )}
          </View>
        )}

        {/* Recent Activity Placeholder */}
        <View style={[styles.section, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <View style={styles.sectionHeader}>
            <Feather name="activity" size={18} color={colors.peach} />
            <Text style={[styles.sectionTitle, { color: theme.text }]}>Recent Activity</Text>
          </View>
          <Text style={[styles.emptyText, { color: theme.subText }]}>
            Your recent posts and interactions will appear here.
          </Text>
        </View>

        <View style={styles.bottomSpacer} />
      </ScrollView>
    </SafeAreaView>
  );
}

const StatItem = ({ count, label, theme }) => (
  <View style={styles.statItem}>
    <Text style={[styles.statCount, { color: theme.text }]}>{count}</Text>
    <Text style={[styles.statLabel, { color: theme.subText }]}>{label}</Text>
  </View>
);

const InfoRow = ({ label, value, theme }) => (
  <View style={styles.infoRow}>
    <Text style={[styles.infoLabel, { color: theme.subText }]}>{label}</Text>
    <Text style={[styles.infoValue, { color: theme.text }]} numberOfLines={1}>
      {value}
    </Text>
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.lg,
    gap: spacing.lg,
  },
  profileHeader: {
    alignItems: "center",
    gap: spacing.md,
  },
  avatarContainer: {
    width: 100,
    height: 100,
    position: "relative",
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
  },
  avatarPlaceholder: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignItems: "center",
    justifyContent: "center",
  },
  displayName: {
    fontSize: 24,
    fontWeight: "700",
  },
  username: {
    fontSize: 14,
    marginTop: -spacing.sm,
  },
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    width: "100%",
    marginTop: spacing.md,
  },
  statItem: {
    alignItems: "center",
    gap: spacing.xs,
  },
  statCount: {
    fontSize: 22,
    fontWeight: "700",
  },
  statLabel: {
    fontSize: 13,
  },
  section: {
    borderRadius: radii.card,
    padding: spacing.lg,
    gap: spacing.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
  },
  bioText: {
    fontSize: 14,
    lineHeight: 20,
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  locationText: {
    fontSize: 13,
  },
  statusRow: {
    marginTop: spacing.sm,
  },
  statusText: {
    fontSize: 13,
    fontWeight: "500",
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.slate700,
  },
  infoLabel: {
    fontSize: 14,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: "500",
    flex: 1,
    textAlign: "right",
    marginLeft: spacing.md,
  },
  linkRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: spacing.sm,
  },
  linkText: {
    fontSize: 14,
    fontWeight: "500",
  },
  emptyText: {
    fontSize: 14,
    textAlign: "center",
    paddingVertical: spacing.lg,
  },
  bottomSpacer: {
    height: spacing.xxl,
  },
});

