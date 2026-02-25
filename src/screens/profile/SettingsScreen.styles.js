import { StyleSheet } from "react-native";
import { spacing, radii, colors } from "../../theme/tokens";

export const styles = StyleSheet.create({
  container: {
    padding: spacing.xl,
    gap: spacing.xl,
    paddingBottom: spacing.xxl * 2,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  title: {
    fontSize: 24,
    fontWeight: "700",
  },
  section: {
    gap: spacing.md,
    borderRadius: radii.card,
    padding: spacing.xl,
    backgroundColor: "rgba(255,255,255,0.04)",
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    marginBottom: spacing.sm,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: spacing.xs,
  },
  rowLabel: {
    fontSize: 15,
    fontWeight: "500",
  },
  rowSubtext: {
    fontSize: 12,
  },
  subSectionContent: {
    gap: spacing.lg,
  },
  subTextLarge: {
    fontSize: 14,
    lineHeight: 20,
  },
  subText: {
    fontSize: 13,
    lineHeight: 18,
  },
  actionButton: {
    borderRadius: radii.chip,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    alignItems: "center",
  },
  actionButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#1b1b1b",
  },
  secondaryButton: {
    borderWidth: 1,
    borderRadius: radii.card,
    paddingVertical: spacing.md,
    alignItems: "center",
  },
  secondaryButtonText: {
    fontSize: 14,
    fontWeight: "600",
  },
  inlineBackButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    alignSelf: "flex-start",
  },
  inlineBackText: {
    fontSize: 14,
    fontWeight: "500",
  },
  subBlock: {
    gap: spacing.sm,
  },
  qrPlaceholder: {
    borderWidth: 1,
    borderRadius: radii.card,
    height: 180,
    width: 180,
    alignSelf: "center",
    justifyContent: "center",
  },
  qrPlaceholderText: {
    fontSize: 12,
    letterSpacing: 2,
  },
  footerText: {
    fontSize: 12,
    lineHeight: 18,
  },
  textInput: {
    borderRadius: radii.card,
    padding: spacing.md,
    backgroundColor: "rgba(255,255,255,0.08)",
  },
  textInputDisabled: {
    opacity: 0.5,
  },
  inlineActions: {
    flexDirection: "row",
    gap: spacing.md,
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  divider: {
    height: 1,
    backgroundColor: "rgba(255,255,255,0.08)",
  },
  toggleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
  },
  placeholderCard: {
    borderWidth: 1,
    borderRadius: radii.card,
    padding: spacing.md,
  },
  pillGroup: {
    flexDirection: "column",
    gap: spacing.lg,
  },
  optionPill: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.16)",
  },
  optionPillSelected: {
    backgroundColor: "rgba(255,255,255,0.12)",
    borderColor: colors.peach,
  },
  optionPillText: {
    fontSize: 13,
    fontWeight: "500",
  },
  optionPillTextSelected: {
    color: colors.peach,
  },
  disabledBanner: {
    borderWidth: 1,
    borderRadius: radii.card,
    padding: spacing.md,
  },
  disabledActionButton: {
    opacity: 0.4,
  },
  processingOverlay: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: spacing.md,
  },
  paymentRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: spacing.sm,
  },
  paymentIcon: {
    width: 40,
    height: 40,
    resizeMode: 'contain',
    marginRight: spacing.md,
  },

  // NEW: Stunning Shopping Preferences Styles
  shoppingCard: {
    marginBottom: spacing.lg,
  },
  shoppingCardTitle: {
    fontSize: 20,
    fontWeight: "700",
    marginBottom: spacing.xs,
  },
  shoppingCardSubtitle: {
    fontSize: 13,
    opacity: 0.8,
    marginBottom: spacing.sm,
  },
  shoppingCardContent: {
    gap: spacing.lg,
  },
  shoppingSectionDivider: {
    height: 1,
    backgroundColor: "rgba(255,255,255,0.06)",
    marginVertical: spacing.lg,
  },
  shoppingPreferenceGroup: {
    gap: spacing.md,
  },
  shoppingPreferenceHeader: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: spacing.sm,
  },
  shoppingPremiumPill: {
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    borderRadius: radii.sm,
    backgroundColor: "rgba(255,215,0,0.15)",
    borderWidth: 1,
    borderColor: "rgba(255,215,0,0.3)",
    marginLeft: spacing.sm,
  },
  shoppingPremiumPillText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#FFD700",
  },
  shoppingInfoBadge: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radii.md,
    backgroundColor: "rgba(74,144,226,0.1)",
    borderWidth: 1,
    borderColor: "rgba(74,144,226,0.3)",
    marginTop: spacing.md,
  },
  shoppingInfoBadgeText: {
    fontSize: 12,
    textAlign: "center",
    lineHeight: 16,
  },
  shoppingToggleContainer: {
    backgroundColor: "rgba(255,255,255,0.02)",
    borderRadius: radii.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.05)",
  },
  shoppingSmartPillGroup: {
    flexDirection: "row",
    gap: spacing.sm,
    flexWrap: "wrap",
  },
  shoppingSmartOptionPill: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.lg,
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.1)",
    backgroundColor: "rgba(255,255,255,0.02)",
    flex: 1,
    minWidth: "45%",
    alignItems: "center",
  },
  shoppingSmartOptionPillSelected: {
    borderColor: colors.peach,
    backgroundColor: "rgba(255,182,193,0.15)",
    shadowColor: colors.peach,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  shoppingSmartOptionPillText: {
    fontSize: 14,
    fontWeight: "600",
    textAlign: "center",
  },
  shoppingSmartOptionPillTextSelected: {
    color: colors.peach,
  },
  shoppingGradientHeader: {
    background: 'linear-gradient(135deg, rgba(255,182,193,0.1) 0%, rgba(135,206,235,0.1) 100%)',
    padding: spacing.lg,
    borderRadius: radii.lg,
    marginBottom: spacing.lg,
  },
  shoppingHeroTitle: {
    fontSize: 24,
    fontWeight: "800",
    textAlign: "center",
    marginBottom: spacing.sm,
  },
  shoppingHeroSubtitle: {
    fontSize: 14,
    textAlign: "center",
    opacity: 0.8,
    lineHeight: 20,
  },
  shoppingStatsRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginTop: spacing.lg,
    paddingTop: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.1)",
  },
  shoppingStatItem: {
    alignItems: "center",
  },
  shoppingStatNumber: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.peach,
  },
  shoppingStatLabel: {
    fontSize: 11,
    opacity: 0.7,
    marginTop: spacing.xs,
  },
  shoppingPreviewCard: {
    backgroundColor: "rgba(0,0,0,0.2)",
    borderRadius: radii.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  shoppingPreviewTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: spacing.md,
    textAlign: "center",
  },
  shoppingPreviewContent: {
    gap: spacing.sm,
  },
  shoppingPreviewRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  shoppingPreviewLabel: {
    fontSize: 13,
    opacity: 0.8,
  },
  shoppingPreviewValue: {
    fontSize: 13,
    fontWeight: "500",
    color: colors.peach,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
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

  // Auri Premium Styles
  premiumCard: {
    borderWidth: 1,
    borderRadius: radii.card,
    padding: spacing.lg,
    alignItems: 'center',
  },
  premiumIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  premiumTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  premiumDescription: {
    fontSize: 13,
    textAlign: 'center',
    marginBottom: spacing.lg,
    lineHeight: 18,
  },
  premiumFeatures: {
    gap: spacing.sm,
    width: '100%',
    marginBottom: spacing.lg,
  },
  premiumFeature: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  premiumFeatureText: {
    fontSize: 13,
    flex: 1,
  },
  getPremiumButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.card,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
    gap: spacing.sm,
  },
  getPremiumButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
  premiumNote: {
    fontSize: 11,
    textAlign: 'center',
    marginTop: spacing.md,
    lineHeight: 16,
  },
});

