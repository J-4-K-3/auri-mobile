import { StyleSheet, Dimensions } from "react-native";
import { colors, spacing, radii } from "../theme/tokens";

const { width, height } = Dimensions.get("window");

const styles = StyleSheet.create({
  backgroundImage: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  container: {
    flex: 1,
    position: "relative",
  },
  header: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(0,0,0,0.5)",
    alignItems: "center",
    justifyContent: "center",
  },
  shareButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(0,0,0,0.5)",
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "600",
  },

  imagePreviews: {
    position: "absolute",
    right: spacing.md,
    top: "50%",
    transform: [{ translateY: -50 }],
    zIndex: 5,
    gap: spacing.sm,
  },
  imagePreview: {
    width: 50,
    height: 50,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: "transparent",
    overflow: "hidden",
  },
  selectedImagePreview: {
    borderColor: colors.peach,
  },
  previewImage: {
    width: "100%",
    height: "100%",
  },
  gradientOverlay: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: "30%",
    zIndex: 5,
    justifyContent: "flex-end",
  },
  bottomInfo: {
    padding: spacing.md,
  },
  productTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: colors.white,
    marginBottom: spacing.sm,
  },
  priceRatingRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  productPrice: {
    fontSize: 24,
    fontWeight: "700",
    color: colors.white,
  },
  ratingContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  ratingText: {
    fontSize: 14,
    color: colors.white,
    fontWeight: "500",
  },
  detailsContainer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: height * 0.25,
    zIndex: 10,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.lg,
    backgroundColor: "rgba(0,0,0,0.2)",
  },
  productInfo: {
    paddingVertical: spacing.lg,
  },
  description: {
    fontSize: 16,
    lineHeight: 24,
  },
  addToCartButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    paddingVertical: spacing.lg,
    borderRadius: radii.button,
    marginBottom: spacing.xl,
  },
  addToCartText: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.white,
  },

  // Bottom Sheet Styles
  bottomSheetOverlay: {
    flex: 1,
  },
  bottomSheetBackground: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.2)",
  },
  bottomSheet: {
    height: "80%",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: spacing.md,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    backgroundColor: "rgba(255,255,255,0.3)",
    borderRadius: 2,
    alignSelf: "center",
    marginBottom: spacing.lg,
  },
  sheetContent: {
    flex: 1,
    paddingHorizontal: spacing.md,
  },
  productHeader: {
    flexDirection: "row",
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  sheetProductImage: {
    width: 80,
    height: 80,
    borderRadius: 8,
  },
  productHeaderInfo: {
    flex: 1,
    justifyContent: "center",
  },
  brandRatingRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.xs,
  },
  brand: {
    fontSize: 14,
    fontWeight: "500",
  },
  rating: {
    fontSize: 14,
    fontWeight: "500",
  },
  sheetProductName: {
    fontSize: 18,
    fontWeight: "600",
    marginBottom: spacing.xs,
  },
  sheetProductPrice: {
    fontSize: 20,
    fontWeight: "700",
    color: colors.peach,
  },

  // Product Header Card Styles
  productHeaderCard: {
    flexDirection: "row",
    gap: spacing.md,
    marginBottom: spacing.lg,
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 12,
    padding: spacing.md,
  },
  productImageContainer: {
    position: "relative",
  },
  badgeContainer: {
    position: "absolute",
    top: -spacing.xs,
    right: -spacing.xs,
  },
  badge: {
    backgroundColor: colors.peach,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: 10,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: "600",
    color: colors.white,
  },
  brandRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.xs,
  },
  ratingBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    backgroundColor: "rgba(255,255,255,0.1)",
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: 8,
  },
  priceContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  originalPrice: {
    fontSize: 14,
    textDecorationLine: "line-through",
    opacity: 0.6,
  },

  // Description Section Styles
  descriptionSection: {
    marginBottom: spacing.lg,
  },
  descriptionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  descriptionTitle: {
    fontSize: 16,
    fontWeight: "600",
  },
  descriptionCard: {
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 12,
    padding: spacing.md,
  },
  descriptionFeatures: {
    marginTop: spacing.md,
    gap: spacing.sm,
  },
  featureItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  featureText: {
    fontSize: 14,
    fontWeight: "500",
  },

  // Size Section Styles
  sizeSection: {
    marginBottom: spacing.lg,
  },
  sizeHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  sizeTitle: {
    fontSize: 16,
    fontWeight: "600",
  },
  sizeGridContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  sizeCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    minWidth: 60,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.05)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  selectedSizeCard: {
    backgroundColor: colors.peach,
    borderColor: colors.peach,
  },
  sizeCardText: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.white,
  },
  selectedSizeCardText: {
    color: colors.white,
  },
  sizeCheckIcon: {
    position: "absolute",
    top: 4,
    right: 4,
  },

  // Color Section Styles
  colorSection: {
    marginBottom: spacing.lg,
  },
  colorHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  colorTitle: {
    fontSize: 16,
    fontWeight: "600",
  },
  colorGridContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  colorCard: {
    flexDirection: "column",
    alignItems: "center",
    gap: spacing.xs,
    padding: spacing.md,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.05)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    minWidth: 70,
  },
  selectedColorCard: {
    backgroundColor: colors.peach,
    borderColor: colors.peach,
  },
  colorSwatch: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.3)",
    backgroundColor: "#808080",
    alignItems: "center",
    justifyContent: "center",
  },
  selectedColorSwatch: {
    borderColor: colors.white,
    borderWidth: 3,
  },
  colorCardText: {
    fontSize: 12,
    fontWeight: "600",
    textAlign: "center",
    color: colors.white,
  },
  selectedColorCardText: {
    color: colors.white,
  },
  colorIndicator: {
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
  },
  colorDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.3)",
  },
  colorCheckIcon: {
    position: "absolute",
  },
  section: {
    marginBottom: spacing.lg,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: spacing.md,
  },
  sectionText: {
    fontSize: 14,
    lineHeight: 20,
  },
  sizeContainer: {
    flexDirection: "row",
    gap: spacing.sm,
    flexWrap: "wrap",
  },
  sizeCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.1)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
  },
  selectedSizeCircle: {
    backgroundColor: colors.success,
    borderColor: colors.success,
  },
  sizeText: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.white,
  },
  selectedSizeText: {
    color: colors.white,
  },
  colorContainer: {
    flexDirection: "row",
    gap: spacing.sm,
    flexWrap: "wrap",
  },
  colorOption: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.1)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
  },
  selectedColorOption: {
    backgroundColor: colors.success,
    borderColor: colors.success,
  },
  colorText: {
    fontSize: 14,
    fontWeight: "500",
    color: colors.white,
  },
  selectedColorText: {
    color: colors.white,
  },
  quantityContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  quantityButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(255,255,255,0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  quantityText: {
    fontSize: 16,
    fontWeight: "600",
    minWidth: 30,
    textAlign: "center",
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  infoText: {
    fontSize: 14,
    fontWeight: "500",
  },
  additionalInfoContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.lg,
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 12,
    padding: spacing.md,
  },
  infoCard: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: spacing.sm,
  },
  infoDivider: {
    width: 1,
    height: 40,
    backgroundColor: "rgba(255,255,255,0.1)",
    marginHorizontal: spacing.sm,
  },
  infoCardTitle: {
    fontSize: 14,
    fontWeight: "700",
    marginTop: spacing.xs,
    textAlign: "center",
  },
  infoCardSubtitle: {
    fontSize: 12,
    fontWeight: "500",
    textAlign: "center",
    marginTop: 2,
  },
  totalSection: {
    marginTop: spacing.lg,
    paddingTop: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.1)",
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.lg,
  },
  totalLabel: {
    fontSize: 18,
    fontWeight: "600",
  },
  totalPrice: {
    fontSize: 20,
    fontWeight: "600",
  },
  finalAddToCartButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    paddingVertical: spacing.lg,
    borderRadius: radii.button,
  },
  finalAddToCartText: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.white,
  },
});

export default styles;