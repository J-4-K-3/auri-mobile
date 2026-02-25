import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  Pressable,
  ScrollView,
  Modal,
  Alert,
  StyleSheet,
  Image,
  FlatList,
  Linking,
  Animated,
  Dimensions,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";
import { WebView } from "react-native-webview";
import * as Location from "expo-location";
import * as ImagePicker from "expo-image-picker";
import { useSelector } from "react-redux";
import { useAppTheme } from "../theme";
import { colors } from "../theme/tokens";
import { fetchUserById } from "../lib/usersApi";
import {
  APPWRITE_DATABASE_ID,
  COLLECTION_SHOP_ORDERS_ID,
  databases,
  IDs,
  Permission,
  Role,
} from "../lib/Appwrite";
import { fetchSellerById, fetchSellerByUserId } from "../lib/productsApi";

const { height: SCREEN_HEIGHT } = Dimensions.get("window");

// Generate tracking number
const generateTrackingNumber = () => {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `TRK-${timestamp}-${random}`;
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
  if (
    locationLower.includes("south africa") ||
    locationLower.includes("durban") ||
    locationLower.includes("cape town") ||
    locationLower.includes("johannesburg") ||
    locationLower.includes("pretoria")
  ) {
    return "ZAR";
  }
  if (locationLower.includes("nigeria") || locationLower.includes("lagos"))
    return "NGN";
  if (locationLower.includes("kenya") || locationLower.includes("nairobi"))
    return "KES";
  if (locationLower.includes("ghana") || locationLower.includes("accra"))
    return "GHS";
  if (locationLower.includes("egypt") || locationLower.includes("cairo"))
    return "EGP";
  if (
    locationLower.includes("united kingdom") ||
    locationLower.includes("england") ||
    locationLower.includes("uk")
  )
    return "GBP";
  if (
    locationLower.includes("europe") ||
    locationLower.includes("france") ||
    locationLower.includes("germany") ||
    locationLower.includes("spain") ||
    locationLower.includes("italy")
  )
    return "EUR";
  if (locationLower.includes("switzerland") || locationLower.includes("zurich"))
    return "CHF";
  if (
    locationLower.includes("united states") ||
    locationLower.includes("usa") ||
    locationLower.includes("new york") ||
    locationLower.includes("los angeles")
  )
    return "USD";
  if (
    locationLower.includes("canada") ||
    locationLower.includes("toronto") ||
    locationLower.includes("vancouver")
  )
    return "CAD";
  if (
    locationLower.includes("australia") ||
    locationLower.includes("sydney") ||
    locationLower.includes("melbourne")
  )
    return "AUD";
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
  if (locationLower.includes("uae") || locationLower.includes("dubai"))
    return "AED";
  if (
    locationLower.includes("saudi arabia") ||
    locationLower.includes("riyadh")
  )
    return "SAR";
  if (locationLower.includes("brazil") || locationLower.includes("sao paulo"))
    return "BRL";
  if (locationLower.includes("mexico") || locationLower.includes("mexico city"))
    return "MXN";
  return "USD";
};

// Get currency symbol from currency code
const getCurrencySymbol = (currencyCode) => {
  const currency = CURRENCIES.find((c) => c.code === currencyCode);
  return currency ? currency.symbol : "$";
};

export const DigitalView = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const theme = useAppTheme();
  const { product } = route.params || {};
  const auth = useSelector((state) => state.auth);

  const [quantity, setQuantity] = useState(1);
  const [showBottomSheet, setShowBottomSheet] = useState(false);
  const [userCurrency, setUserCurrency] = useState("$");
  const [purchasing, setPurchasing] = useState(false);

  // Payment flow states
  const [paymentStep, setPaymentStep] = useState("checkout"); // checkout, payment, confirmation
  const [seller, setSeller] = useState(null);
  const [loadingSeller, setLoadingSeller] = useState(false);
  const [paymentScreenshot, setPaymentScreenshot] = useState(null);
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [showWebView, setShowWebView] = useState(false);
  const [webViewUrl, setWebViewUrl] = useState("");

  // Animation refs
  const slideAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
  const contentFadeAnim = useRef(new Animated.Value(0)).current;

  // Get product color or use default gradient
  const productColor = product?.color || "#FF8A65";

  // Detect user currency based on location
  useEffect(() => {
    const detectCurrency = async () => {
      try {
        let currencyCode = "USD";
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
                const fullLocation = `${address.city || ""}, ${address.region || ""}, ${address.country || ""}`;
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

  // Animate bottom sheet
  const animateBottomSheet = (show) => {
    if (show) {
      Animated.parallel([
        Animated.spring(slideAnim, {
          toValue: 0,
          useNativeDriver: true,
          tension: 65,
          friction: 11,
        }),
        Animated.timing(contentFadeAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: SCREEN_HEIGHT,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.timing(contentFadeAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    }
  };

  // Reset animation when bottom sheet closes
  useEffect(() => {
    if (!showBottomSheet) {
      slideAnim.setValue(SCREEN_HEIGHT);
      contentFadeAnim.setValue(0);
    }
  }, [showBottomSheet]);

  const handleBackPress = () => {
    navigation.goBack();
  };

  const handleBuyNow = () => {
    setPaymentStep("checkout");
    setSeller(null);
    setPaymentScreenshot(null);
    setShowBottomSheet(true);
    setShowWebView(false);
    animateBottomSheet(true);

    if (product?.seller_id) {
      fetchSellerForPayment();
    }
  };

  const handleCloseBottomSheet = () => {
    animateBottomSheet(false);
    setTimeout(() => {
      setShowBottomSheet(false);
      setShowWebView(false);
    }, 250);
  };

  const handleQuantityChange = (change) => {
    const newQuantity = quantity + change;
    if (newQuantity >= 1) {
      setQuantity(newQuantity);
    }
  };

  const totalPrice = (product?.price || 0) * quantity;

  // Fetch seller data for payment
  const fetchSellerForPayment = async () => {
    if (!product?.seller_id) {
      return;
    }
    setLoadingSeller(true);
    try {
      console.log("Fetching seller with ID:", product.seller_id);
      let sellerDoc = await fetchSellerById(product.seller_id);
      if (!sellerDoc && product?.sellerUserId) {
        sellerDoc = await fetchSellerByUserId(product.sellerUserId);
      }
      if (sellerDoc) {
        console.log(
          "Seller found:",
          sellerDoc.name,
          "Payment method:",
          sellerDoc.payment_method,
        );
        setSeller(sellerDoc);
      } else {
        console.log("Seller not found by ID or userId");
      }
    } catch (error) {
      console.error("Error fetching seller:", error);
      setSeller(null);
    } finally {
      setLoadingSeller(false);
    }
  };

  // Proceed to payment step with animation
  const handleProceedToPayment = () => {
    Animated.timing(contentFadeAnim, {
      toValue: 0,
      duration: 150,
      useNativeDriver: true,
    }).start(() => {
      setPaymentStep("payment");
      Animated.timing(contentFadeAnim, {
        toValue: 1,
        duration: 150,
        useNativeDriver: true,
      }).start();
    });
  };

  // Go back to checkout with animation
  const handleBackToCheckout = () => {
    Animated.timing(contentFadeAnim, {
      toValue: 0,
      duration: 150,
      useNativeDriver: true,
    }).start(() => {
      setPaymentStep("checkout");
      setShowWebView(false);
      Animated.timing(contentFadeAnim, {
        toValue: 1,
        duration: 150,
        useNativeDriver: true,
      }).start();
    });
  };

  // Handle WebView payment
  const handlePayWithWebView = () => {
    if (seller?.payment_method) {
      setWebViewUrl(seller.payment_method);
      setShowWebView(true);
    }
    console.log("Opening WebView with URL:", seller?.payment_method);
  };

  // Handle WebView navigation state change
  const handleWebViewNavigationStateChange = (navState) => {
    // Check if payment was completed (you can customize this based on the payment URL)
    if (
      navState.url.includes("success") ||
      navState.url.includes("completed") ||
      navState.url.includes("thankyou")
    ) {
      setShowWebView(false);
      handleIPaid();
    }
  };

  // Handle "I Paid" - create order
  const handleIPaid = async () => {
    if (!auth?.userId) {
      Alert.alert("Sign In Required", "Please sign in to complete purchase.");
      return;
    }
    setSubmittingOrder(true);
    try {
      const orderNumber = "ORD-" + Date.now().toString(36).toUpperCase();
      const orderData = {
        orderId: IDs.unique(),
        order_number: orderNumber,
        userId: auth.userId,
        seller_id: product?.seller_id || null,
        productId: product.id,
        productName: product.name,
        productImage: product.images ? [product.images[0]] : [],
        items: [product.id],
        subtotal: totalPrice,
        tax: 0,
        shippingFee: 0,
        total_amount: totalPrice,
        currency: userCurrency,
        status: "processing",
        payment_status: "pending",
        shippingAddress: [],
        payment_method: seller?.payment_method || "manual",
        payout_info: seller?.payout_info || null,
        tracking_number: generateTrackingNumber(),
        receipt_id: paymentScreenshot || "",
        isDigital: true,
        deliveryMethod: "instant",
        type: "mini",
      };
      await databases.createDocument(
        APPWRITE_DATABASE_ID,
        COLLECTION_SHOP_ORDERS_ID,
        IDs.unique(),
        orderData,
        [
          Permission.read(Role.user(auth.userId)),
          Permission.update(Role.user(auth.userId)),
        ],
      );
      console.log("Order created:", orderData);
      Animated.timing(contentFadeAnim, {
        toValue: 0,
        duration: 150,
        useNativeDriver: true,
      }).start(() => {
        setPaymentStep("confirmation");
        Animated.timing(contentFadeAnim, {
          toValue: 1,
          duration: 150,
          useNativeDriver: true,
        }).start();
      });
    } catch (error) {
      console.error("Error creating order:", error);
      Alert.alert("Error", "Failed to create order. Please try again.");
    } finally {
      setSubmittingOrder(false);
    }
  };

  // Pick screenshot for payment verification
  const handlePickScreenshot = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        quality: 0.8,
      });
      if (!result.canceled && result.assets[0]) {
        setPaymentScreenshot(result.assets[0].uri);
      }
    } catch (error) {
      console.error("Error picking screenshot:", error);
    }
  };

  // Reset payment flow
  const resetPaymentFlow = () => {
    handleCloseBottomSheet();
  };

  return (
    <View style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        {/* Hero Section with Gradient */}
        <View style={[styles.heroSection, { backgroundColor: productColor }]}>
          <View style={styles.header}>
            <Pressable onPress={handleBackPress} style={styles.backButtonHero}>
              <Feather name="arrow-left" size={22} color={colors.white} />
            </Pressable>
            <View style={styles.headerActions}>
              <Pressable style={styles.shareButtonHero}>
                <Feather name="share-2" size={20} color={colors.white} />
              </Pressable>
            </View>
          </View>
          <View style={styles.heroContent}>
            <View
              style={[
                styles.productIconContainer,
                { backgroundColor: "rgba(255,255,255,0.2)" },
              ]}
            >
              <Feather
                name={product?.icon || "file"}
                size={56}
                color={colors.white}
              />
            </View>
            <View style={styles.digitalBadge}>
              <Feather name="zap" size={12} color={colors.white} />
              <Text style={styles.digitalBadgeText}>DIGITAL</Text>
            </View>
          </View>
        </View>

        {/* Product Info Section */}
        <View
          style={[styles.infoSection, { backgroundColor: theme.background }]}
        >
          <Text style={[styles.productTitle, { color: theme.text }]}>
            {product?.name || "Product"}
          </Text>
          <Text style={[styles.productDescription, { color: theme.subText }]}>
            {product?.description || "No description available"}
          </Text>
          <View style={styles.priceContainer}>
            <Text style={[styles.price, { color: productColor }]}>
              {userCurrency}
              {(product?.price || 0).toFixed(2)}
            </Text>
            <View
              style={[
                styles.instantDeliveryBadge,
                { backgroundColor: productColor + "20" },
              ]}
            >
              <Feather name="clock" size={12} color={productColor} />
              <Text
                style={[styles.instantDeliveryText, { color: productColor }]}
              >
                Instant Delivery
              </Text>
            </View>
          </View>
        </View>

        {/* Product Images Section */}
        <View style={[styles.productSection, { backgroundColor: theme.card }]}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>
            Product Images
          </Text>
          {product?.images && product.images.length > 0 ? (
            <View style={styles.productImagesSection}>
              <FlatList
                data={product.images}
                horizontal
                showsHorizontalScrollIndicator={false}
                keyExtractor={(item, index) => index.toString()}
                renderItem={({ item }) => (
                  <Image
                    source={{ uri: item }}
                    style={styles.productImage}
                    resizeMode="cover"
                  />
                )}
                contentContainerStyle={styles.imagesListContent}
              />
            </View>
          ) : (
            <View style={styles.noImagesContainer}>
              <Feather name="image" size={40} color={theme.subText} />
              <Text style={[styles.noImagesText, { color: theme.subText }]}>
                No images available
              </Text>
            </View>
          )}
        </View>

        {/* Product Code Section */}
        <View style={[styles.productSection, { backgroundColor: theme.card }]}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>
            Code / PIN
          </Text>
          {product?.product_code ? (
            <View style={styles.productCodeSection}>
              <View style={styles.productCodeRow}>
                <View
                  style={[
                    styles.featureIcon,
                    { backgroundColor: productColor + "20" },
                  ]}
                >
                  <Feather name="credit-card" size={18} color={productColor} />
                </View>
                <View style={styles.featureContent}>
                  <Text
                    style={[styles.productCodeText, { color: productColor }]}
                  >
                    **********************
                  </Text>
                  <Text style={[styles.featureDesc, { color: theme.subText }]}>
                    Code will be revealed after payment
                  </Text>
                </View>
              </View>
            </View>
          ) : (
            <View style={styles.noDataContainer}>
              <Feather name="credit-card" size={30} color={theme.subText} />
              <Text style={[styles.noDataText, { color: theme.subText }]}>
                No code available
              </Text>
            </View>
          )}
        </View>

        {/* How It Works Section */}
        <View
          style={[
            styles.howItWorksSection,
            { backgroundColor: theme.background },
          ]}
        >
          <Text style={[styles.sectionTitle, { color: theme.text }]}>
            How It Works
          </Text>
          <View style={styles.stepsContainer}>
            <View style={styles.stepItem}>
              <View
                style={[styles.stepNumber, { backgroundColor: productColor }]}
              >
                <Text style={styles.stepNumberText}>1</Text>
              </View>
              <Text style={[styles.stepTitle, { color: theme.text }]}>
                Purchase
              </Text>
              <Text style={[styles.stepDesc, { color: theme.subText }]}>
                Buy securely
              </Text>
            </View>
            <View style={styles.stepConnector}>
              <View
                style={[styles.stepLine, { backgroundColor: productColor }]}
              />
            </View>
            <View style={styles.stepItem}>
              <View
                style={[styles.stepNumber, { backgroundColor: productColor }]}
              >
                <Text style={styles.stepNumberText}>2</Text>
              </View>
              <Text style={[styles.stepTitle, { color: theme.text }]}>
                Receive
              </Text>
              <Text style={[styles.stepDesc, { color: theme.subText }]}>
                Get instantly
              </Text>
            </View>
            <View style={styles.stepConnector}>
              <View
                style={[styles.stepLine, { backgroundColor: productColor }]}
              />
            </View>
            <View style={styles.stepItem}>
              <View
                style={[styles.stepNumber, { backgroundColor: productColor }]}
              >
                <Text style={styles.stepNumberText}>3</Text>
              </View>
              <Text style={[styles.stepTitle, { color: theme.text }]}>
                Enjoy
              </Text>
              <Text style={[styles.stepDesc, { color: theme.subText }]}>
                Start using
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.bottomSpacing} />
      </ScrollView>

      {/* Fixed Bottom Buy Button */}
      <View style={[styles.bottomBar, { backgroundColor: theme.card }]}>
        <View style={styles.bottomBarContent}>
          <View>
            <Text style={[styles.bottomPriceLabel, { color: theme.subText }]}>
              Total
            </Text>
            <Text style={[styles.bottomPrice, { color: productColor }]}>
              {userCurrency}
              {totalPrice.toFixed(2)}
            </Text>
          </View>
          <Pressable
            style={[styles.buyButton, { backgroundColor: productColor }]}
            onPress={handleBuyNow}
          >
            <Feather name="shopping-bag" size={18} color={colors.white} />
            <Text style={styles.buyButtonText}>Buy Now</Text>
          </Pressable>
        </View>
      </View>

      {/* Bottom Sheet Modal with Animation */}
      <Modal
        visible={showBottomSheet}
        animationType="none"
        transparent
        onRequestClose={handleCloseBottomSheet}
      >
        <View style={styles.bottomSheetOverlay}>
          <Pressable
            style={styles.bottomSheetBackground}
            onPress={handleCloseBottomSheet}
          />
          <Animated.View
            style={[
              styles.bottomSheet,
              {
                backgroundColor: theme.card,
                transform: [{ translateY: slideAnim }],
              },
            ]}
          >
            <View style={styles.sheetHandle} />

            {/* WebView for Payment */}
            {showWebView ? (
              <View style={styles.webViewContainer}>
                <View style={styles.webViewHeader}>
                  <Pressable
                    onPress={() => setShowWebView(false)}
                    style={styles.webViewCloseButton}
                  >
                    <Feather name="arrow-left" size={20} color={theme.text} />
                    <Text
                      style={[styles.webViewCloseText, { color: theme.text }]}
                    >
                      Back
                    </Text>
                  </Pressable>
                  <Text style={[styles.webViewTitle, { color: theme.text }]}>
                    Payment
                  </Text>
                  <View style={{ width: 60 }} />
                </View>
                <WebView
                  source={{ uri: webViewUrl }}
                  style={styles.webView}
                  startInLoadingState={true}
                  onNavigationStateChange={handleWebViewNavigationStateChange}
                  javaScriptEnabled={true}
                  domStorageEnabled={true}
                />
              </View>
            ) : (
              <Animated.ScrollView
                style={[styles.sheetContent, { opacity: contentFadeAnim }]}
                showsVerticalScrollIndicator={false}
              >
                {/* Product Header */}
                <View style={styles.sheetProductHeader}>
                  <View
                    style={[
                      styles.sheetProductIcon,
                      { backgroundColor: productColor + "20" },
                    ]}
                  >
                    <Feather
                      name={product?.icon || "file"}
                      size={32}
                      color={productColor}
                    />
                  </View>
                  <View style={styles.sheetProductInfo}>
                    <Text
                      style={[styles.sheetProductName, { color: theme.text }]}
                      numberOfLines={2}
                    >
                      {product?.name}
                    </Text>
                    <Text
                      style={[
                        styles.sheetProductPrice,
                        { color: productColor },
                      ]}
                    >
                      {userCurrency}
                      {(product?.price || 0).toFixed(2)}
                    </Text>
                  </View>
                </View>

                {/* Digital Benefits */}
                <View
                  style={[
                    styles.sheetBenefitsCard,
                    { backgroundColor: theme.background },
                  ]}
                >
                  <Text style={{ color: theme.text, fontSize: 14 }}>
                    We recommend taking a screenshot of your payment for faster seller delivery
                  </Text>
                </View>

                {/* Quantity */}
                <View style={styles.sheetQuantitySection}>
                  <Text
                    style={[styles.sheetQuantityLabel, { color: theme.text }]}
                  >
                    Quantity
                  </Text>
                  <View style={styles.quantityContainer}>
                    <Pressable
                      onPress={() => handleQuantityChange(-1)}
                      style={[
                        styles.quantityButton,
                        { borderColor: theme.border },
                      ]}
                    >
                      <Feather name="minus" size={16} color={theme.text} />
                    </Pressable>
                    <Text style={[styles.quantityText, { color: theme.text }]}>
                      {quantity}
                    </Text>
                    <Pressable
                      onPress={() => handleQuantityChange(1)}
                      style={[
                        styles.quantityButton,
                        { borderColor: theme.border },
                      ]}
                    >
                      <Feather name="plus" size={16} color={theme.text} />
                    </Pressable>
                  </View>
                </View>

                {/* Total */}
                <View
                  style={[
                    styles.sheetTotalSection,
                    { backgroundColor: theme.background },
                  ]}
                >
                  <View style={styles.sheetTotalRow}>
                    <Text
                      style={[styles.sheetTotalLabel, { color: theme.subText }]}
                    >
                      Subtotal
                    </Text>
                    <Text
                      style={[styles.sheetTotalValue, { color: theme.text }]}
                    >
                      {userCurrency}
                      {totalPrice.toFixed(2)}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.sheetDivider,
                      { backgroundColor: theme.border },
                    ]}
                  />
                  <View style={styles.sheetTotalRow}>
                    <Text
                      style={[
                        styles.sheetGrandTotalLabel,
                        { color: theme.text },
                      ]}
                    >
                      Total
                    </Text>
                    <Text
                      style={[
                        styles.sheetGrandTotalValue,
                        { color: productColor },
                      ]}
                    >
                      {userCurrency}
                      {totalPrice.toFixed(2)}
                    </Text>
                  </View>
                </View>

                {/* STEP 1: Checkout - Pay Button */}
                {paymentStep === "checkout" && (
                  <>
                    <Pressable
                      style={[
                        styles.purchaseButton,
                        { backgroundColor: productColor },
                      ]}
                      onPress={handleProceedToPayment}
                      disabled={loadingSeller}
                    >
                      <Feather
                        name={loadingSeller ? "loader" : "credit-card"}
                        size={18}
                        color={colors.white}
                      />
                      <Text style={styles.purchaseButtonText}>
                        {loadingSeller
                          ? "Loading..."
                          : `Pay ${userCurrency}${totalPrice.toFixed(2)}`}
                      </Text>
                    </Pressable>
                    <View style={styles.securityNote}>
                      <Feather name="lock" size={14} color={theme.subText} />
                      <Text
                        style={[
                          styles.securityNoteText,
                          { color: theme.subText },
                        ]}
                      >
                        Secure payment
                      </Text>
                    </View>
                  </>
                )}

                {/* STEP 2: Payment */}
                {paymentStep === "payment" && (
                  <>
                    {/* QR Code Display */}
                    {seller?.payout_info ? (
                      <View
                        style={[
                          styles.paymentSection,
                          { backgroundColor: theme.background },
                        ]}
                      >
                        <Text
                          style={[
                            styles.sheetSectionTitle,
                            { color: productColor, marginBottom: 12 },
                          ]}
                        >
                          Scan to Pay
                        </Text>
                        <View
                          style={{ alignItems: "center", marginBottom: 16 }}
                        >
                          <Image
                            source={{ uri: seller.payout_info }}
                            style={{
                              width: 180,
                              height: 180,
                              borderRadius: 12,
                              borderWidth: 2,
                              borderColor: productColor,
                            }}
                            resizeMode="cover"
                          />
                          <Text
                            style={{
                              color: colors.success,
                              marginTop: 8,
                              fontSize: 12,
                            }}
                          >
                            ✓ QR Code ready
                          </Text>
                        </View>
                      </View>
                    ) : null}

                    {/* Payment Link Buttons */}
                    {seller?.payment_method ? (
                      <View
                        style={[
                          styles.paymentSection,
                          { backgroundColor: theme.background },
                        ]}
                      >

                        {/* Pay In-App Button (WebView) */}
                        <Pressable
                          onPress={handlePayWithWebView}
                          style={[
                            styles.paymentOptionButton,
                            { backgroundColor: productColor },
                          ]}
                        >
                          <Text
                            style={[
                              styles.paymentOptionButtonText,
                              { color: colors.white },
                            ]}
                          >
                            Pay Now
                          </Text>
                        </Pressable>

                        {/* Open in Browser Button 
                        <Pressable
                          onPress={() =>
                            Linking.openURL(seller.payment_method).catch(
                              () => {},
                            )
                          }
                          style={[
                            styles.paymentOptionButton,
                            {
                              backgroundColor: theme.background,
                              borderWidth: 1,
                              borderColor: productColor,
                            },
                          ]}
                        >
                          <Feather
                            name="external-link"
                            size={18}
                            color={productColor}
                          />
                          <Text
                            style={[
                              styles.paymentOptionButtonText,
                              { color: productColor },
                            ]}
                          >
                            Open in Browser
                          </Text>
                        </Pressable> */}
                      </View>
                    ) : (
                      <View
                        style={[
                          styles.paymentSection,
                          { backgroundColor: "rgba(255,100,100,0.1)" },
                        ]}
                      >
                        <Text
                          style={{
                            color: "#FF6464",
                            fontSize: 13,
                            textAlign: "center",
                          }}
                        >
                          ⚠️ No payment method configured
                        </Text>
                      </View>
                    )}

                    {/* Payment Proof */}
                    <View style={{ marginBottom: 16 }}>
                      <Text
                        style={[
                          styles.sheetSectionTitle,
                          { color: theme.text, marginBottom: 12 },
                        ]}
                      >
                        Payment Proof (Optional)
                      </Text>
                      {paymentScreenshot ? (
                        <View style={{ alignItems: "center" }}>
                          <Image
                            source={{ uri: paymentScreenshot }}
                            style={{
                              width: 150,
                              height: 150,
                              borderRadius: 12,
                              marginBottom: 8,
                            }}
                          />
                          <Pressable onPress={() => setPaymentScreenshot(null)}>
                            <Text style={{ color: "#FF6464", fontSize: 13 }}>
                              Remove
                            </Text>
                          </Pressable>
                        </View>
                      ) : (
                        <Pressable
                          onPress={handlePickScreenshot}
                          style={[
                            styles.screenshotButton,
                            { borderColor: theme.border },
                          ]}
                        >
                          <Feather
                            name="camera"
                            size={24}
                            color={theme.subText}
                          />
                          <Text style={{ color: theme.subText, marginTop: 8 }}>
                            Add Screenshot
                          </Text>
                        </Pressable>
                      )}
                    </View>

                    {/* I Paid Button */}
                    <Pressable
                      style={[
                        styles.purchaseButton,
                        { backgroundColor: colors.success },
                      ]}
                      onPress={handleIPaid}
                      disabled={submittingOrder}
                    >
                      <Feather
                        name={submittingOrder ? "loader" : "check-circle"}
                        size={18}
                        color={colors.white}
                      />
                      <Text style={styles.purchaseButtonText}>
                        {submittingOrder ? "Processing..." : "I Have Paid"}
                      </Text>
                    </Pressable>

                    {/* Back Button */}
                    <Pressable
                      onPress={handleBackToCheckout}
                      style={{ paddingVertical: 12, alignItems: "center" }}
                    >
                      <Text style={{ color: theme.subText, fontSize: 14 }}>
                        ‹ Back to details
                      </Text>
                    </Pressable>
                  </>
                )}

                {/* STEP 3: Confirmation */}
                {paymentStep === "confirmation" && (
                  <View style={{ alignItems: "center", paddingVertical: 20 }}>
                    <View
                      style={{
                        width: 80,
                        height: 80,
                        borderRadius: 40,
                        backgroundColor: colors.success + "20",
                        alignItems: "center",
                        justifyContent: "center",
                        marginBottom: 16,
                      }}
                    >
                      <Feather name="check" size={40} color={colors.success} />
                    </View>
                    <Text
                      style={[
                        styles.sheetSectionTitle,
                        { color: theme.text, marginBottom: 8 },
                      ]}
                    >
                      Order Placed! 🎉
                    </Text>
                    <Text
                      style={{
                        color: theme.subText,
                        textAlign: "center",
                        marginBottom: 20,
                      }}
                    >
                      Your order is being processed.
                    </Text>
                    <Pressable
                      style={[
                        styles.purchaseButton,
                        { backgroundColor: productColor, width: "100%" },
                      ]}
                      onPress={resetPaymentFlow}
                    >
                      <Text style={styles.purchaseButtonText}>Done</Text>
                    </Pressable>
                  </View>
                )}
              </Animated.ScrollView>
            )}
          </Animated.View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
  heroSection: {
    paddingTop: 50,
    paddingBottom: 40,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 30,
  },
  backButtonHero: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  headerActions: { flexDirection: "row", gap: 10 },
  shareButtonHero: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  heroContent: { alignItems: "center" },
  productIconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  digitalBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.2)",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 6,
  },
  digitalBadgeText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 1,
  },
  infoSection: {
    padding: 20,
  },
  productTitle: {
    fontSize: 24,
    fontWeight: "700",
    marginBottom: 8,
  },
  productDescription: {
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 16,
  },
  priceContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  price: {
    fontSize: 28,
    fontWeight: "800",
  },
  instantDeliveryBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 6,
  },
  instantDeliveryText: {
    fontSize: 12,
    fontWeight: "600",
  },
  productSection: {
    padding: 20,
    marginHorizontal: 16,
    borderRadius: 20,
    marginTop: 10,
  },
  noDataContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 30,
    gap: 10,
  },
  noDataText: {
    fontSize: 14,
    textAlign: "center",
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 20,
  },
  featureRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 14,
  },
  featureIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  featureContent: {
    flex: 1,
  },
  featureDesc: {
    fontSize: 13,
    lineHeight: 18,
  },
  howItWorksSection: {
    padding: 20,
    marginTop: 20,
  },
  stepsContainer: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginTop: 10,
  },
  stepItem: {
    flex: 1,
    alignItems: "center",
  },
  stepNumber: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  stepNumberText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: "700",
  },
  stepTitle: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 4,
    textAlign: "center",
  },
  stepDesc: {
    fontSize: 11,
    textAlign: "center",
    lineHeight: 16,
  },
  stepConnector: {
    width: 30,
    alignItems: "center",
    paddingTop: 15,
  },
  stepLine: {
    width: 30,
    height: 2,
    borderRadius: 1,
  },
  bottomSpacing: {
    height: 100,
  },
  bottomBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 10,
  },
  bottomBarContent: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  bottomPriceLabel: {
    fontSize: 12,
    marginBottom: 2,
  },
  bottomPrice: {
    fontSize: 22,
    fontWeight: "800",
  },
  buyButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 32,
    borderRadius: 16,
    gap: 10,
  },
  buyButtonText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: "700",
  },
  bottomSheetOverlay: {
    flex: 1,
    justifyContent: "flex-end",
  },
  bottomSheetBackground: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  bottomSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 12,
    paddingHorizontal: 20,
    height: SCREEN_HEIGHT * 0.85,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    backgroundColor: "rgba(255,255,255,0.3)",
    borderRadius: 2,
    alignSelf: "center",
    marginBottom: 20,
  },
  sheetContent: { paddingBottom: 30 },
  sheetProductHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
  },
  sheetProductIcon: {
    width: 64,
    height: 64,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
  },
  sheetProductInfo: {
    flex: 1,
  },
  sheetProductName: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 6,
  },
  sheetProductPrice: {
    fontSize: 20,
    fontWeight: "800",
  },
  sheetBenefitsCard: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
  },
  sheetBenefitItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 8,
  },
  sheetBenefitText: {
    fontSize: 14,
  },
  sheetSectionTitle: {
    fontSize: 16,
    fontWeight: "600",
  },
  sheetQuantitySection: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  sheetQuantityLabel: {
    fontSize: 16,
    fontWeight: "600",
  },
  quantityContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  quantityButton: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  quantityText: {
    fontSize: 18,
    fontWeight: "600",
    minWidth: 30,
    textAlign: "center",
  },
  sheetTotalSection: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
  },
  sheetTotalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  sheetTotalLabel: {
    fontSize: 14,
  },
  sheetTotalValue: {
    fontSize: 14,
    fontWeight: "600",
  },
  sheetDivider: {
    height: 1,
    marginVertical: 10,
  },
  sheetGrandTotalLabel: {
    fontSize: 16,
    fontWeight: "700",
  },
  sheetGrandTotalValue: {
    fontSize: 20,
    fontWeight: "800",
  },
  purchaseButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 16,
    borderRadius: 16,
    gap: 10,
    marginBottom: 16,
  },
  purchaseButtonText: {
    color: colors.white,
    fontSize: 17,
    fontWeight: "700",
  },
  securityNote: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginBottom: 16,
  },
  securityNoteText: {
    fontSize: 12,
  },
  paymentSection: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
  },
  paymentOptionButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 14,
    borderRadius: 12,
    gap: 10,
    marginBottom: 10,
  },
  paymentOptionButtonText: {
    fontSize: 15,
    fontWeight: "600",
  },
  screenshotButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 20,
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: "dashed",
    gap: 8,
  },
  productImagesSection: {
    marginBottom: 20,
  },
  noImagesContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 40,
    gap: 12,
  },
  noImagesText: {
    fontSize: 14,
    textAlign: "center",
  },
  imagesListContent: {
    gap: 10,
    paddingRight: 10,
  },
  productImage: {
    width: 200,
    height: 200,
    borderRadius: 12,
  },
  productCodeSection: {
    marginBottom: 16,
  },
  productCodeRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 14,
  },
  productCodeText: {
    fontSize: 16,
    fontWeight: "700",
    marginTop: 4,
    marginBottom: 4,
  },
  // WebView styles
  webViewContainer: {
    flex: 1,
  },
  webViewHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(0,0,0,0.1)",
  },
  webViewCloseButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  webViewCloseText: {
    fontSize: 14,
    fontWeight: "500",
  },
  webViewTitle: {
    fontSize: 16,
    fontWeight: "600",
  },
  webView: {
    flex: 1,
  },
});

export default DigitalView;
