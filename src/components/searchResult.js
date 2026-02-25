import { useState, useEffect, useCallback, useMemo } from "react";
import {
  View,
  Text,
  Pressable,
  TextInput,
  FlatList,
  Image,
  ActivityIndicator,
  StyleSheet,
  Dimensions,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useSelector } from "react-redux";
import { useAppTheme } from "../theme";
import { colors, spacing, radii } from "../theme/tokens";
import { fetchProducts, fetchDigitalProducts } from "../lib/productsApi";
import { fetchFakeStoreItems } from "../screens/api/fakestore";
import { FiltersPopup } from "../popup/ShopPopups";
import { BlurView } from "expo-blur";
import React from "react";

const { width } = Dimensions.get("window");

// Product Card Component
const ProductCard = React.memo(({ product, navigation, currencySymbol = "$" }) => {
  const originalPrice = product?.price || 0;
  const discountPercent = product?.discount_percent || 0;
  const discountedPrice = originalPrice * (1 - discountPercent / 100);

  return (
    <Pressable
      style={styles.productCard}
      onPress={() =>
        navigation.navigate("ShopIntroStack", {
          screen: product.type === 'mini' ? "DigitalView" : "ProductView",
          params: { product },
        })
        /*
        navigation.navigate("ShopIntroStack", {
          screen: "ProductView",
          params: { product },
        })
        */
      }
    >
      {/* Product Image Container */}
      <View style={styles.productImageContainer}>
        <Image
          source={{ uri: product.images?.[0] }}
          style={styles.productImage}
        />
        {/* Bottom Overlay */}
        <BlurView intensity={50} tint="dark" style={styles.productOverlay}>
          <Text style={styles.productDescription} numberOfLines={2}>
            {product.description?.split(" ").slice(0, 10).join(" ") +
              (product.description?.split(" ").length > 10 ? "..." : "")}
          </Text>
          <View style={styles.productPriceRatingRow}>
            <Text style={styles.productPrice}>
              {currencySymbol}
              {discountedPrice.toFixed(2)}
            </Text>
            <View style={styles.ratingContainer}>
              <Feather name="star" size={14} color={colors.peach} />
              <Text style={styles.ratingText}>{product.rating || 0}</Text>
            </View>
          </View>
        </BlurView>
      </View>
    </Pressable>
  );
});

// Loading Component with Feather Icon
const LoadingFooter = ({ hasMoreItems }) => (
  <View style={styles.loadingContainer}>
    {hasMoreItems ? (
      <>
        <Feather name="loader" size={24} color={colors.peach} />
        <Text style={styles.loadingText}>Loading more items...</Text>
      </>
    ) : (
      <Text style={[styles.loadingText, { opacity: 0.6 }]}>No more items to load</Text>
    )}
  </View>
);

// Empty State Component
const EmptyState = ({ searchQuery, theme }) => (
  <View style={styles.emptyContainer}>
    <Feather name="search" size={48} color={colors.peach} />
    <Text style={[styles.emptyTitle]}>No results found</Text>
    <Text style={styles.emptySubtitle}>
      We couldn't find any items matching "{searchQuery}"
    </Text>
    <Text style={styles.emptyTip}>Try searching for something else</Text>
  </View>
);

export const SearchResultScreen = () => {
  const theme = useAppTheme();
  const navigation = useNavigation();
  const route = useRoute();
  const auth = useSelector((state) => state.auth);

  // Get initial search query from route params
  const initialQuery = route.params?.searchQuery || "";

  // State management
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const [showFilters, setShowFilters] = useState(false);
  const [displayLimit, setDisplayLimit] = useState(20); // Items per page
  const [hasMoreItems, setHasMoreItems] = useState(true);

  // Filter states
  const [sortBy, setSortBy] = useState("Relevance");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [freeShipping, setFreeShipping] = useState(false);
  const [inStock, setInStock] = useState(false);
  const [onSale, setOnSale] = useState(false);
  const [minRating, setMinRating] = useState(0);
  const [discountOnly, setDiscountOnly] = useState(false);

  // User currency state
  const [userCurrency, setUserCurrency] = useState("$");

  // Delivery address state
  const [deliveryAddress, setDeliveryAddress] = useState("");

  // Store all filtered products (not paginated)
  const [allFilteredProducts, setAllFilteredProducts] = useState([]);

  // Apply filters to products list
  const applyFiltersToList = useCallback((productsList) => {
    let filtered = [...productsList];

    // Sort by
    switch (sortBy) {
      case "Price: Low to High":
        filtered.sort((a, b) => a.price - b.price);
        break;
      case "Price: High to Low":
        filtered.sort((a, b) => b.price - a.price);
        break;
      case "Newest":
        filtered.sort((a, b) => (b.created_at || "").localeCompare(a.created_at || ""));
        break;
      default:
        // Relevance - keep original order
        break;
    }

    // Price range
    if (minPrice) {
      filtered = filtered.filter((p) => p.price >= parseFloat(minPrice));
    }
    if (maxPrice) {
      filtered = filtered.filter((p) => p.price <= parseFloat(maxPrice));
    }

    // Free shipping
    if (freeShipping) {
      filtered = filtered.filter((p) => p.free_shipping);
    }

    // In stock
    if (inStock) {
      filtered = filtered.filter((p) => p.in_stock !== false);
    }

    // On sale
    if (onSale) {
      filtered = filtered.filter((p) => p.discount_percent > 0);
    }

    // Discount only
    if (discountOnly) {
      filtered = filtered.filter((p) => p.discount_percent > 0);
    }

    // Min rating
    if (minRating >= 4) {
      filtered = filtered.filter((p) => (p.rating || 0) >= 4);
    }

    return filtered;
  }, [sortBy, minPrice, maxPrice, freeShipping, inStock, onSale, minRating, discountOnly]);

  // Get paginated products
  const paginatedProducts = useMemo(() => {
    return allFilteredProducts.slice(0, displayLimit);
  }, [allFilteredProducts, displayLimit]);

  // Fetch products based on search query
  const fetchSearchResults = useCallback(async () => {
    if (!searchQuery.trim()) {
      setProducts([]);
      setAllFilteredProducts([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      setDisplayLimit(20); // Reset pagination
      setHasMoreItems(true);

      // Fetch only digital products
      const digitalProducts = await fetchDigitalProducts({ limit: 100 });
      
      /*
      // Fetch from Appwrite
      const appwriteProducts = await fetchProducts();

      // Fetch from FakeStore API
      const fakeStoreProducts = await fetchFakeStoreItems(searchQuery, 50);
      */

      // Combine and filter by search query
      const query = searchQuery.toLowerCase();

      const filteredResults = digitalProducts.filter(
        (product) =>
          product.name?.toLowerCase().includes(query) ||
          product.description?.toLowerCase().includes(query) ||
          product.brand?.toLowerCase().includes(query) ||
          product.tags?.some((tag) => tag.toLowerCase().includes(query)) ||
          product.category?.toLowerCase().includes(query)
      );

      /*
      const filteredAppwrite = appwriteProducts.filter(
        (product) =>
          product.name?.toLowerCase().includes(query) ||
          product.description?.toLowerCase().includes(query) ||
          product.brand?.toLowerCase().includes(query) ||
          product.tags?.some((tag) => tag.toLowerCase().includes(query)) ||
          product.category?.toLowerCase().includes(query)
      );

      const filteredFakeStore = fakeStoreProducts.filter(
        (product) =>
          product.name?.toLowerCase().includes(query) ||
          product.description?.toLowerCase().includes(query) ||
          product.category?.toLowerCase().includes(query)
      );

      // Combine results
      const combined = [...filteredAppwrite, ...filteredFakeStore];

      // Apply filters
      const filteredResults = applyFiltersToList(combined);
      */

      setAllFilteredProducts(filteredResults);
      setProducts(filteredResults.slice(0, 20));

      // Check if there are more items to load
      setHasMoreItems(filteredResults.length > 20);
    } catch (err) {
      console.error("Error fetching search results:", err);
      setError("Failed to load search results");
    } finally {
      setLoading(false);
    }
  }, [searchQuery, applyFiltersToList]);

  // Re-fetch when filters change
  useEffect(() => {
    if (!loading && products.length > 0) {
      const filteredResults = applyFiltersToList(allFilteredProducts);
      setAllFilteredProducts(filteredResults);
      setProducts(filteredResults.slice(0, displayLimit));
      setHasMoreItems(filteredResults.length > displayLimit);
    }
  }, [sortBy, minPrice, maxPrice, freeShipping, inStock, onSale, minRating, discountOnly, applyFiltersToList]);

  // Initial fetch
  useEffect(() => {
    fetchSearchResults();
  }, [fetchSearchResults]);

  // Handle back press
  const handleBackPress = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    }
  }, [navigation]);

  // Handle search submit
  const handleSearchSubmit = useCallback(() => {
    if (searchQuery.trim()) {
      fetchSearchResults();
    }
  }, [searchQuery, fetchSearchResults]);

  // Handle load more (infinite scroll)
  const handleLoadMore = useCallback(async () => {
    if (loadingMore || loading || !hasMoreItems) return;

    try {
      setLoadingMore(true);

      // Simulate loading more data with a small delay
      await new Promise((resolve) => setTimeout(resolve, 500));

      // Calculate new display limit
      const newLimit = displayLimit + 20;
      const newProducts = allFilteredProducts.slice(0, newLimit);

      setProducts(newProducts);
      setDisplayLimit(newLimit);

      // Check if we've loaded all products
      if (newLimit >= allFilteredProducts.length) {
        setHasMoreItems(false);
      }
    } catch (err) {
      console.error("Error loading more:", err);
    } finally {
      setLoadingMore(false);
    }
  }, [loadingMore, loading, hasMoreItems, displayLimit, allFilteredProducts]);

  // Render product item
  const renderProductItem = useCallback(
    ({ item }) => (
      <ProductCard product={item} navigation={navigation} currencySymbol={userCurrency} />
    ),
    [navigation, userCurrency]
  );

  // Key extractor
  const keyExtractor = useCallback((item) => item.id?.toString() || Math.random().toString(), []);

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.background }]}
      edges={["top"]}
    >
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        {/* Header - Same as ShopScreen */}
        <View style={styles.headerRow}>
          <Pressable
            onPress={handleBackPress}
            hitSlop={8}
            style={[styles.backButton, { borderColor: theme.border, backgroundColor: theme.card }]}
          >
            <Feather name="arrow-left" size={18} color={theme.text} />
          </Pressable>

          <View style={styles.searchInputContainer}>
            <TextInput
              style={[styles.searchInput, { color: theme.text, borderColor: theme.border }]}
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search for items..."
              placeholderTextColor={theme.subText}
              returnKeyType="search"
              onSubmitEditing={handleSearchSubmit}
            />
          </View>

          <Pressable
            onPress={() => setShowFilters(true)}
            hitSlop={8}
            style={[styles.filterButton, { borderColor: theme.border, backgroundColor: theme.card }]}
          >
            <Feather name="sliders" size={18} color={theme.text} />
          </Pressable>
        </View>

        {/* User Address */}
        <View style={styles.addressRow}>
          <Feather name="map-pin" size={16} color={colors.peach} />
          <Text style={[styles.addressText, { color: theme.text }]}>
            {deliveryAddress || "Select delivery address"}
          </Text>
          <Feather name="chevron-down" size={16} color={theme.subText} />
        </View>

        {/* Results Count */}
        <View style={styles.resultsRow}>
          <Text style={[styles.resultsText, { color: theme.text }]}>
            {allFilteredProducts.length} results for "{searchQuery}"
          </Text>
        </View>

        {/* Products List */}
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.peach} />
            <Text style={[styles.loadingText, { color: theme.text }]}>Searching...</Text>
          </View>
        ) : error ? (
          <View style={styles.errorContainer}>
            <Feather name="alert-circle" size={48} color={colors.peach} />
            <Text style={[styles.errorText, { color: theme.text }]}>{error}</Text>
            <Pressable
              style={[styles.retryButton, { backgroundColor: colors.peach }]}
              onPress={fetchSearchResults}
            >
              <Text style={styles.retryButtonText}>Retry</Text>
            </Pressable>
          </View>
        ) : (
          <FlatList
            data={paginatedProducts}
            renderItem={renderProductItem}
            keyExtractor={keyExtractor}
            numColumns={2}
            contentContainerStyle={styles.productFeedGrid}
            columnWrapperStyle={styles.productFeedRow}
            showsVerticalScrollIndicator={false}
            onEndReached={handleLoadMore}
            onEndReachedThreshold={0.5}
            ListFooterComponent={() => (
              <LoadingFooter hasMoreItems={hasMoreItems && paginatedProducts.length > 0} />
            )}
            ListEmptyComponent={<EmptyState searchQuery={searchQuery} />}
          />
        )}
      </View>

      {/* Filters Popup */}
      <FiltersPopup
        showFilters={showFilters}
        setShowFilters={setShowFilters}
        sortBy={sortBy}
        setSortBy={setSortBy}
        minPrice={minPrice}
        setMinPrice={setMinPrice}
        maxPrice={maxPrice}
        setMaxPrice={setMaxPrice}
        freeShipping={freeShipping}
        setFreeShipping={setFreeShipping}
        inStock={inStock}
        setInStock={setInStock}
        onSale={onSale}
        setOnSale={setOnSale}
        minRating={minRating}
        setMinRating={setMinRating}
        discountOnly={discountOnly}
        setDiscountOnly={setDiscountOnly}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    gap: spacing.sm,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  searchInputContainer: {
    flex: 1,
  },
  searchInput: {
    borderWidth: 1,
    borderRadius: radii.button,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: 14,
    height: 44,
  },
  filterButton: {
    width: 40,
    height: 40,
    borderRadius: radii.button,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  addressRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: spacing.xs,
    marginTop: 15,
    marginBottom: 15
  },
  addressText: {
    fontSize: 14,
    flex: 1,
  },
  resultsRow: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
  },
  resultsText: {
    fontSize: 12,
  },
  productFeedGrid: {
    paddingBottom: spacing.xl,
  },
  productFeedRow: {
    justifyContent: "space-between",
    paddingHorizontal: spacing.sm,
  },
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
    height: 200,
    resizeMode: "cover",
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
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: spacing.xl,
  },
  loadingText: {
    marginTop: spacing.sm,
    fontSize: 14,
  },
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: spacing.xl,
  },
  errorText: {
    marginTop: spacing.md,
    fontSize: 16,
    textAlign: "center",
  },
  retryButton: {
    marginTop: spacing.lg,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.button,
  },
  retryButtonText: {
    color: colors.white,
    fontWeight: "600",
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: spacing.xxl,
  },
  emptyTitle: {
    marginTop: spacing.lg,
    fontSize: 18,
    fontWeight: "600",
  },
  emptySubtitle: {
    marginTop: spacing.sm,
    fontSize: 14,
    textAlign: "center",
  },
  emptyTip: {
    marginTop: spacing.xs,
    fontSize: 12,
    opacity: 0.7,
  },
});

export default SearchResultScreen;

