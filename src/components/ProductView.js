import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  Pressable,
  ScrollView,
  Image,
  Modal,
  ImageBackground,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Location from "expo-location";
import { useSelector } from "react-redux";
import { useAppTheme } from "../theme";
import { Button } from "./Button";
import { colors, spacing, radii } from "../theme/tokens";
import { fetchUserById } from "../lib/usersApi";
import {
  APPWRITE_DATABASE_ID,
  COLLECTION_SHOP_ORDERS_ID,
  databases,
  IDs,
  Permission,
  Role,
} from "../lib/Appwrite";
import styles from "./ProductStyles";

// Color name to hex mapping for common colors
const COLOR_HEX_MAP = {
  // Red shades
  red: "#E53935",
  crimson: "#DC143C",
  maroon: "#800000",
  burgundy: "#800020",
  cherry: "#420303",
  firebrick: "#B22222",
  indianred: "#CD5C5C",
  lightcoral: "#F08080",
  salmon: "#FA8072",
  darksalmon: "#E9967A",
  lightsalmon: "#FFA07A",
  tomato: "#FF6347",
  coral: "#FF7F50",

  // Pink shades
  pink: "#E91E63",
  hotpink: "#FF69B4",
  deeppink: "#FF1493",
  lightpink: "#FFB6C1",
  palevioletred: "#DB7093",
  mediumvioletred: "#C71585",
  magenta: "#FF00FF",
  fuchsia: "#FF00FF",

  // Orange shades
  orange: "#FF9800",
  darkorange: "#FF8C00",
  coralorange: "#FF7F50",
  peach: "#FFCBA4",
  apricot: "#FBCEB1",
  papaya: "#FFEFD5",
  tangerine: "#FF9966",
  burntorange: "#CC5500",

  // Yellow/Beige
  yellow: "#FFEB3B",
  gold: "#FFD700",
  lemon: "#FFF44F",
  mustard: "#FFDB58",
  cream: "#FFFDD0",
  beige: "#F5F5DC",
  wheat: "#F5DEB3",
  cornsilk: "#FFF8DC",
  champagne: "#F7E7CE",
  sand: "#C2B280",

  // Green shades
  green: "#4CAF50",
  lime: "#CDDC39",
  forestgreen: "#228B22",
  darkgreen: "#006400",
  seagreen: "#2E8B57",
  olive: "#808000",
  teal: "#008080",
  mint: "#98FF98",
  mintgreen: "#3EB489",
  emerald: "#50C878",
  jade: "#00A86B",
  sage: "#9DC183",
  limegreen: "#32CD32",
  springgreen: "#00FF7F",
  mediumseagreen: "#3CB371",

  // Blue shades
  blue: "#2196F3",
  skyblue: "#87CEEB",
  lightblue: "#ADD8E6",
  royalblue: "#4169E1",
  navy: "#000080",
  darkblue: "#00008B",
  midnightblue: "#191970",
  cobalt: "#0047AB",
  azure: "#007FFF",
  cerulean: "#007BA7",
  indigo: "#4B0082",
  purple: "#9C27B0",
  violet: "#EE82EE",
  plum: "#DDA0DD",
  orchid: "#DA70D6",
  thistle: "#D8BFD8",
  lavendula: "#E6E6FA",
  lavender: "#E6E6FA",

  // Brown/Tan shades
  brown: "#795548",
  chocolate: "#D2691E",
  saddlebrown: "#8B4513",
  sienna: "#A0522D",
  sandybrown: "#F4A460",
  peru: "#CD853F",
  tan: "#D2B48C",
  khaki: "#F0E68C",
  burlywood: "#DEB887",
  wheatcolor: "#F5DEB3",
  mocca: "#704214",
  coffee: "#6F4E37",
  espresso: "#3C2415",
  caramel: "#AF6E4D",
  bronze: "#CD7F32",
  copper: "#B87333",

  // Neutral/Gray/White/Black
  black: "#000000",
  white: "#FFFFFF",
  gray: "#808080",
  grey: "#808080",
  silver: "#C0C0C0",
  charcoal: "#36454F",
  slate: "#708090",
  ash: "#B2BEB5",
  ivory: "#FFFFF0",
  offwhite: "#FAF9F6",
  eggshell: "#F0EAD6",
  linen: "#FAF0E6",
  marble: "#E5E4E2",

  // Multi/special
  rainbow: "#FF0000",
  gradient: "#667EEA",
  multicolor: "#FF6B6B",
  tiedye: "#9B59B6",
  pastel: "#FFB6C1",
  cream: "#FFFDD0",
  peach: "#FFCBA4",
};

// Generate a consistent hex color from a color name string
const getColorFromName = (colorName) => {
  if (!colorName || typeof colorName !== "string") return "#808080";

  const normalizedName = colorName.toLowerCase().trim();

  // Direct match
  if (COLOR_HEX_MAP[normalizedName]) {
    return COLOR_HEX_MAP[normalizedName];
  }

  // Check for partial matches
  for (const [key, value] of Object.entries(COLOR_HEX_MAP)) {
    if (normalizedName.includes(key) || key.includes(normalizedName)) {
      return value;
    }
  }

  // Generate a color based on the string hash for unknown colors
  let hash = 0;
  for (let i = 0; i < normalizedName.length; i++) {
    hash = normalizedName.charCodeAt(i) + ((hash << 5) - hash);
    hash = hash & hash;
  }

  const hue = Math.abs(hash % 360);
  return `hsl(${hue}, 70%, 50%)`;
};

// Parse comma-separated color string into an array of individual colors
const parseColors = (colorInput) => {
  if (!colorInput) return [];

  // If it's already an array
  if (Array.isArray(colorInput)) {
    return colorInput;
  }

  // If it's a comma-separated string, split and clean
  if (typeof colorInput === "string") {
    return colorInput
      .split(",")
      .map((color) => color.trim())
      .filter((color) => color.length > 0);
  }

  return [];
};

// Parse comma-separated size string into an array of individual sizes
const parseSizes = (sizeInput) => {
  if (!sizeInput) return [];

  // If it's already an array
  if (Array.isArray(sizeInput)) {
    return sizeInput;
  }

  // If it's a comma-separated string, split and clean
  if (typeof sizeInput === "string") {
    return sizeInput
      .split(",")
      .map((size) => size.trim())
      .filter((size) => size.length > 0);
  }

  return [];
};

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

export const ProductView = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const theme = useAppTheme();
  const { product } = route.params;
  const auth = useSelector((state) => state.auth);

  // Parse sizes from product.size (comma-separated string) - similar to colors
  const availableSizes = React.useMemo(() => {
    return parseSizes(product?.size);
  }, [product?.size]);

  // Initialize with first parsed size, default to "M" if no sizes available
  const [selectedSize, setSelectedSize] = useState(availableSizes[0] || "M");

  // Parse colors from product.color (comma-separated string) - NOT product.colors
  const availableColors = React.useMemo(() => {
    return parseColors(product?.color);
  }, [product?.color]);

  // Fix: Initialize with first parsed color, not the raw string "Pink, Pastel"
  const [selectedColor, setSelectedColor] = useState(
    availableColors[0] || null
  );

  // Image index state for image selection
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);

  const [quantity, setQuantity] = useState(1);
  const [showBottomSheet, setShowBottomSheet] = useState(false);

  // User currency state - detected based on user location
  const [userCurrency, setUserCurrency] = useState("$");

  // Detect user currency based on location
  useEffect(() => {
    const detectCurrency = async () => {
      try {
        let currencyCode = "USD";

        // First, try to get currency from user's profile address
        if (auth?.userId) {
          try {
            const user = await fetchUserById(auth.userId);
            if (user?.address) {
              currencyCode = getCurrencyFromLocation(user.address);
            }
          } catch (error) {
            console.log("Error fetching user profile:", error);
          }
        }

        // If no user profile or no address, use device location
        if (!currencyCode || currencyCode === "USD") {
          try {
            const { status } =
              await Location.requestForegroundPermissionsAsync();
            if (status === "granted") {
              const location = await Location.getCurrentPositionAsync({});
              const reverseGeocode = await Location.reverseGeocodeAsync({
                latitude: location.coords.latitude,
                longitude: location.coords.longitude,
              });

              if (reverseGeocode && reverseGeocode.length > 0) {
                const address = reverseGeocode[0];
                const fullLocation = `${address.city || ""}, ${
                  address.region || ""
                }, ${address.country || ""}`;
                currencyCode = getCurrencyFromLocation(fullLocation);
              }
            }
          } catch (error) {
            console.log("Error getting location:", error);
          }
        }

        const symbol = getCurrencySymbol(currencyCode);
        setUserCurrency(symbol);
      } catch (error) {
        console.log("Error detecting currency:", error);
        setUserCurrency("$");
      }
    };

    detectCurrency();
  }, [auth]);

  const handleBackPress = () => {
    navigation.goBack();
  };

  const handleAddToCart = () => {
    setShowBottomSheet(true);
  };

  const handleImageSelect = (index) => {
    setSelectedImageIndex(index);
  };

  const handleSizeSelect = (size) => {
    setSelectedSize(size);
  };

  const handleColorSelect = (color) => {
    setSelectedColor(color);
  };

  const handleQuantityChange = (change) => {
    const newQuantity = quantity + change;
    if (newQuantity >= 1) {
      setQuantity(newQuantity);
    }
  };

  // Calculate discounted price: original price is stored in product.price, discount_percent is the percentage off
  const originalPrice = product?.price || 0;
  const discountPercent = product?.discount_percent || 0;
  const discountedPrice = originalPrice * (1 - discountPercent / 100);
  const totalPrice = discountedPrice * quantity;

  return (
    <ImageBackground
      source={{ uri: product?.images?.[selectedImageIndex] }}
      style={styles.backgroundImage}
      resizeMode="cover"
    >
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.container}>
          {/* Header */}
          <View style={styles.header}>
            <Pressable onPress={handleBackPress} style={styles.backButton}>
              <Feather name="arrow-left" size={20} color={theme.text} />
            </Pressable>
            <Text style={[styles.headerTitle, { color: theme.text }]}>
              Product Details
            </Text>
            <Pressable style={styles.shareButton}>
              <Feather name="share-2" size={20} color={theme.text} />
            </Pressable>
          </View>

          {/* Image Previews */}
          <View style={styles.imagePreviews}>
            {product?.images?.map((image, index) => (
              <Pressable
                key={index}
                onPress={() => handleImageSelect(index)}
                style={[
                  styles.imagePreview,
                  selectedImageIndex === index && styles.selectedImagePreview,
                ]}
              >
                <Image
                  source={{ uri: image }}
                  style={styles.previewImage}
                  resizeMode="cover"
                />
              </Pressable>
            ))}
          </View>

          {/* Product Details */}
          <View style={styles.detailsContainer}>
            <View style={styles.bottomInfo}>
              <Text style={styles.productTitle} numberOfLines={2}>
                {product?.name}
              </Text>
              <View style={styles.priceRatingRow}>
                <Text style={styles.productPrice}>
                  {userCurrency}
                  {discountedPrice.toFixed(2)}
                </Text>
                <View style={styles.ratingContainer}>
                  <Feather name="star" size={16} color={colors.peach} />
                  <Text style={styles.ratingText}>
                    {product?.rating} ({product?.reviewsCount})
                  </Text>
                </View>
              </View>
            </View>

            {/* Add to Cart Button */}
            <Button
              onPress={handleAddToCart}
              variant="ghost"
              title="Add to cart"
              //style={[styles.addToCartButton, { backgroundColor: colors.peach }]}
            />
          </View>

          {/* Bottom Sheet Modal */}
          <Modal
            visible={showBottomSheet}
            animationType="slide"
            transparent={true}
            onRequestClose={() => setShowBottomSheet(false)}
          >
            <View style={styles.bottomSheetOverlay}>
              <Pressable
                style={styles.bottomSheetBackground}
                onPress={() => setShowBottomSheet(false)}
              />
              <View
                style={[styles.bottomSheet, { backgroundColor: theme.card }]}
              >
                {/* Handle */}
                <View style={styles.sheetHandle} />

                {/* Content */}
                <ScrollView
                  style={styles.sheetContent}
                  showsVerticalScrollIndicator={false}
                >
                  {/* Product Header */}
                  <View style={styles.productHeaderCard}>
                    <View style={styles.productImageContainer}>
                      <Image
                        source={{ uri: product?.images?.[0] }}
                        style={styles.sheetProductImage}
                        resizeMode="cover"
                      />
                      <View style={styles.badgeContainer}>
                        <View style={styles.badge}>
                          <Text style={styles.badgeText}>Best Seller</Text>
                        </View>
                      </View>
                    </View>
                    <View style={styles.productHeaderInfo}>
                      <View style={styles.brandRow}>
                        <Text style={[styles.brand, { color: theme.subText }]}>
                          {product?.brand}
                        </Text>
                        <View style={styles.ratingBadge}>
                          <Feather name="star" size={12} color={colors.white} />
                          <Text style={styles.ratingText}>
                            {product?.rating}
                          </Text>
                        </View>
                      </View>
                      <Text
                        style={[styles.sheetProductName, { color: theme.text }]}
                      >
                        {product?.name}
                      </Text>
                      <View style={styles.priceContainer}>
                        <Text
                          style={[
                            styles.sheetProductPrice,
                            { color: theme.text },
                          ]}
                        >
                          {userCurrency}
                          {discountedPrice.toFixed(2)}
                        </Text>
                        <Text
                          style={[
                            styles.originalPrice,
                            { color: theme.subText },
                          ]}
                        >
                          {userCurrency}
                          {originalPrice.toFixed(2)}
                        </Text>
                      </View>
                    </View>
                  </View>

                  {/* Description */}
                  <View style={styles.descriptionSection}>
                    <View style={styles.descriptionCard}>
                      <Text
                        style={[
                          styles.descriptionText,
                          { color: theme.subText },
                        ]}
                      >
                        {product?.description}
                      </Text>
                      <View style={styles.descriptionFeatures}>
                        <View style={styles.featureItem}>
                          <Feather
                            name="check-circle"
                            size={14}
                            color={colors.success}
                          />
                          <Text
                            style={[
                              styles.featureText,
                              { color: theme.subText },
                            ]}
                          >
                            {product?.material || "Premium Material"}
                          </Text>
                        </View>
                        <View style={styles.featureItem}>
                          <Feather
                            name="check-circle"
                            size={14}
                            color={colors.success}
                          />
                          <Text
                            style={[
                              styles.featureText,
                              { color: theme.subText },
                            ]}
                          >
                            {product?.in_stock ? "In Stock" : "Out of Stock"}
                          </Text>
                        </View>
                        <View style={styles.featureItem}>
                          <Feather
                            name="check-circle"
                            size={14}
                            color={colors.success}
                          />
                          <Text
                            style={[
                              styles.featureText,
                              { color: theme.subText },
                            ]}
                          >
                            {product?.category || "General"}
                          </Text>
                        </View>
                      </View>
                    </View>
                  </View>

                  {/* Size Selection */}
                  <View style={styles.sizeSection}>
                    <View style={styles.sizeHeader}>
                      <Text style={[styles.sizeTitle, { color: theme.text }]}>
                        Choose Size
                      </Text>
                    </View>
                    <View style={styles.sizeGridContainer}>
                      {availableSizes.map((size) => (
                        <Pressable
                          key={size}
                          onPress={() => handleSizeSelect(size)}
                          style={[
                            styles.sizeCard,
                            selectedSize === size && styles.selectedSizeCard,
                          ]}
                        >
                          <Text
                            style={[
                              styles.sizeCardText,
                              selectedSize === size &&
                                styles.selectedSizeCardText,
                            ]}
                          >
                            {size}
                          </Text>
                        </Pressable>
                      ))}
                    </View>
                  </View>

                  {/* Color Selection */}
                  <View style={styles.colorSection}>
                    <View style={styles.colorHeader}>
                      <Text style={[styles.colorTitle, { color: theme.text }]}>
                        Choose Color
                      </Text>
                    </View>
                    <View style={styles.colorGridContainer}>
                      {availableColors.map((color) => (
                        <Pressable
                          key={color}
                          onPress={() => handleColorSelect(color)}
                          style={[
                            styles.colorCard,
                            selectedColor === color && styles.selectedColorCard,
                          ]}
                        >
                          <View
                            style={[
                              styles.colorSwatch,
                              {
                                backgroundColor:
                                  getColorFromName(color) || "#808080",
                                borderWidth:
                                  color.toLowerCase() === "white" ? 1 : 0,
                                borderColor: "#ccc",
                              },
                              selectedColor === color &&
                                styles.selectedColorSwatch,
                            ]}
                          />
                          <Text
                            style={[
                              styles.colorCardText,
                              selectedColor === color &&
                                styles.selectedColorCardText,
                            ]}
                            numberOfLines={1}
                          >
                            {color}
                          </Text>
                        </Pressable>
                      ))}
                    </View>
                  </View>

                  {/* Quantity */}
                  <View style={styles.section}>
                    <Text style={[styles.sectionTitle, { color: theme.text }]}>
                      Quantity
                    </Text>
                    <View style={styles.quantityContainer}>
                      <Pressable
                        onPress={() => handleQuantityChange(-1)}
                        style={styles.quantityButton}
                      >
                        <Feather name="minus" size={16} color={theme.text} />
                      </Pressable>
                      <Text
                        style={[styles.quantityText, { color: theme.text }]}
                      >
                        {quantity}
                      </Text>
                      <Pressable
                        onPress={() => handleQuantityChange(1)}
                        style={styles.quantityButton}
                      >
                        <Feather name="plus" size={16} color={theme.text} />
                      </Pressable>
                    </View>
                  </View>

                  {/* Additional Info */}
                  <View style={styles.additionalInfoContainer}>
                    <View style={styles.infoCard}>
                      <Feather name="truck" size={20} color={colors.success} />
                      <Text
                        style={[styles.infoCardTitle, { color: theme.text }]}
                      >
                        {product?.free_shipping ? "Free" : "No"}
                      </Text>
                      <Text
                        style={[
                          styles.infoCardSubtitle,
                          { color: theme.subText },
                        ]}
                      >
                        Shipping
                      </Text>
                    </View>
                    <View style={styles.infoDivider} />
                    <View style={styles.infoCard}>
                      <Feather name="shield" size={20} color={colors.success} />
                      <Text
                        style={[styles.infoCardTitle, { color: theme.text }]}
                      >
                        {product?.warranty || "N/A"}
                      </Text>
                      <Text
                        style={[
                          styles.infoCardSubtitle,
                          { color: theme.subText },
                        ]}
                      >
                        Warranty
                      </Text>
                    </View>
                    <View style={styles.infoDivider} />
                    <View style={styles.infoCard}>
                      <Feather name="tag" size={20} color={colors.success} />
                      <Text
                        style={[styles.infoCardTitle, { color: theme.text }]}
                      >
                        {product?.discount_percent
                          ? `${product.discount_percent}% OFF`
                          : "No"}
                      </Text>
                      <Text
                        style={[
                          styles.infoCardSubtitle,
                          { color: theme.subText },
                        ]}
                      >
                        Discount
                      </Text>
                    </View>
                  </View>

                  {/* Total and Add to Cart */}
                  <View style={styles.totalSection}>
                    <View style={styles.totalRow}>
                      <Text style={[styles.totalLabel, { color: theme.text }]}>
                        Total:
                      </Text>
                      <Text
                        style={[styles.totalPrice, { color: colors.white }]}
                      >
                        {userCurrency}
                        {totalPrice.toFixed(2)}
                      </Text>
                    </View>
                    <Button
                      title="Add to cart"
                      onPress={async () => {
                        if (!auth?.userId) {
                          console.error("User not authenticated");
                          return;
                        }

                        try {
                          const orderData = {
                            orderId: IDs.unique(),
                            orderStage: "cart", // cart → paid → fulfilled → closed

                            // Ownership
                            userId: auth.userId,
                            seller_id: product.sellerId ?? null,

                            // Product snapshot (IMPORTANT: snapshot, not live product)
                            productId: product.id,
                            productName: product.name,
                            productImage: [product.images[0]],

                            // Cart-level item structure
                            items: [product.id],
                            /*items: [
                              {
                                productId: product.id,
                                name: product.name,
                                image: product.images[0],
                                size: selectedSize,
                                color: selectedColor,
                                quantity: quantity,
                                unitPrice: discountedPrice,
                                total: discountedPrice * quantity,
                              },
                            ],*/

                            // Pricing
                            subtotal: discountedPrice * quantity,
                            tax: 0,
                            shippingFee: 0,
                            total_amount: discountedPrice * quantity,
                            currency: userCurrency,

                            // Order state
                            status: "pending", // enum: pending | confirmed | shipped | delivered | cancelled
                            payment_status: "pending", // enum: pending | paid | failed | refunded

                            // These are intentionally EMPTY for cart stage
                            shippingAddress: [],
                            payment_method: "",
                            tracking_number: "",
                            receipt_id: "",
                          };

                          await databases.createDocument(
                            APPWRITE_DATABASE_ID,
                            COLLECTION_SHOP_ORDERS_ID,
                            IDs.unique(),
                            orderData,
                            [
                              Permission.read(Role.user(auth.userId)),
                              Permission.update(Role.user(auth.userId)),
                              Permission.delete(Role.user(auth.userId)),
                            ]
                          );

                          console.log("Added to cart:", orderData);
                          setShowBottomSheet(false);
                        } catch (error) {
                          console.error("Error adding to cart:", error);
                        }
                      }}
                      style={{ marginBottom: spacing.md }}
                    />
                  </View>
                </ScrollView>
              </View>
            </View>
          </Modal>
        </View>
      </SafeAreaView>
    </ImageBackground>
  );
};

export default ProductView;
