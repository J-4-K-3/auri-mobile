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
  Animated,
  Alert,
  Linking,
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
import {
  fetchProducts,
  fetchDigitalProducts,
  fetchDigitalProductsByCategory,
} from "../../lib/productsApi";
import { fetchFakeStoreItems } from "../api/fakestore";
import {
  PreferencesPopup,
  FiltersPopup,
  DigitalCategoryPopup,
  RewardVoucherPopup,
  BecomeSellerPopup,
} from "../../popup/ShopPopups";
import {
  APPWRITE_DATABASE_ID,
  COLLECTION_SHOP_WISHLIST_ID,
  databases,
  IDs,
  Query,
  Permission,
  Role,
} from "../../lib/Appwrite";
import dayjs from "dayjs";
import React from "react";
import styles from "./ShopStyles";

// Currency options
const CURRENCIES = [
  { code: "ZAR", name: "South African Rand", symbol: "R" },
  { code: "USD", name: "US Dollar", symbol: "$" },
  { code: "EUR", name: "Euro", symbol: "€" },
  { code: "GBP", name: "British Pound", symbol: "£" },
  { code: "NGN", name: "Nigerian Naira", symbol: "₦" },
  { code: "KES", name: "Kenyan Shilling", symbol: "KSh" },
  { code: "GHS", name: "Ghanaian Cedi", symbol: "₵" },
  { code: "EGP", name: "Egyptian Pound", symbol: "E£" },
  { code: "CHF", name: "Swiss Franc", symbol: "CHF" },
  { code: "CAD", name: "Canadian Dollar", symbol: "C$" },
  { code: "AUD", name: "Australian Dollar", symbol: "A$" },
  { code: "JPY", name: "Japanese Yen", symbol: "¥" },
  { code: "CNY", name: "Chinese Yuan", symbol: "¥" },
  { code: "INR", name: "Indian Rupee", symbol: "₹" },
  { code: "KRW", name: "South Korean Won", symbol: "₩" },
  { code: "IDR", name: "Indonesian Rupiah", symbol: "Rp" },
  { code: "SGD", name: "Singapore Dollar", symbol: "S$" },
  { code: "AED", name: "UAE Dirham", symbol: "د.إ" },
  { code: "SAR", name: "Saudi Riyal", symbol: "﷼" },
  { code: "BRL", name: "Brazilian Real", symbol: "R$" },
  { code: "MXN", name: "Mexican Peso", symbol: "$" },
  { code: "PHP", name: "Philippine Peso", symbol: "₱" },
];

// Currency mapping based on location/country
const getCurrencyFromLocation = (location) => {
  if (!location) return "USD";

  const locationLower = location.toLowerCase();

  // South Africa
  if (
    locationLower.includes("south africa") ||
    locationLower.includes("durban") ||
    locationLower.includes("cape town") ||
    locationLower.includes("johannesburg") ||
    locationLower.includes("pretoria")
  ) {
    return "ZAR";
  }

  // Other African countries
  if (locationLower.includes("nigeria") || locationLower.includes("lagos"))
    return "NGN";

  if (locationLower.includes("kenya") || locationLower.includes("nairobi"))
    return "KES";

  if (locationLower.includes("ghana") || locationLower.includes("accra"))
    return "GHS";

  if (locationLower.includes("egypt") || locationLower.includes("cairo"))
    return "EGP";

  // United Kingdom
  if (
    locationLower.includes("united kingdom") ||
    locationLower.includes("england") ||
    locationLower.includes("scotland") ||
    locationLower.includes("wales") ||
    locationLower.includes("northern ireland") ||
    locationLower.includes("uk")
  ) {
    return "GBP";
  }

  // Europe (Eurozone)
  if (
    locationLower.includes("europe") ||
    locationLower.includes("france") ||
    locationLower.includes("germany") ||
    locationLower.includes("spain") ||
    locationLower.includes("italy") ||
    locationLower.includes("portugal") ||
    locationLower.includes("lisbon") ||
    locationLower.includes("porto") ||
    locationLower.includes("netherlands") ||
    locationLower.includes("belgium") ||
    locationLower.includes("austria") ||
    locationLower.includes("finland") ||
    locationLower.includes("ireland")
  ) {
    return "EUR";
  }

  // Switzerland
  if (locationLower.includes("switzerland") || locationLower.includes("zurich"))
    return "CHF";

  // United States
  if (
    locationLower.includes("united states") ||
    locationLower.includes("usa") ||
    locationLower.includes("new york") ||
    locationLower.includes("los angeles") ||
    locationLower.includes("chicago") ||
    locationLower.includes("texas") ||
    locationLower.includes("california") ||
    locationLower.includes("florida")
  ) {
    return "USD";
  }

  // Canada
  if (
    locationLower.includes("canada") ||
    locationLower.includes("toronto") ||
    locationLower.includes("vancouver") ||
    locationLower.includes("montreal")
  ) {
    return "CAD";
  }

  // Australia
  if (
    locationLower.includes("australia") ||
    locationLower.includes("sydney") ||
    locationLower.includes("melbourne")
  ) {
    return "AUD";
  }

  // Asia
  if (locationLower.includes("philippines") || locationLower.includes("manila"))
    return "PHP";

  if (locationLower.includes("japan") || locationLower.includes("tokyo"))
    return "JPY";

  if (
    locationLower.includes("china") ||
    locationLower.includes("beijing") ||
    locationLower.includes("shanghai")
  )
    return "CNY";

  if (
    locationLower.includes("india") ||
    locationLower.includes("delhi") ||
    locationLower.includes("mumbai")
  )
    return "INR";

  if (locationLower.includes("south korea") || locationLower.includes("seoul"))
    return "KRW";

  if (locationLower.includes("indonesia") || locationLower.includes("jakarta"))
    return "IDR";

  if (locationLower.includes("singapore")) return "SGD";

  // Middle East
  if (
    locationLower.includes("uae") ||
    locationLower.includes("dubai") ||
    locationLower.includes("abu dhabi")
  )
    return "AED";

  if (
    locationLower.includes("saudi arabia") ||
    locationLower.includes("riyadh")
  )
    return "SAR";

  // Latin America
  if (locationLower.includes("brazil") || locationLower.includes("sao paulo"))
    return "BRL";

  if (locationLower.includes("mexico") || locationLower.includes("mexico city"))
    return "MXN";

  // Default
  return "USD";
};

// Get currency symbol from currency code
const getCurrencySymbol = (currencyCode) => {
  const currency = CURRENCIES.find((c) => c.code === currencyCode);
  return currency ? currency.symbol : "$";
};

const ProductCard = React.memo(
  ({
    product,
    navigation,
    currencySymbol = "$",
    wishlist = [],
    toggleWishlist,
  }) => {
    const originalPrice = product?.price || 0;
    const discountPercent = product?.discount_percent || 0;
    const discountedPrice = originalPrice * (1 - discountPercent / 100);
    const isInWishlist = wishlist.includes(product.id);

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
            onPress={() => toggleWishlist(product.id)}
          >
            <Feather
              name={isInWishlist ? "heart" : "heart"}
              size={18}
              color={isInWishlist ? colors.peach : colors.white}
            />
          </Pressable>

          {/* Bottom Overlay{product.price.toFixed(2)} */}
          <BlurView intensity={50} tint="dark" style={styles.productOverlay}>
            <Text style={styles.productDescription} numberOfLines={2}>
              {product.description.split(" ").slice(0, 10).join(" ") +
                (product.description.split(" ").length > 10 ? "..." : "")}
            </Text>
            <View style={styles.productPriceRatingRow}>
              <Text style={styles.productPrice}>
                {currencySymbol}
                {discountedPrice.toFixed(2)}
              </Text>
              <View style={styles.ratingContainer}>
                <Feather name="star" size={14} color={colors.peach} />
                <Text style={styles.ratingText}>{product.rating}</Text>
              </View>
            </View>
          </BlurView>
        </View>
      </Pressable>
    );
  },
);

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
  const [deliveryTime, setDeliveryTime] = useState("Any");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [showCategoriesModal, setShowCategoriesModal] = useState(false);
  const [activeTab, setActiveTab] = useState("digital"); // "shop" or "digital"

  // Digital category popup state
  const [showDigitalCategory, setShowDigitalCategory] = useState(false);
  const [digitalCategoryTitle, setDigitalCategoryTitle] = useState("");
  const [digitalCategoryItems, setDigitalCategoryItems] = useState([]);

  // Reward Voucher Popup state
  const [showRewardVoucher, setShowRewardVoucher] = useState(false);

  // Become Seller Popup state
  const [showBecomeSeller, setShowBecomeSeller] = useState(false);

  // Auro Giveaway state - on by default
  const [auroGiveawayEnabled, setAuroGiveawayEnabled] = useState(true);

  // Digital products state - loaded from backend
  const [digitalProducts, setDigitalProducts] = useState([]);
  const [digitalLoading, setDigitalLoading] = useState(false);

  // Products state - loaded from API
  const [products, setProducts] = useState([]);
  const [sellerProducts, setSellerProducts] = useState([]);
  const [fakeStoreProducts, setFakeStoreProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [fakeDisplayLimit, setFakeDisplayLimit] = useState(10); // Dynamic limit based on seller products

  // User currency state - detected based on user location
  const [userCurrency, setUserCurrency] = useState("$");

  // Wishlist state
  const [wishlist, setWishlist] = useState([]);

  // Shuffle loading state
  const [shuffling, setShuffling] = useState(false);

  // Shuffle loader rotation animation
  const shuffleAnim = useRef(new Animated.Value(0)).current;

  // Animate shuffle loader rotation
  useEffect(() => {
    if (shuffling) {
      const rotateAnimation = Animated.loop(
        Animated.timing(shuffleAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      );
      rotateAnimation.start();
      return () => rotateAnimation.stop();
    } else {
      shuffleAnim.setValue(0);
    }
  }, [shuffling]);

  // Carousel products - derived from loaded products
  const carouselProducts = useMemo(() => {
    if (products.length === 0) return [];
    const shuffled = [...products].sort(() => 0.5 - Math.random());
    return shuffled.slice(0, 5);
  }, [products]);

  // Fetch products from Appwrite and FakeStore on mount
  useEffect(() => {
    const loadProducts = async () => {
      try {
        setLoading(true);

        // Fetch seller products from Appwrite
        const fetchedProducts = await fetchProducts();
        setSellerProducts(fetchedProducts);

        // Fetch FakeStore products as fallback/supplement
        const fakeItems = await fetchFakeStoreItems("", 20);
        setFakeStoreProducts(fakeItems);

        // Combine products (seller products + limited fallback products)
        setProducts(fetchedProducts);
        setError(null);
      } catch (err) {
        console.error("Error fetching products:", err);
        setError("Failed to load products");
      } finally {
        setLoading(false);
      }
    };

    loadProducts();
  }, []);

  // Fetch digital products when switching to digital tab
  useEffect(() => {
    const loadDigitalProducts = async () => {
      if (activeTab === "digital" && digitalProducts.length === 0) {
        setDigitalLoading(true);
        try {
          const digitalItems = await fetchDigitalProducts();
          setDigitalProducts(digitalItems);
        } catch (error) {
          console.error("Error fetching digital products:", error);
        } finally {
          setDigitalLoading(false);
        }
      }
    };

    loadDigitalProducts();
  }, [activeTab]);

  // Helper: shuffle array
  const shuffleArray = (array) => {
    const copy = [...array];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  // Shuffle products: replace feed with a shuffled mixture of seller + fallback products
  const handleShuffle = async () => {
    // Set loading state
    setShuffling(true);

    // Ensure we have the full FakeStore product set (no limit)
    try {
      const allFake = await fetchFakeStoreItems("", 0);
      setFakeStoreProducts(allFake);

      const pool = [...(sellerProducts || []), ...(allFake || [])];
      if (pool.length === 0) {
        setShuffling(false);
        return;
      }

      const shuffled = shuffleArray(pool);
      setProducts(shuffled);
    } catch (err) {
      console.error("Error fetching full FakeStore items for shuffle:", err);
    } finally {
      // Small delay to ensure UI feedback is visible
      setTimeout(() => {
        setShuffling(false);
      }, 500);
    }
  };

  // Carousel state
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
          "shop_intro_completed",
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

  // Detect user's currency based on their location
  useEffect(() => {
    const detectCurrency = async () => {
      try {
        if (auth?.userId) {
          // First, try to get user's location from their address
          const user = await fetchUserById(auth.userId);

          if (user?.address) {
            // Detect currency based on user's address
            const currencyCode = getCurrencyFromLocation(user.address);
            const symbol = getCurrencySymbol(currencyCode);
            setUserCurrency(symbol);
          } else {
            // If no address, try to get current location
            const { status } =
              await Location.requestForegroundPermissionsAsync();
            if (status === "granted") {
              const location = await Location.getCurrentPositionAsync({});
              const { latitude, longitude } = location.coords;

              const [addressInfo] = await Location.reverseGeocodeAsync({
                latitude,
                longitude,
              });

              if (addressInfo) {
                // Combine address info for better detection
                const fullLocation = `${addressInfo.city || ""} ${
                  addressInfo.region || ""
                } ${addressInfo.country || ""}`.trim();
                const currencyCode = getCurrencyFromLocation(fullLocation);
                const symbol = getCurrencySymbol(currencyCode);
                setUserCurrency(symbol);
              }
            }
          }
        }
      } catch (error) {
        console.error("Error detecting currency:", error);
        // Default to USD on error
        setUserCurrency("$");
      }
    };

    detectCurrency();
  }, [auth?.userId]);

  // Toggle wishlist item
  const toggleWishlist = async (productId) => {
    if (!auth?.userId) return;

    try {
      const response = await databases.listDocuments(
        APPWRITE_DATABASE_ID,
        COLLECTION_SHOP_WISHLIST_ID,
        [Query.equal("userId", auth.userId)],
      );

      let wishlistDoc;
      if (response.documents.length > 0) {
        wishlistDoc = response.documents[0];
      } else {
        // Create new wishlist document
        wishlistDoc = await databases.createDocument(
          APPWRITE_DATABASE_ID,
          COLLECTION_SHOP_WISHLIST_ID,
          IDs.unique(),
          {
            wishlistId: IDs.unique(),
            userId: auth.userId,
            products: [],
            isPublic: false,
            items: [],
          },
          [
            Permission.read(Role.user(auth.userId)),
            Permission.update(Role.user(auth.userId)),
            Permission.delete(Role.user(auth.userId)),
          ],
        );
      }

      const currentItems = wishlistDoc.items || [];
      const isInWishlist = currentItems.includes(productId);

      let updatedItems;
      if (isInWishlist) {
        updatedItems = currentItems.filter((id) => id !== productId);
      } else {
        updatedItems = [...currentItems, productId];
      }

      await databases.updateDocument(
        APPWRITE_DATABASE_ID,
        COLLECTION_SHOP_WISHLIST_ID,
        wishlistDoc.$id,
        {
          items: updatedItems,
        },
      );

      setWishlist(updatedItems);
    } catch (error) {
      console.error("Error toggling wishlist:", error);
    }
  };

  // Carousel auto-scroll: increment index on interval
  useEffect(() => {
    if (carouselProducts.length === 0) return;
    const interval = setInterval(() => {
      if (!isPaused) {
        setCurrentIndex((prev) =>
          carouselProducts.length ? (prev + 1) % carouselProducts.length : 0,
        );
      }
    }, 3000);
    return () => clearInterval(interval);
  }, [carouselProducts.length, isPaused]);

  // Scroll to currentIndex whenever it changes
  useEffect(() => {
    if (!scrollViewRef.current || carouselProducts.length === 0) return;
    scrollViewRef.current.scrollTo({ x: currentIndex * step, animated: true });
  }, [currentIndex, carouselProducts, step]);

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
        (product) => product.category === selectedCategory,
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
          product.tags.some((tag) => tag.toLowerCase().includes(query)),
      );
    }

    // Calculate FakeStore product display limit based on seller products
    let fakeLimit = 10;
    if (filtered.length > 0) {
      // Reduce fallback display by 10% per seller product
      fakeLimit = Math.max(0, 10 - Math.floor(filtered.length * 0.1));
    } else {
      // No seller products, show full fallback products
      fakeLimit = 10;
    }
    setFakeDisplayLimit(fakeLimit);

    // Combine seller products with limited FakeStore products
    let combinedProducts = [...filtered];

    // Add FakeStore products only if they match search/category filters
    if (fakeLimit > 0) {
      let fakeFiltered = fakeStoreProducts;

      // Apply category filter to FakeStore products
      if (selectedCategory !== "All") {
        fakeFiltered = fakeFiltered.filter(
          (product) => product.category === selectedCategory,
        );
      }

      // Apply search filter to FakeStore products
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        fakeFiltered = fakeFiltered.filter(
          (product) =>
            product.name.toLowerCase().includes(query) ||
            product.description.toLowerCase().includes(query) ||
            product.brand.toLowerCase().includes(query) ||
            product.tags.some((tag) => tag.toLowerCase().includes(query)),
        );
      }

      combinedProducts = combinedProducts.concat(
        fakeFiltered.slice(0, fakeLimit),
      );
    }

    return combinedProducts;
  }, [selectedCategory, searchQuery, products, fakeStoreProducts]);

  // Digital Utilities subcategories
  const utilitiesSubcategories = [
    { id: "mobile_data", name: "Mobile Data", icon: "smartphone" },
    { id: "esim", name: "eSIM", icon: "radio" },
    { id: "gift_cards", name: "Gift Cards", icon: "gift" },
    { id: "game_credits", name: "Game Vouchers", icon: "slack" },
  ];

  // Digital Services subcategories
  const servicesSubcategories = [
    { id: "cv_design", name: "CV Design", icon: "file-text" },
    { id: "ui_design", name: "UI Design", icon: "layout" },
    { id: "house_plans", name: "House Plans", icon: "home" },
    { id: "seller_cards", name: "Seller Cards", icon: "credit-card" },
    { id: "tech_help", name: "Tech Help", icon: "help-circle" },
  ];

  // Custom Designs subcategories
  const designsSubcategories = [
    { id: "profile_pic", name: "Profile Pic", icon: "user" },
    { id: "couple_drawing", name: "Couple Drawing", icon: "users" },
    { id: "family_art", name: "Family Art", icon: "users" },
    { id: "minimal_portrait", name: "Minimal Portrait", icon: "image" },
    { id: "logo_mascot", name: "Logo & Mascot", icon: "aperture" },
  ];

  // Digital items data for each subcategory

  // Handle opening digital category popup - fetch from backend
  const handleDigitalCategoryPress = async (categoryId, categoryName) => {
    setDigitalLoading(true);
    try {
      // Try to fetch from backend first
      const items = await fetchDigitalProductsByCategory(categoryId);
      if (items && items.length > 0) {
        setDigitalCategoryItems(items);
      } else {
        // No backend data - show empty state (do not use mock data)
        setDigitalCategoryItems([]);
      }
    } catch (error) {
      console.error("Error fetching digital products by category:", error);
      // On error, show empty state to avoid confusing mock data
      setDigitalCategoryItems([]);
    }
    setDigitalCategoryTitle(categoryName);
    setShowDigitalCategory(true);
    setDigitalLoading(false);
  };

  // Header component for FlatList
  const ListHeaderComponent = () => (
    <View style={styles.scrollContentContainer}>
      {/* Tab Switcher Pill - Shop / Digital */}
      <View style={styles.tabSwitcherContainer}>
        <View
          style={[
            styles.tabSwitcherPill,
            { backgroundColor: theme.card, borderColor: theme.border },
          ]}
        >
          <Pressable
            style={[
              styles.tabSwitcherTab,
              activeTab === "shop" && { backgroundColor: colors.peach },
            ]}
            onPress={() => setActiveTab("shop")}
          >
            <Text
              style={[
                styles.tabSwitcherText,
                { color: activeTab === "shop" ? colors.white : theme.text },
              ]}
            >
              Shop
            </Text>
          </Pressable>
          <Pressable
            style={[
              styles.tabSwitcherTab,
              activeTab === "digital" && { backgroundColor: colors.peach },
            ]}
            onPress={() => setActiveTab("digital")}
          >
            <Text
              style={[
                styles.tabSwitcherText,
                { color: activeTab === "digital" ? colors.white : theme.text },
              ]}
            >
              Digital
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Switch between Shop and Digital content */}
      {activeTab === "shop" ? (
        /* SHOP TAB - Physical Products */
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center", paddingVertical: spacing.lg }}>
          {/*
          <View>
            <View style={styles.carouselContainer}>
              <ScrollView
                ref={scrollViewRef}
                horizontal
                showsHorizontalScrollIndicator={false}
                pagingEnabled={true}
                onMomentumScrollEnd={(event) => {
                  const index = Math.round(
                    event.nativeEvent.contentOffset.x / itemWidth,
                  );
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

            <View style={styles.categoriesContainer}>
              <View style={styles.categoriesHeader}>
                <Text style={[styles.categoriesTitle, { color: theme.text }]}>
                  Categories
                </Text>
                <View
                  style={{ flexDirection: "row", alignItems: "center", gap: 10 }}
                >
                  <Pressable
                    onPress={handleShuffle}
                    hitSlop={8}
                    disabled={shuffling}
                    style={[shuffling && { opacity: 0.5 }]}
                  >
                    {shuffling ? (
                      <View
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          gap: 4,
                        }}
                      >
                        <Feather name="loader" size={16} color={colors.peach} />
                        <Text
                          style={[styles.seeAllText, { color: colors.peach }]}
                        >
                          Shuffling...
                        </Text>
                      </View>
                    ) : (
                      <Text style={[styles.seeAllText, { color: colors.peach }]}>
                        Shuffle
                      </Text>
                    )}
                  </Pressable>
                  <Pressable
                    onPress={() => setShowCategoriesModal(true)}
                    hitSlop={8}
                  >
                    <Text style={[styles.seeAllText, { color: colors.peach }]}>
                      See all
                    </Text>
                  </Pressable>
                </View>
              </View>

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
          */}

          <Feather name="shopping-bag" size={56} color={colors.peach} />
          <Text style={[styles.workshopText, { color: theme.text, marginTop: spacing.md, fontSize: 18, fontWeight: "600" }]}>
            This section is being workshopped
          </Text>
          <Text style={[styles.workshopSubText, { color: theme.subText, marginTop: spacing.sm }]}>
            We're preparing something special for you
          </Text>
        </View>
      ) : (
        /* DIGITAL TAB - Auri Mini - Digital Products */
        <View style={styles.digitalContainer}>
          {/* Auri Mini Hero Section */}
          <LinearGradient
            colors={["#6366F1", "#8B5CF6", "#A855F7"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.digitalHero}
          >
            <View style={styles.digitalHeroContent}>
              <Text style={styles.digitalHeroTitle}>Auri Mini</Text>
              <Text style={styles.digitalHeroSubtitle}>
                Digital Marketplace • Sell & Buy
              </Text>
            </View>
            <View style={styles.digitalHeroIcon}>
              <Feather name="zap" size={40} color={colors.white} />
            </View>
          </LinearGradient>

          {/* Auro Giveaway Section - Free Items */}
          <View
            style={[
              styles.auroGiveawaySection,
              { backgroundColor: theme.card },
            ]}
          >
            <View style={styles.auroGiveawayHeader}>
              <View style={styles.auroGiveawayTitleRow}>
                <View
                  style={[
                    styles.auroGiveawayIcon,
                    { backgroundColor: `${colors.peach}20` },
                  ]}
                >
                  <Feather name="gift" size={20} color={colors.peach} />
                </View>
                <View>
                  <Text
                    style={[styles.auroGiveawayTitle, { color: theme.text }]}
                  >
                    Auri Giveaway
                  </Text>
                  <Text
                    style={[
                      styles.auroGiveawaySubtitle,
                      { color: theme.subText },
                    ]}
                  >
                    Free items - Auri picks for you
                  </Text>
                </View>
              </View>
              <Pressable
                style={[
                  styles.auroGiveawayToggle,
                  auroGiveawayEnabled && { backgroundColor: colors.peach },
                ]}
                onPress={() => {
                  if (!auroGiveawayEnabled) {
                    Alert.alert(
                      "Auro Giveaway",
                      "Auri will pick free items for you! You'll receive randomly selected free digital products. Toggle off if you don't want to receive free items.",
                      [
                        { text: "Cancel", style: "cancel" },
                        {
                          text: "Enable",
                          onPress: () => setAuroGiveawayEnabled(true),
                        },
                      ],
                    );
                  } else {
                    setAuroGiveawayEnabled(false);
                  }
                }}
              >
                <Feather
                  name={auroGiveawayEnabled ? "bell" : "bell-off"}
                  size={16}
                  color={auroGiveawayEnabled ? colors.white : theme.subText}
                />
              </Pressable>
            </View>
            {auroGiveawayEnabled && (
              <View
                style={[
                  styles.auroGiveawayBadge,
                  { backgroundColor: `${colors.peach}15` },
                ]}
              >
                <Feather name="check-circle" size={14} color={colors.peach} />
                <Text
                  style={[
                    styles.auroGiveawayBadgeText,
                    { color: colors.peach },
                  ]}
                >
                  Enabled - Auri will notify you of free items
                </Text>
              </View>
            )}
          </View>

          {/* Quick Actions Row */}
          <View style={styles.quickActionsRow}>
            {/* Reward Vouchers Button */}
            <Pressable
              style={[
                styles.quickActionButton,
                { backgroundColor: theme.card },
              ]}
              onPress={() => setShowRewardVoucher(true)}
            >
              <View
                style={[
                  styles.quickActionIcon,
                  { backgroundColor: `${colors.peach}20` },
                ]}
              >
                <Feather name="gift" size={22} color={colors.peach} />
              </View>
              <Text style={[styles.quickActionText, { color: theme.text }]}>
                Reward{"\n"}Vouchers
              </Text>
            </Pressable>

            {/* Become Seller Button */}
            <Pressable
              style={[
                styles.quickActionButton,
                { backgroundColor: theme.card },
              ]}
              onPress={() => setShowBecomeSeller(true)}
            >
              <View
                style={[
                  styles.quickActionIcon,
                  { backgroundColor: `${colors.peach}20` },
                ]}
              >
                <Feather name="shopping-bag" size={22} color={colors.peach} />
              </View>
              <Text style={[styles.quickActionText, { color: theme.text }]}>
                Become{"\n"}Seller
              </Text>
            </Pressable>

            {/* Dashboard Button */}
            <Pressable
              style={[
                styles.quickActionButton,
                { backgroundColor: theme.card },
              ]}
              onPress={() => {
                Alert.alert(
                  "Review Auri",
                  "Opening a public Review page at auri-green.vercel.app\n\nContact us if you have any questions!",
                  [
                    { text: "Cancel", style: "cancel" },
                    {
                      text: "Go To Page",
                      onPress: () =>
                        Linking.openURL("https://auri-green.vercel.app/reviews"),
                    },
                  ],
                );
              }}
            >
              <View
                style={[
                  styles.quickActionIcon,
                  { backgroundColor: `${colors.peach}20` },
                ]}
              >
                <Feather name="external-link" size={22} color={colors.peach} />
              </View>
              <Text style={[styles.quickActionText, { color: theme.text }]}>
                Review{"\n"}Auri
              </Text>
            </Pressable>
          </View>

          {/* Subcategories by Selected Category */}
          {selectedCategory === "utilities" && (
            <View style={styles.digitalSubcategoriesSection}>
              <View style={styles.digitalSubcategoriesHeader}>
                <Feather name="smartphone" size={18} color={colors.peach} />
                <Text
                  style={[
                    styles.digitalSubcategoriesSectionTitle,
                    { color: theme.text },
                  ]}
                >
                  Digital Utilities
                </Text>
              </View>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.digitalSubchipsScroll}
              >
                {utilitiesSubcategories.map((sub) => (
                  <Pressable
                    key={sub.id}
                    style={[
                      styles.digitalSubChip,
                      {
                        backgroundColor: theme.card,
                        borderColor: theme.border,
                      },
                    ]}
                    onPress={() => handleDigitalCategoryPress(sub.id, sub.name)}
                  >
                    <Feather name={sub.icon} size={14} color={colors.peach} />
                    <Text
                      style={[styles.digitalSubChipText, { color: theme.text }]}
                    >
                      {sub.name}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          )}

          {selectedCategory === "services" && (
            <View style={styles.digitalSubcategoriesSection}>
              <View style={styles.digitalSubcategoriesHeader}>
                <Feather name="tool" size={18} color={colors.peach} />
                <Text
                  style={[
                    styles.digitalSubcategoriesSectionTitle,
                    { color: theme.text },
                  ]}
                >
                  Services
                </Text>
              </View>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.digitalSubchipsScroll}
              >
                {servicesSubcategories.map((sub) => (
                  <Pressable
                    key={sub.id}
                    style={[
                      styles.digitalSubChip,
                      {
                        backgroundColor: theme.card,
                        borderColor: theme.border,
                      },
                    ]}
                    onPress={() => handleDigitalCategoryPress(sub.id, sub.name)}
                  >
                    <Feather name={sub.icon} size={14} color={colors.peach} />
                    <Text
                      style={[styles.digitalSubChipText, { color: theme.text }]}
                    >
                      {sub.name}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          )}

          {selectedCategory === "designs" && (
            <View style={styles.digitalSubcategoriesSection}>
              <View style={styles.digitalSubcategoriesHeader}>
                <Feather name="edit-3" size={18} color={colors.peach} />
                <Text
                  style={[
                    styles.digitalSubcategoriesSectionTitle,
                    { color: theme.text },
                  ]}
                >
                  Custom Designs
                </Text>
              </View>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.digitalSubchipsScroll}
              >
                {designsSubcategories.map((sub) => (
                  <Pressable
                    key={sub.id}
                    style={[
                      styles.digitalSubChip,
                      {
                        backgroundColor: theme.card,
                        borderColor: theme.border,
                      },
                    ]}
                    onPress={() => handleDigitalCategoryPress(sub.id, sub.name)}
                  >
                    <Feather name={sub.icon} size={14} color={colors.peach} />
                    <Text
                      style={[styles.digitalSubChipText, { color: theme.text }]}
                    >
                      {sub.name}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          )}

          {/* Digital Categories - Beautiful Cards */}
          <View style={styles.digitalCategoriesSection}>
            <Text
              style={[
                styles.digitalCategoriesSectionTitle,
                { color: theme.text },
              ]}
            >
              Browse Categories
            </Text>

            {/* Utilities - Gradient Card */}
            <Pressable
              style={styles.digitalCategoryBigCard}
              onPress={() => setSelectedCategory("utilities")}
            >
              <LinearGradient
                colors={["#6366F1", "#8B5CF6"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.digitalCategoryBigCardGradient}
              >
                <View style={styles.digitalCategoryBigCardContent}>
                  <View style={styles.digitalCategoryBigCardIcon}>
                    <Feather name="smartphone" size={28} color={colors.white} />
                  </View>
                  <View>
                    <Text style={styles.digitalCategoryBigCardTitle}>
                      Digital Utilities
                    </Text>
                    <Text style={styles.digitalCategoryBigCardSubtitle}>
                      Mobile Data • eSIM • Gift Cards
                    </Text>
                  </View>
                </View>
                <Feather name="chevron-right" size={20} color={colors.white} />
              </LinearGradient>
            </Pressable>

            {/* Services - Gradient Card */}
            <Pressable
              style={styles.digitalCategoryBigCard}
              onPress={() => setSelectedCategory("services")}
            >
              <LinearGradient
                colors={["#10B981", "#059669"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.digitalCategoryBigCardGradient}
              >
                <View style={styles.digitalCategoryBigCardContent}>
                  <View style={styles.digitalCategoryBigCardIcon}>
                    <Feather name="tool" size={28} color={colors.white} />
                  </View>
                  <View>
                    <Text style={styles.digitalCategoryBigCardTitle}>
                      Digital Services
                    </Text>
                    <Text style={styles.digitalCategoryBigCardSubtitle}>
                      CV Design • UI Design • House Plans
                    </Text>
                  </View>
                </View>
                <Feather name="chevron-right" size={20} color={colors.white} />
              </LinearGradient>
            </Pressable>

            {/* Designs - Gradient Card */}
            <Pressable
              style={styles.digitalCategoryBigCard}
              onPress={() => setSelectedCategory("designs")}
            >
              <LinearGradient
                colors={["#F59E0B", "#D97706"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.digitalCategoryBigCardGradient}
              >
                <View style={styles.digitalCategoryBigCardContent}>
                  <View style={styles.digitalCategoryBigCardIcon}>
                    <Feather name="edit-3" size={28} color={colors.white} />
                  </View>
                  <View>
                    <Text style={styles.digitalCategoryBigCardTitle}>
                      Custom Designs
                    </Text>
                    <Text style={styles.digitalCategoryBigCardSubtitle}>
                      Portraits • Logos • Illustrations
                    </Text>
                  </View>
                </View>
                <Feather name="chevron-right" size={20} color={colors.white} />
              </LinearGradient>
            </Pressable>
          </View>

          {/* Quick Access Grid */}
          <View style={styles.digitalQuickAccessSection}>
            <Text
              style={[styles.digitalQuickAccessTitle, { color: theme.text }]}
            >
              Quick Access
            </Text>
            <View style={styles.digitalQuickAccessGrid}>
              {digitalLoading && (
                <View style={styles.digitalQuickAccessLoadingContainer}>
                  <ActivityIndicator size="large" color={colors.peach} />
                  <Text style={[styles.digitalQuickAccessLoadingText, { color: theme.subText }]}>
                    Loading items...
                  </Text>
                </View>
              )}
              {!digitalLoading && utilitiesSubcategories
                .concat(servicesSubcategories)
                .concat(designsSubcategories)
                .map((sub, index) => (
                  <Pressable
                    key={sub.id}
                    style={[
                      styles.digitalQuickAccessItem,
                      { backgroundColor: theme.card },
                    ]}
                    onPress={() => handleDigitalCategoryPress(sub.id, sub.name)}
                  >
                    <View
                      style={[
                        styles.digitalQuickAccessIcon,
                        { backgroundColor: `${colors.peach}15` },
                      ]}
                    >
                      <Feather name={sub.icon} size={18} color={colors.peach} />
                    </View>
                    <Text
                      style={[
                        styles.digitalQuickAccessText,
                        { color: theme.text },
                      ]}
                    >
                      {sub.name}
                    </Text>
                  </Pressable>
                ))}
            </View>
          </View>
        </View>
      )}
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
          <View style={{ flexDirection: "row", gap: 10 }}>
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
        </View>

        {/* Main Content */}
        <View style={{ flex: 1 }}>
          <FlatList
            key={activeTab === "shop" ? "shop" : "digital"}
            data={activeTab === "shop" ? [] : [] /* data={activeTab === "shop" ? filteredProducts : []} */}
            renderItem={({ item }) => {
              if (activeTab === "shop") {
                return null;
                /*
                return (
                  <ProductCard
                    product={item}
                    navigation={navigation}
                    currencySymbol={userCurrency}
                    wishlist={wishlist}
                    toggleWishlist={toggleWishlist}
                  />
                );
                */
              } else {
                return (
                  <Pressable
                    style={[
                      styles.digitalProductCard,
                      { backgroundColor: theme.card },
                    ]}
                    onPress={() => {
                      console.log("Digital item pressed:", item.name);
                    }}
                  >
                    <View
                      style={[
                        styles.digitalProductIconContainer,
                        { backgroundColor: `${item.color}20` },
                      ]}
                    >
                      <Feather name={item.icon} size={32} color={item.color} />
                    </View>
                    <Text
                      style={[styles.digitalProductName, { color: theme.text }]}
                      numberOfLines={2}
                    >
                      {item.name}
                    </Text>
                    <Text
                      style={[
                        styles.digitalProductPrice,
                        { color: colors.peach },
                      ]}
                    >
                      {userCurrency}
                      {item.price.toFixed(2)}
                    </Text>
                  </Pressable>
                );
              }
            }}
            keyExtractor={(item) => item.id.toString()}
            numColumns={activeTab === "shop" ? 2 : 3}
            contentContainerStyle={
              activeTab === "shop"
                ? styles.productFeedGrid
                : styles.digitalProductFeedGrid
            }
            columnWrapperStyle={
              activeTab === "shop"
                ? styles.productFeedRow
                : styles.digitalProductFeedRow
            }
            showsVerticalScrollIndicator={false}
            ListHeaderComponent={ListHeaderComponent}
          />

          {/* Shuffle Loading Overlay */}
          {shuffling && activeTab === "shop" && (
            <View style={styles.shuffleLoaderOverlay}>
              <View
                style={[
                  styles.shuffleLoaderContainer,
                  { backgroundColor: theme.card },
                ]}
              >
                <Animated.View
                  style={{
                    transform: [
                      {
                        rotate: shuffleAnim.interpolate({
                          inputRange: [0, 1],
                          outputRange: ["0deg", "360deg"],
                        }),
                      },
                    ],
                  }}
                >
                  <Feather name="loader" size={32} color={colors.peach} />
                </Animated.View>
                <Text style={[styles.shuffleLoaderText, { color: theme.text }]}>
                  Shuffling products...
                </Text>
              </View>
            </View>
          )}
        </View>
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

      {/* Digital Category Popup */}
      <DigitalCategoryPopup
        showDigitalCategory={showDigitalCategory}
        setShowDigitalCategory={setShowDigitalCategory}
        selectedCategory={selectedCategory}
        categoryItems={digitalCategoryItems}
        categoryTitle={digitalCategoryTitle}
        navigation={navigation}
        currencySymbol={userCurrency}
      />

      {/* Reward Voucher Popup */}
      <RewardVoucherPopup
        showRewardVoucher={showRewardVoucher}
        setShowRewardVoucher={setShowRewardVoucher}
      />

      {/* Become Seller Popup */}
      <BecomeSellerPopup
        showBecomeSeller={showBecomeSeller}
        setShowBecomeSeller={setShowBecomeSeller}
        navigation={navigation}
      />
    </SafeAreaView>
  );
};

export default ShopScreen;
