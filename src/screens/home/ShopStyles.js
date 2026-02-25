import { StyleSheet } from 'react-native'
import { colors, spacing, radii } from "../../theme/tokens";

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
  },
  container: {
    flex: 1,
    backgroundColor: colors.slate900,
  },
  scrollContentContainer: {
    paddingBottom: spacing.xl,
    gap: spacing.xl,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.md,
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

  // Search and Filter Styles
  addressSearchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  filterButton: {
    width: 40,
    height: 45,
    borderRadius: radii.button,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  input: {
    borderWidth: 1,
    borderRadius: radii.button,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.lg,
    fontSize: 14,
  },

  // Carousel Styles
  carouselContainer: {
    marginTop: spacing.lg,
  },
  dotsContainer: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 5,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginHorizontal: 2,
  },

  // Categories Section Styles
  categoriesContainer: {
    marginTop: spacing.lg,
  },
  categoriesHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.md,
  },
  categoriesTitle: {
    fontSize: 18,
    fontWeight: "600",
  },
  seeAllText: {
    fontSize: 14,
    fontWeight: "500",
  },
  categoriesList: {
    paddingVertical: spacing.sm,
  },
  categoryPill: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: 20,
    borderWidth: 1,
    marginRight: spacing.sm,
    alignItems: "center",
    justifyContent: "center",
    minWidth: 80,
  },
  categoryPillText: {
    fontSize: 12,
    fontWeight: "600",
  },

  // Product Feed Styles
  productCard: {
    flex: 1,
    margin: 4,
    borderRadius: 8,
    overflow: "hidden",
  },
  productImageContainer: {
    position: "relative",
    borderRadius: 8,
    overflow: "hidden",
  },
  productImage: {
    width: "100%",
    height: 280,
    resizeMode: "cover",
  },
  heartIconContainer: {
    position: "absolute",
    top: 8,
    right: 10,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(0,0,0,0.5)",
    alignItems: "center",
    justifyContent: "center",
  },
  productOverlay: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    padding: spacing.md,
  },
  productDescription: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.white,
    marginBottom: spacing.xs,
  },
  productPriceRatingRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  productPrice: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.white,
  },
  ratingContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  ratingText: {
    fontSize: 12,
    color: colors.white,
    fontWeight: "500",
  },
  productFeedGrid: {
    paddingBottom: spacing.xl,
  },
  productFeedRow: {
    justifyContent: "space-between",
  },

  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.35)",
    justifyContent: "center",
    alignItems: "center",
  },
  modal: {
    width: "90%",
    maxHeight: "80%",
    borderRadius: radii.card,
    padding: spacing.lg,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.lg,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "700",
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(0,0,0,0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  modalCategoriesGrid: {
    paddingVertical: spacing.sm,
  },
  modalCategoriesRow: {
    justifyContent: "space-between",
    marginBottom: spacing.md,
  },
  categoryItem: {
    width: "48%",
    aspectRatio: 1,
    borderRadius: 12,
    borderWidth: 1,
    padding: spacing.md,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  categoryImage: {
    width: 60,
    height: 60,
    borderRadius: 8,
    marginBottom: spacing.sm,
  },
  categoryItemText: {
    fontSize: 12,
    fontWeight: "600",
    textAlign: "center",
  },
  newBadge: {
    position: "absolute",
    top: 8,
    left: 8,
    backgroundColor: colors.peach,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radii.sm,
  },
  bestsellerBadge: {
    position: "absolute",
    top: 8,
    right: 8,
    backgroundColor: colors.peach,
    padding: spacing.xs,
    borderRadius: radii.sm,
  },
  stockBadge: {
    position: "absolute",
    top: "50%",
    left: "50%",
    transform: [{ translateX: -50 }, { translateY: -50 }],
    backgroundColor: "rgba(0,0,0,0.8)",
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radii.sm,
  },
  badgeText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: "700",
  },

  // Tab Switcher Styles
  tabSwitcherContainer: {
    alignItems: "center",
  },
  tabSwitcherPill: {
    flexDirection: "row",
    borderRadius: 25,
    borderWidth: 1,
    padding: 4,
    width: "100%",
  },
  tabSwitcherTab: {
    flex: 1,
    paddingVertical: spacing.sm,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  tabSwitcherText: {
    fontSize: 14,
    fontWeight: "600",
  },

  // Digital Section Styles
  digitalContainer: {
    gap: spacing.lg,
  },
  digitalCategoriesGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.md,
    justifyContent: "space-between",
  },
  digitalCategoryCard: {
    width: "48%",
    aspectRatio: 1.2,
    borderRadius: 12,
    borderWidth: 1,
    padding: spacing.md,
    alignItems: "center",
    justifyContent: "center",
  },
  digitalCategoryIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.sm,
  },
  digitalCategoryName: {
    fontSize: 12,
    fontWeight: "600",
    textAlign: "center",
  },
  digitalSubcategoriesContainer: {
    gap: spacing.sm,
  },
  digitalSubcategoriesTitle: {
    fontSize: 16,
    fontWeight: "600",
  },
  digitalSubcategoriesRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  digitalSubcategoryChip: {
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
    borderRadius: 20,
    borderWidth: 1,
    backgroundColor: "transparent",
  },
  digitalSubcategoryText: {
    fontSize: 12,
    fontWeight: "500",
  },
  digitalItemsHeader: {
    marginTop: spacing.md,
  },
  digitalItemsTitle: {
    fontSize: 18,
    fontWeight: "600",
  },
  digitalItemsScroll: {
    paddingVertical: spacing.sm,
    gap: spacing.md,
  },
  digitalItemCard: {
    width: 140,
    padding: spacing.md,
    borderRadius: 12,
    alignItems: "center",
    marginRight: spacing.md,
  },
  digitalItemIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.sm,
  },
  digitalItemName: {
    fontSize: 13,
    fontWeight: "600",
    textAlign: "center",
    marginBottom: spacing.xs,
  },
  digitalItemPrice: {
    fontSize: 16,
    fontWeight: "700",
  },

  // Digital Product Feed Styles
  digitalProductFeedGrid: {
    paddingBottom: spacing.xl,
    paddingHorizontal: spacing.sm,
  },
  digitalProductFeedRow: {
    justifyContent: "space-between",
  },
  digitalProductCard: {
    flex: 1,
    margin: 4,
    borderRadius: 12,
    padding: spacing.md,
    alignItems: "center",
  },
  digitalProductIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.sm,
  },
  digitalProductName: {
    fontSize: 12,
    fontWeight: "600",
    textAlign: "center",
    marginBottom: spacing.xs,
  },
  digitalProductPrice: {
    fontSize: 14,
    fontWeight: "700",
  },

  // ===== CLEAN & ELEGANT DIGITAL UI STYLES =====
  
  // Hero Section
  digitalHero: {
    borderRadius: 16,
    padding: spacing.lg,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  digitalHeroContent: {
    flex: 1,
  },
  digitalHeroTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.white,
    marginBottom: spacing.xs,
  },
  digitalHeroSubtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
  },
  digitalHeroIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Main Categories
  digitalMainCategories: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  digitalMainCategoryCard: {
    width: '31%',
    borderRadius: 16,
    padding: spacing.md,
    alignItems: 'center',
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  digitalMainCategoryIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  digitalMainCategoryName: {
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 2,
  },
  digitalMainCategoryCount: {
    fontSize: 10,
    textAlign: 'center',
  },

  // Subcategories Section
  digitalSubcategoriesSection: {
    marginBottom: spacing.lg,
  },
  digitalSubcategoriesHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  digitalSubcategoriesSectionTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  digitalSubchipsScroll: {
    paddingRight: spacing.md,
  },
  digitalSubChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: 20,
    borderWidth: 1,
    marginRight: spacing.sm,
  },
  digitalSubChipText: {
    fontSize: 12,
    fontWeight: '500',
  },

  // Featured Section
  digitalFeaturedSection: {
    marginBottom: spacing.lg,
  },
  digitalFeaturedHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  digitalFeaturedTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  digitalFeaturedSeeAll: {
    fontSize: 14,
    fontWeight: '500',
  },
  digitalFeaturedScroll: {
    paddingRight: spacing.md,
  },
  digitalFeaturedCard: {
    width: 140,
    borderRadius: 16,
    padding: spacing.md,
    marginRight: spacing.md,
    alignItems: 'center',
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    position: 'relative',
  },
  digitalFeaturedTag: {
    position: 'absolute',
    top: 8,
    right: 8,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  digitalFeaturedTagText: {
    color: colors.white,
    fontSize: 10,
    fontWeight: '600',
  },
  digitalFeaturedIconWrapper: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  digitalFeaturedName: {
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 4,
  },
  digitalFeaturedPrice: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: spacing.sm,
  },
  digitalFeaturedButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 16,
  },
  digitalFeaturedButtonText: {
    fontSize: 12,
    fontWeight: '600',
  },

  // All Items Section
  digitalAllItemsSection: {
    marginBottom: spacing.md,
  },
  digitalAllItemsTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  
  // Popular Items Scroll (simple horizontal)
  digitalPopularScroll: {
    paddingRight: spacing.md,
  },
  digitalPopularCard: {
    width: 110,
    borderRadius: 16,
    padding: spacing.md,
    marginRight: spacing.md,
    alignItems: 'center',
    position: 'relative',
  },
  digitalPopularTag: {
    position: 'absolute',
    top: 8,
    right: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  digitalPopularTagText: {
    color: colors.white,
    fontSize: 9,
    fontWeight: '600',
  },
  digitalPopularIconWrapper: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  digitalPopularName: {
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 2,
  },
  digitalPopularPrice: {
    fontSize: 13,
    fontWeight: '700',
  },
  
  // Beautiful Categories Section
  digitalCategoriesSection: {
    marginBottom: spacing.lg,
  },
  digitalCategoriesSectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: spacing.md,
  },
  digitalCategoryBigCard: {
    borderRadius: 16,
    marginBottom: spacing.md,
    overflow: 'hidden',
  },
  digitalCategoryBigCardGradient: {
    padding: spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  digitalCategoryBigCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  digitalCategoryBigCardIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  digitalCategoryBigCardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.white,
    marginBottom: 2,
  },
  digitalCategoryBigCardSubtitle: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.8)',
  },
  
  // Quick Access Grid
  digitalQuickAccessSection: {
    marginBottom: spacing.xl,
  },
  digitalQuickAccessTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: spacing.md,
  },
  digitalQuickAccessGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  digitalQuickAccessItem: {
    width: '31%',
    borderRadius: 12,
    padding: spacing.sm,
    alignItems: 'center',
  },
  digitalQuickAccessIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  digitalQuickAccessText: {
    fontSize: 10,
    fontWeight: '500',
    textAlign: 'center',
  },
  digitalQuickAccessLoadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: 150,
    width: '100%',
  },
  digitalQuickAccessLoadingText: {
    marginTop: spacing.md,
    fontSize: 13,
    fontWeight: '500',
  },
  
  // FlatList horizontal scroll
  digitalFeaturedFlatList: {
    paddingRight: spacing.md,
  },

  // Shuffle Loader Styles - positioned over product feed
  shuffleLoaderOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1000,
  },
  shuffleLoaderContainer: {
    padding: spacing.xl,
    borderRadius: radii.card,
    alignItems: "center",
    gap: spacing.md,
  },
  shuffleLoaderText: {
    fontSize: 14,
    fontWeight: "600",
  },

  // ===== AURI MINI STYLES =====

  // Auro Giveaway Section
  auroGiveawaySection: {
    borderRadius: 16,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  auroGiveawayHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  auroGiveawayTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  auroGiveawayIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  auroGiveawayTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  auroGiveawaySubtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  auroGiveawayToggle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  auroGiveawayBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.md,
    padding: spacing.sm,
    borderRadius: 8,
  },
  auroGiveawayBadgeText: {
    fontSize: 12,
    fontWeight: '500',
  },

  // Quick Actions Row
  quickActionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
    gap: spacing.sm,
  },
  quickActionButton: {
    flex: 1,
    borderRadius: 16,
    padding: spacing.md,
    alignItems: 'center',
  },
  quickActionIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  quickActionText: {
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'center',
  },
})

export default styles
