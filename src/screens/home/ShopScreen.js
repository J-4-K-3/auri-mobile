import { useMemo, useCallback, useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  Pressable,
  TextInput,
  ScrollView,
  ActivityIndicator,
  Image,
  Dimensions,
  Modal,
  FlatList,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { BlurView } from "expo-blur";
import { useNavigation } from "@react-navigation/native";
import { SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Location from "expo-location";
import { useSelector } from "react-redux";
import { useAppTheme } from "../../theme";
import { colors, spacing, radii } from "../../theme/tokens";
import { fetchUserById } from "../../lib/usersApi";
import { PreferencesPopup, FiltersPopup } from "../../popup/ShopPopups";
import dayjs from "dayjs";
import products from "../../shop/fake/data";
import React from "react";
import styles from "./ShopStyles";

const ProductCard = React.memo(({ product, navigation }) => {
  return (
    <Pressable
      style={styles.productCard}
      onPress={() =>
        navigation.navigate("ShopIntroStack", {
          screen: "ProductView",
          params: { product },
        })
      }
    >
      {/* Product Image Container */}
      <View style={styles.productImageContainer}>
        <Image
          source={{ uri: product.images[0] }}
          style={styles.productImage}
        />
        {/* Heart Icon Overlay */}
        <Pressable
          style={styles.heartIconContainer}
          onPress={() => {
            // TODO: Handle wishlist toggle with haptic feedback
            console.log("Toggle wishlist for product:", product.id);
          }}
        >
          <Feather name="heart" size={18} color={colors.white} />
        </Pressable>

        {/* Bottom Overlay */}
        <BlurView intensity={50} tint="dark" style={styles.productOverlay}>
          <Text style={styles.productDescription} numberOfLines={2}>
            {product.description.split(" ").slice(0, 10).join(" ") +
              (product.description.split(" ").length > 10 ? "..." : "")}
          </Text>
          <View style={styles.productPriceRatingRow}>
            <Text style={styles.productPrice}>${product.price.toFixed(2)}</Text>
            <View style={styles.ratingContainer}>
              <Feather name="star" size={14} color={colors.peach} />
              <Text style={styles.ratingText}>{product.rating}</Text>
            </View>
          </View>
        </BlurView>
      </View>
    </Pressable>
  );
});

export const ShopScreen = () => {
  const theme = useAppTheme();
  const navigation = useNavigation();
  const auth = useSelector((state) => state.auth);

  // State management
  const [introCompleted, setIntroCompleted] = useState(false);
  const [showPreferences, setShowPreferences] = useState(false);
  const [region, setRegion] = useState("Both");
  const [price, setPrice] = useState("Balanced");
  const [autoplay, setAutoplay] = useState(true);
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [placeholderAddress, setPlaceholderAddress] = useState("");
  const [loadingLocation, setLoadingLocation] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [sortBy, setSortBy] = useState("Relevance");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [freeShipping, setFreeShipping] = useState(false);
  const [inStock, setInStock] = useState(false);
  const [onSale, setOnSale] = useState(false);
  const [minRating, setMinRating] = useState(0);
  const [discountOnly, setDiscountOnly] = useState(false);
  const [deliveryTime, setDeliveryTime] = useState("Any");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [showCategoriesModal, setShowCategoriesModal] = useState(false);

  // Carousel state
  const [carouselProducts, setCarouselProducts] = useState(() => {
    const shuffled = [...products].sort(() => 0.5 - Math.random());
    return shuffled.slice(0, 5);
  });
  const [currentIndex, setCurrentIndex] = useState(0);
  const [lastChange, setLastChange] = useState(dayjs());
  const [isPaused, setIsPaused] = useState(false);
  const [numColumns, setNumColumns] = useState(2);
  const getColumns = (width) => {
    if (width < 768) return 2;
    if (width < 1024) return 3;
    if (width < 1440) return 4;
    return 6;
  };
  useEffect(() => {
    const updateColumns = () => {
      const { width } = Dimensions.get("window");
      setNumColumns(getColumns(width));
    };
    updateColumns();
    const subscription = Dimensions.addEventListener("change", updateColumns);
    return () => subscription?.remove();
  }, []);

  const scrollViewRef = useRef();
  const { width } = Dimensions.get("window");
  const itemWidth = width - 2 * spacing.md;
  const step = itemWidth;

  const handleBackPress = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    }
  }, [navigation]);

  // Check if user has seen intro before
  useEffect(() => {
    const checkIntroStatus = async () => {
      try {
        const introCompleted = await AsyncStorage.getItem(
          "shop_intro_completed"
        );
        if (!introCompleted) {
          navigation.navigate("ShopIntroStack");
        } else {
          setIntroCompleted(true);
        }
      } catch (error) {
        console.error("Error checking intro status:", error);
        setIntroCompleted(true); // Default to showing shop content on error
      }
    };

    checkIntroStatus();
  }, []);

  // Fetch user address for placeholder
  useEffect(() => {
    const fetchAddress = async () => {
      if (auth?.userId) {
        try {
          const user = await fetchUserById(auth.userId);
          if (user?.address) {
            setPlaceholderAddress(user.address);
          }
        } catch (error) {
          console.error("Error fetching user address:", error);
        }
      }
    };

    fetchAddress();
  }, [auth?.userId]);

  // Carousel auto-scroll effect
  useEffect(() => {
    const interval = setInterval(() => {
      if (carouselProducts.length > 0 && !isPaused) {
        const nextIndex = (currentIndex + 1) % carouselProducts.length;
        scrollViewRef.current?.scrollTo({
          x: nextIndex * step,
          animated: true,
        });
      }
    }, 3000);
    return () => clearInterval(interval);
  }, [currentIndex, carouselProducts, isPaused, step]);

  // Daily carousel refresh
  useEffect(() => {
    const interval = setInterval(() => {
      const shuffled = [...products].sort(() => 0.5 - Math.random());
      const selected = shuffled.slice(0, 5);
      setCarouselProducts(selected);
      setLastChange(dayjs());
    }, 24 * 60 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  const getCurrentLocation = async () => {
    try {
      setLoadingLocation(true);

      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        alert("Permission to access location was denied");
        setLoadingLocation(false);
        return;
      }

      const location = await Location.getCurrentPositionAsync({});
      const { latitude, longitude } = location.coords;

      const [addressInfo] = await Location.reverseGeocodeAsync({
        latitude,
        longitude,
      });

      if (addressInfo) {
        const formattedAddress = `${addressInfo.name || ""} ${
          addressInfo.street || ""
        }, ${addressInfo.city || ""}, ${addressInfo.region || ""}, ${
          addressInfo.postalCode || ""
        }, ${addressInfo.country || ""}`.trim();
        setDeliveryAddress(formattedAddress);
      }
    } catch (error) {
      console.error("Error fetching location:", error);
      alert("Could not fetch location. Please enter manually.");
    } finally {
      setLoadingLocation(false);
    }
  };

  // Extract unique categories from products for horizontal scroll
  const categories = useMemo(() => {
    const uniqueCategories = [
      "All",
      ...new Set(products.map((product) => product.category)),
    ];
    return uniqueCategories;
  }, []);

  // Comprehensive categories list for modal
  const modalCategories = [
    "All",
    "Just for You",
    "New In",
    "Sale",
    "Women Clothing",
    "Beachwear",
    "Kids",
    "Curve",
    "Men Clothing",
    "Shoes",
    "Jewelry & Accessories",
    "Underwear & Sleepwear",
    "Baby & Maternity",
    "Bags & Luggage",
    "Home & Living",
    "Beauty & Health",
    "Sports & Outdoors",
    "Home Textiles",
    "Cell Phones & Accessories",
    "Electronics",
    "Tools & Home Improvement",
    "Toys & Games",
    "Pet Supplies",
    "Appliances",
    "Office & School Supplies",
    "Automotive",
  ];

  // Category images for modal thumbnails
  const categoryImages = {
    All: "https://images.unsplash.com/photo-1472851294608-062f824d29cc?w=400",
    "Just for You":
      "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=400",
    "New In": "https://images.unsplash.com/photo-1560472354-b33ff0c44a43?w=400",
    Sale: "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=400",
    "Women Clothing":
      "https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=400",
    Beachwear:
      "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=400",
    Kids: "https://images.unsplash.com/photo-1515488042361-ee00b0aa6e63?w=400",
    Curve: "https://images.unsplash.com/photo-1544957992-20349e4a0b26?w=400",
    "Men Clothing":
      "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400",
    Shoes: "https://images.unsplash.com/photo-1549298916-b41d501d3772?w=400",
    "Jewelry & Accessories":
      "https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=400",
    "Underwear & Sleepwear":
      "https://images.unsplash.com/photo-1544957992-20349e4a0b26?w=400",
    "Baby & Maternity":
      "https://images.unsplash.com/photo-1515488042361-ee00b0aa6e63?w=400",
    "Bags & Luggage":
      "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=400",
    "Home & Living":
      "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=400",
    "Beauty & Health":
      "https://images.unsplash.com/photo-1556228720-195a672e8a03?w=400",
    "Sports & Outdoors":
      "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=400",
    "Home Textiles":
      "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=400",
    "Cell Phones & Accessories":
      "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=400",
    Electronics:
      "https://images.unsplash.com/photo-1498049794561-7780e7231661?w=400",
    "Tools & Home Improvement":
      "https://images.unsplash.com/photo-1558618047-3c8c76ca7d13?w=400",
    "Toys & Games":
      "https://images.unsplash.com/photo-1558877385-1199c1af4c0e?w=400",
    "Pet Supplies":
      "https://images.unsplash.com/photo-1601758228041-f3b2795255f1?w=400",
    Appliances:
      "https://images.unsplash.com/photo-1558618047-3c8c76ca7d13?w=400",
    "Office & School Supplies":
      "https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=400",
    Automotive:
      "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400",
  };

  const handleCategorySelect = (category) => {
    setSelectedCategory(category);
    setShowCategoriesModal(false);
  };

  // Filter products based on selected category and search query
  const filteredProducts = useMemo(() => {
    let filtered = products;

    // Filter by category
    if (selectedCategory !== "All") {
      filtered = filtered.filter(
        (product) => product.category === selectedCategory
      );
    }

    // Filter by search query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (product) =>
          product.name.toLowerCase().includes(query) ||
          product.description.toLowerCase().includes(query) ||
          product.brand.toLowerCase().includes(query) ||
          product.tags.some((tag) => tag.toLowerCase().includes(query))
      );
    }

    return filtered;
  }, [selectedCategory, searchQuery]);

  // Header component for FlatList
  const ListHeaderComponent = () => (
    <View style={styles.scrollContentContainer}>
      {/* Search and Filter Row */}
      <View style={styles.addressSearchRow}>
        <View
          style={{
            flex: 2,
            flexDirection: "row",
            alignItems: "center",
            gap: spacing.sm,
          }}
        >
          <TextInput
            style={[
              styles.input,
              {
                flex: 1,
                borderColor: theme.border,
                paddingVertical: spacing.md,
                color: theme.text,
              },
            ]}
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search the Shop"
            placeholderTextColor={theme.subText}
          />
          <Pressable
            onPress={() => setShowFilters(true)}
            style={[styles.filterButton, { borderColor: theme.border }]}
          >
            <Feather name="sliders" size={18} color={theme.text} />
          </Pressable>
        </View>
      </View>

      {/* Carousel Container */}
      <View style={styles.carouselContainer}>
        <ScrollView
          ref={scrollViewRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          pagingEnabled={true}
          onMomentumScrollEnd={(event) => {
            const index = Math.round(event.nativeEvent.contentOffset.x / itemWidth);
            setCurrentIndex(index);
          }}
          onTouchStart={() => setIsPaused(true)}
          onTouchEnd={() => setIsPaused(false)}
        >
          {carouselProducts.map((product, index) => (
            <Pressable
              key={product.id}
              onPress={() => {
                navigation.navigate("ShopIntroStack", {
                  screen: "ProductView",
                  params: { product },
                });
              }}
            >
              <View
                style={{
                  width: itemWidth,
                  height: 200,
                  justifyContent: "center",
                  alignItems: "center",
                }}
              >
                <Image
                  source={{ uri: product.images[0] }}
                  style={{
                    width: "100%",
                    height: "100%",
                    borderRadius: 10,
                  }}
                  resizeMode="cover"
                />
              </View>
            </Pressable>
          ))}
        </ScrollView>
        <View style={styles.dotsContainer}>
          {carouselProducts.map((_, dotIndex) => (
            <View
              key={dotIndex}
              style={[
                styles.dot,
                {
                  backgroundColor:
                    dotIndex === currentIndex
                      ? colors.peach
                      : "rgba(255,255,255,0.3)",
                },
              ]}
            />
          ))}
        </View>
      </View>

      {/* Categories Section */}
      <View style={styles.categoriesContainer}>
        {/* Categories Header */}
        <View style={styles.categoriesHeader}>
          <Text style={[styles.categoriesTitle, { color: theme.text }]}>
            Categories
          </Text>
          <Pressable onPress={() => setShowCategoriesModal(true)} hitSlop={8}>
            <Text style={[styles.seeAllText, { color: colors.peach }]}>
              See all
            </Text>
          </Pressable>
        </View>

        {/* Categories Pills Horizontal Scroll */}
        <FlatList
          data={categories}
          renderItem={({ item }) => (
            <Pressable
              style={[
                styles.categoryPill,
                selectedCategory === item && {
                  backgroundColor: colors.peach,
                },
                { borderColor: theme.border },
              ]}
              onPress={() => handleCategorySelect(item)}
            >
              <Text
                style={[
                  styles.categoryPillText,
                  {
                    color:
                      selectedCategory === item ? colors.white : theme.text,
                  },
                ]}
              >
                {item.toUpperCase()}
              </Text>
            </Pressable>
          )}
          keyExtractor={(item) => item}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoriesList}
        />
      </View>
    </View>
  );

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.background }]}
      edges={["top"]}
    >
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        {/* Header Row */}
        <View style={styles.headerRow}>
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
          <Text style={[styles.headerTitle, { color: theme.text }]}>Shop</Text>
          <Pressable
            onPress={() => setShowPreferences(true)}
            hitSlop={8}
            style={[
              styles.backButton,
              { borderColor: theme.border, backgroundColor: theme.card },
            ]}
          >
            <Feather name="more-horizontal" size={18} color={theme.text} />
          </Pressable>
        </View>

        {/* Main Content */}
        <FlatList
          data={filteredProducts}
          renderItem={({ item: product }) => (
            <ProductCard product={product} navigation={navigation} />
          )}
          keyExtractor={(item) => item.id.toString()}
          numColumns={2}
          contentContainerStyle={styles.productFeedGrid}
          columnWrapperStyle={styles.productFeedRow}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={ListHeaderComponent}
        />
      </View>

      {/* Popups */}
      <PreferencesPopup
        showPreferences={showPreferences}
        setShowPreferences={setShowPreferences}
        region={region}
        setRegion={setRegion}
        price={price}
        setPrice={setPrice}
        autoplay={autoplay}
        setAutoplay={setAutoplay}
        deliveryAddress={deliveryAddress}
        setDeliveryAddress={setDeliveryAddress}
        placeholderAddress={placeholderAddress}
        getCurrentLocation={getCurrentLocation}
        loadingLocation={loadingLocation}
        navigation={navigation}
        deliveryTime={deliveryTime}
        setDeliveryTime={setDeliveryTime}
      />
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

      {/* Categories Modal */}
      <Modal
        visible={showCategoriesModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowCategoriesModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modal, { backgroundColor: theme.card }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>
                Categories
              </Text>
              <Pressable
                onPress={() => setShowCategoriesModal(false)}
                hitSlop={8}
                style={styles.closeButton}
              >
                <Feather name="x" size={20} color={theme.text} />
              </Pressable>
            </View>

            <FlatList
              data={modalCategories}
              renderItem={({ item }) => (
                <Pressable
                  style={[
                    styles.categoryItem,
                    selectedCategory === item && {
                      backgroundColor: `${colors.peach}20`,
                    },
                    { borderColor: theme.border },
                  ]}
                  onPress={() => handleCategorySelect(item)}
                >
                  <Image
                    source={{ uri: categoryImages[item] }}
                    style={styles.categoryImage}
                  />
                  <Text
                    style={[
                      styles.categoryItemText,
                      {
                        color:
                          selectedCategory === item ? colors.peach : theme.text,
                      },
                    ]}
                  >
                    {item.toUpperCase()}
                  </Text>
                  {selectedCategory === item && (
                    <Feather name="check" size={18} color={colors.peach} />
                  )}
                </Pressable>
              )}
              keyExtractor={(item) => item}
              numColumns={2}
              contentContainerStyle={styles.modalCategoriesGrid}
              columnWrapperStyle={styles.modalCategoriesRow}
              showsVerticalScrollIndicator={false}
            />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

export default ShopScreen;
