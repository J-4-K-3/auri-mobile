import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Image,
  FlatList,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { TabView, SceneMap, TabBar } from "react-native-tab-view";
import { Feather } from "@expo/vector-icons";
import { useSelector } from "react-redux";
import { useNavigation as useTabNavigation } from "@react-navigation/native";
import * as Location from "expo-location";
import { useAppTheme } from "../../theme";
import { spacing, colors, radii } from "../../theme/tokens";
import {
  APPWRITE_DATABASE_ID,
  COLLECTION_SHOP_WISHLIST_ID,
  COLLECTION_PRODUCTS_ID,
  COLLECTION_ORDERS_ID,
  databases,
  Query,
} from "../../lib/Appwrite";
import { fetchUserById } from "../../lib/usersApi";
import { DigitalItemRevealPopup } from "../../popup/ShopPopups";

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

// Get status color
const getStatusColor = (status) => {
  switch (status?.toLowerCase()) {
    case "pending":
      return colors.peach;
    case "processing":
      return "#FFA500";
    case "shipped":
      return "#4169E1";
    case "delivered":
      return "#32CD32";
    case "cancelled":
      return "#FF4444";
    default:
      return colors.subText;
  }
};

// Format date
const formatDate = (dateString) => {
  if (!dateString) return "N/A";
  const date = new Date(dateString);
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

// Function to check if item is digital/mini (instant delivery)
const isDigitalItem = (item) => {
  return item.isDigital === true || item.deliveryMethod === "instant" || item.type === "mini";
};

// Function to check if item needs shipping (physical items)
const needsShipping = (item) => {
  return !isDigitalItem(item);
};

// Function to fetch user's orders
const fetchUserOrders = async (userId) => {
  try {
    const response = await databases.listDocuments(
      APPWRITE_DATABASE_ID,
      COLLECTION_ORDERS_ID,
      [Query.equal("userId", userId)],
    );
    return response.documents;
  } catch (error) {
    console.error("Error fetching orders:", error);
    return [];
  }
};

// Function to fetch user's wishlist
const fetchUserWishlist = async (userId) => {
  try {
    const response = await databases.listDocuments(
      APPWRITE_DATABASE_ID,
      COLLECTION_SHOP_WISHLIST_ID,
      [Query.equal("userId", userId)],
    );

    if (response.documents.length > 0) {
      return response.documents[0];
    }
    return null;
  } catch (error) {
    console.error("Error fetching wishlist:", error);
    return null;
  }
};

// Function to fetch product details by IDs
const fetchProductsByIds = async (productIds) => {
  if (!productIds || productIds.length === 0) return [];

  try {
    // Fetch products in batches (Appwrite has limits on IN queries)
    const batchSize = 10;
    const allProducts = [];

    for (let i = 0; i < productIds.length; i += batchSize) {
      const batch = productIds.slice(i, i + batchSize);
      const response = await databases.listDocuments(
        APPWRITE_DATABASE_ID,
        COLLECTION_PRODUCTS_ID,
        [Query.equal("$id", batch)],
      );
      allProducts.push(...response.documents);
    }

    return allProducts;
  } catch (error) {
    console.error("Error fetching products:", error);
    return [];
  }
};

const WishlistRoute = () => {
  const theme = useAppTheme();
  const auth = useSelector((state) => state.auth);
  const [wishlistItems, setWishlistItems] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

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

  useEffect(() => {
    const loadWishlist = async () => {
      if (!auth?.userId) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const wishlistDoc = await fetchUserWishlist(auth.userId);

        if (wishlistDoc && wishlistDoc.items && wishlistDoc.items.length > 0) {
          const wishlistIds = wishlistDoc.items;
          const fetchedProducts = await fetchProductsByIds(wishlistIds);
          setProducts(fetchedProducts);
        } else {
          setProducts([]);
        }
      } catch (error) {
        console.error("Error loading wishlist:", error);
        setProducts([]);
      } finally {
        setLoading(false);
      }
    };

    loadWishlist();
  }, [auth?.userId]);

  const renderWishlistItem = ({ item }) => {
    // Calculate discounted price
    const originalPrice = item?.price || 0;
    const discountPercent = item?.discount_percent || 0;
    const discountedPrice = originalPrice * (1 - discountPercent / 100);

    return (
      <Pressable
        style={[
          styles.wishlistItem,
          { backgroundColor: theme.card, borderColor: theme.border },
        ]}
      >
        <Image
          source={{ uri: item.images?.[0] }}
          style={styles.wishlistItemImage}
        />
        <View style={styles.wishlistItemInfo}>
          <Text
            style={[styles.wishlistItemName, { color: theme.text }]}
            numberOfLines={2}
          >
            {item.name}
          </Text>
          <View style={styles.priceRow}>
            {discountPercent > 0 ? (
              <>
                <Text style={[styles.wishlistItemPrice, { color: theme.text }]}>
                  {userCurrency}
                  {discountedPrice.toFixed(2)}
                </Text>
                <Text style={[styles.originalPrice, { color: theme.subText }]}>
                  {userCurrency}
                  {originalPrice.toFixed(2)}
                </Text>
                <View style={styles.discountBadge}>
                  <Text style={styles.discountText}>
                    {discountPercent}% OFF
                  </Text>
                </View>
              </>
            ) : (
              <Text style={[styles.wishlistItemPrice, { color: theme.text }]}>
                {userCurrency}
                {originalPrice.toFixed(2)}
              </Text>
            )}
          </View>
        </View>
        <Pressable style={styles.removeButton}>
          <Feather name="shopping-cart" size={20} color={theme.text} />
        </Pressable>
        <Pressable style={styles.removeButton}>
          <Feather name="trash-2" size={20} color={colors.peach} />
        </Pressable>
      </Pressable>
    );
  };

  if (loading) {
    return (
      <View style={[styles.scene, styles.centerContent]}>
        <ActivityIndicator size="large" color={colors.peach} />
      </View>
    );
  }

  if (!auth?.userId) {
    return (
      <ScrollView style={styles.scene}>
        <View style={styles.centerContent}>
          <Feather name="user" size={48} color={theme.subText} />
          <Text
            style={[
              styles.placeholderText,
              { color: theme.subText, marginTop: spacing.md },
            ]}
          >
            Please log in to view your wishlist
          </Text>
        </View>
      </ScrollView>
    );
  }

  if (products.length === 0) {
    return (
      <ScrollView style={styles.scene}>
        <View style={styles.centerContent}>
          <Feather name="heart" size={48} color={theme.subText} />
          <Text
            style={[
              styles.placeholderText,
              { color: theme.subText, marginTop: spacing.md },
            ]}
          >
            Your wishlist is empty
          </Text>
          <Text style={[styles.subPlaceholderText, { color: theme.subText }]}>
            Add items from the shop to see them here
          </Text>
        </View>
      </ScrollView>
    );
  }

  return (
    <FlatList
      data={products}
      renderItem={renderWishlistItem}
      keyExtractor={(item) => item.$id}
      contentContainerStyle={styles.scene}
      showsVerticalScrollIndicator={false}
    />
  );
};

// OrdersTrackingRoute - NEW IMPLEMENTATION FOR PROCESSING ORDERS
const OrdersTrackingRoute = () => {
  const theme = useAppTheme();
  const auth = useSelector((state) => state.auth);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [userCurrency, setUserCurrency] = useState("$");
  const [showRevealPopup, setShowRevealPopup] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);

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

  // Fetch orders on mount
  useEffect(() => {
    const loadOrders = async () => {
      if (!auth?.userId) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const fetchedOrders = await fetchUserOrders(auth.userId);
        // we want orders that still need user attention:
        // - shop orders that are pending or processing
        // - digital orders that are pending (payment waiting confirmation)
        const filtered = fetchedOrders.filter((order) => {
          const digital = isDigitalItem(order);
          if (digital) {
            // ONLY show pending/processing in the list. Paid items are removed from tracking list "like before"
            return order.payment_status === "pending" ||
                   order.payment_status === "processing";
          } else {
            return (
              order.status === "pending" ||
              order.status === "processing"
            );
          }
        });
        setOrders(filtered);
      } catch (error) {
        console.error("Error loading orders:", error);
        setOrders([]);
      } finally {
        setLoading(false);
      }
    };

    loadOrders();
  }, [auth?.userId]);

  // Polling for order updates - auto show popup when payment_status becomes paid
  useEffect(() => {
    if (!auth?.userId) return;

    let isMounted = true;
    let pollInterval;

    const pollForUpdates = async () => {
      try {
        const fetchedOrders = await fetchUserOrders(auth.userId);
        if (!isMounted) return;

        // Check each updated order for payment_status = "paid"
        fetchedOrders.forEach((order) => {
          const isDigital = isDigitalItem(order);
          if (isDigital && order.payment_status === "paid") {
            // Check if this order is not already shown in popup
            if (!selectedOrder || selectedOrder.$id !== order.$id) {
              // Auto-show popup for newly paid digital orders
              setSelectedOrder(order);
              setShowRevealPopup(true);
            }
          }
        });

        // Update the orders list
        const filtered = fetchedOrders.filter((order) => {
          const digital = isDigitalItem(order);
          if (digital) {
            // ONLY show pending/processing in the list. Paid items are removed from tracking list "like before"
            return order.payment_status === "pending" ||
                   order.payment_status === "processing";
          } else {
            return (
              order.status === "pending" ||
              order.status === "processing"
            );
          }
        });
        setOrders(filtered);
      } catch (error) {
        console.error("Error polling for order updates:", error);
      }
    };

    // Poll every 2 seconds for order updates
    pollInterval = setInterval(pollForUpdates, 2000);

    return () => {
      isMounted = false;
      if (pollInterval) clearInterval(pollInterval);
    };
  }, [auth?.userId, selectedOrder]);

  // Get payment status color (covers digital statuses as well)
  const getPaymentStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case "pending":
        return colors.peach; // waiting
      case "processing":
        return "#FFA500"; // orange (rare on digital)
      case "paid":
        return "#32CD32"; // green
      case "failed":
        return "#FF4444"; // red
      case "refunded":
        return "#FF4444"; // treat same as failure
      default:
        return colors.subText;
    }
  };

  // Render order card
  const renderOrderItem = ({ item }) => {
    const isDigital =
      item.isDigital === true || item.deliveryMethod === "instant" ||
      item.type === "mini";

    // derive labels for status text
    const paymentStatus = item.payment_status || item.status || "pending";

    return (
      <View
        style={[
          styles.orderCard,
          { backgroundColor: theme.card, borderColor: theme.border },
        ]}
      >
        {/* Order Header */}
        <View style={styles.orderHeader}>
          <View>
            <Text style={[styles.orderPrice, { color: theme.text }]}>
            {userCurrency}
            {(item.totalPrice || item.total_amount || 0).toFixed(2)}
          </Text>
            <Text style={[styles.orderId, { color: theme.subText }]}>
              {item.order_number || item.$id?.substring(0, 8).toUpperCase()}
            </Text>
            <Text style={[styles.orderDate, { color: theme.subText }]}>
              {formatDate(item.$createdAt)}
            </Text>
          </View>
          <View style={styles.orderBadges}>
            {isDigital && (
              <View
                style={[styles.badge, { backgroundColor: "#9C27B0" + "20" }]}
              >
                <Text style={[styles.badgeText, { color: "#9C27B0" }]}>
                  📱 Digital
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* Product Info */}
        <View style={styles.orderProductRow}>
          <Image
            source={{ uri: item.productImage?.[0] || item.productImage }}
            style={styles.orderProductImage}
            resizeMode="cover"
          />
          <View style={styles.orderProductInfo}>
            <Text
              style={[styles.orderProductName, { color: theme.text }]}
              numberOfLines={2}
            >
              {item.productName || "Product"}
            </Text>
            <Text style={[styles.orderQuantity, { color: theme.subText }]}>
              Qty: {item.items?.length || 1}
            </Text>
          </View>
        </View>

        {/* Payment Status Section */}
        <View
          style={[
            styles.paymentStatusSection,
            { borderTopColor: theme.border },
          ]}
        >
          <View style={styles.statusRow}>
            <Text style={[styles.statusLabel, { color: theme.subText }]}>
              Payment Status:
            </Text>
            <View
              style={[
                styles.statusBadge,
                {
                  backgroundColor:
                    getPaymentStatusColor(item.payment_status) + "20",
                },
              ]}
            >
              <Text
                style={[
                  styles.statusBadgeText,
                  { color: getPaymentStatusColor(paymentStatus) },
                ]}
              >
                {paymentStatus === "processing"
                  ? "⏳ Processing"
                  : paymentStatus === "paid"
                    ? "✓ Paid"
                    : paymentStatus === "pending"
                    ? "⏳ Pending"
                    : paymentStatus === "failed"
                    ? "❌ Failed"
                    : paymentStatus === "refunded"
                    ? "↩️ Refunded"
                    : paymentStatus}
              </Text>
            </View>
          </View>

          <View style={styles.statusRow}>
            <Text style={[styles.statusLabel, { color: theme.subText }]}>
              Order Status:
            </Text>
            <View
              style={[
                styles.statusBadge,
                { backgroundColor: getStatusColor(item.status) + "20" },
              ]}
            >
              <Text
                style={[
                  styles.statusBadgeText,
                  { color: getStatusColor(item.status) },
                ]}
              >
                {item.status === "processing"
                  ? "⏳ Processing"
                  : item.status || "Pending"}
              </Text>
            </View>
          </View>

          {/* Tracking Number */}
          {item.tracking_number && (
            <View style={styles.statusRow}>
              <Text style={[styles.statusLabel, { color: theme.subText }]}>
                Tracking:
              </Text>
              <Text style={[styles.trackingNumber, { color: theme.text }]}>
                {item.tracking_number}
              </Text>
            </View>
          )}
        </View>

        {/* Instructions for Processing Orders */}
        {((isDigital && item.payment_status === "pending") || (!isDigital && item.status === "processing")) && (
          <View
            style={[
              styles.instructionBox,
              { backgroundColor: "#FFA500" + "15" },
            ]}
          >
            <Text style={[styles.instructionTitle, { color: "#FFA500" }]}>
              ⏳ Waiting for Confirmation
            </Text>
            <Text style={[styles.instructionText, { color: theme.subText }]}>
              Your payment is being verified by the seller. You'll receive your
              digital product once confirmed.
            </Text>
          </View>
        )}

        {/* View Digital Item Button - Show when payment is paid */}
        {isDigital && item.payment_status === "paid" && (
          <View style={[styles.successBox, { backgroundColor: "#32CD32" + "15" }]}>
            <View style={styles.successBoxContent}>
              <View style={styles.successIcon}>
                <Feather name="check-circle" size={20} color="#32CD32" />
              </View>
              <View style={styles.successText}>
                <Text style={[styles.successTitle, { color: "#32CD32" }]}>
                  ✓ Payment Confirmed
                </Text>
                <Text style={[styles.successDescription, { color: theme.subText }]}>
                  Your digital item is ready to reveal
                </Text>
              </View>
            </View>
            <Pressable
              style={[styles.revealButton, { backgroundColor: "#32CD32" }]}
              onPress={() => {
                setSelectedOrder(item);
                setShowRevealPopup(true);
              }}
            >
              <Feather name="unlock" size={16} color={colors.white} />
              <Text style={styles.revealButtonText}>Reveal Item</Text>
            </Pressable>
          </View>
        )}
      </View>
    );
  };

  if (loading) {
    return (
      <View style={[styles.scene, styles.centerContent]}>
        <ActivityIndicator size="large" color={colors.peach} />
      </View>
    );
  }

  if (!auth?.userId) {
    return (
      <ScrollView style={styles.scene}>
        <View style={styles.centerContent}>
          <Feather name="user" size={48} color={theme.subText} />
          <Text
            style={[
              styles.placeholderText,
              { color: theme.subText, marginTop: spacing.md },
            ]}
          >
            Please log in to view your orders
          </Text>
        </View>
      </ScrollView>
    );
  }

  if (orders.length === 0) {
    return (
      <ScrollView style={styles.scene}>
        <View style={styles.centerContent}>
          <Feather name="package" size={48} color={theme.subText} />
          <Text
            style={[
              styles.placeholderText,
              { color: theme.subText, marginTop: spacing.md },
            ]}
          >
            You don't have any orders
          </Text>
          <Text style={[styles.subPlaceholderText, { color: theme.subText }]}>
            Buy an item to see your orders here
          </Text>
        </View>
      </ScrollView>
    );
  }

  // split into digital vs physical containers
  const digitalOrders = orders.filter(isDigitalItem);
  const physicalOrders = orders.filter(needsShipping);

  return (
    <>
      <ScrollView style={styles.scene} contentContainerStyle={{ paddingBottom: spacing.lg }}>
        {digitalOrders.length > 0 && (
          <View style={styles.orderSection}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>Digital / Instant orders</Text>
            {digitalOrders.map((o) => (
              <React.Fragment key={o.$id || o.orderId}>
                {renderOrderItem({ item: o })}
              </React.Fragment>
            ))}
          </View>
        )}
        {physicalOrders.length > 0 && (
          <View style={styles.orderSection}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>Physical / Shippable orders</Text>
            {physicalOrders.map((o) => (
              <React.Fragment key={o.$id || o.orderId}>
                {renderOrderItem({ item: o })}
              </React.Fragment>
            ))}
          </View>
        )}
      </ScrollView>
      <DigitalItemRevealPopup
        showReveal={showRevealPopup}
        setShowReveal={setShowRevealPopup}
        order={selectedOrder}
      />
    </>
  );
};

const HistoryRoute = () => {
  const theme = useAppTheme();
  return (
    <ScrollView style={styles.scene}>
      <Text style={[styles.placeholderText, { color: theme.text }]}>
        Purchase history will appear here
      </Text>
    </ScrollView>
  );
};

const CartRoute = () => {
  // Get navigation using hook since TabView/SceneMap doesn't pass navigation prop
  const navigation = useTabNavigation();
  const theme = useAppTheme();
  const auth = useSelector((state) => state.auth);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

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

  // Fetch orders on mount - ONLY physical items that need shipping
  useEffect(() => {
    const loadOrders = async () => {
      if (!auth?.userId) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const fetchedOrders = await fetchUserOrders(auth.userId);
        // Filter for physical items only (items that need shipping/address)
        const physicalOrders = fetchedOrders.filter(needsShipping);
        setOrders(physicalOrders);
      } catch (error) {
        console.error("Error loading orders:", error);
        setOrders([]);
      } finally {
        setLoading(false);
      }
    };

    loadOrders();
  }, [auth?.userId]);

  // Render order card
  const renderOrderItem = ({ item }) => {
    const handlePress = () => {
      navigation.navigate("CartOrder", {
        orderId: item.orderId,
        orderDocumentId: item.$id,
      });
    };

    const isDigital = isDigitalItem(item);

    return (
      <Pressable
        style={[
          styles.beautifulOrderCard,
          { backgroundColor: theme.card, borderColor: theme.border },
        ]}
        onPress={handlePress}
      >
        {/* Product Image */}
        <Image
          source={{ uri: item.productImage?.[0] || item.productImage }}
          style={styles.orderProductImage}
          resizeMode="cover"
        />
        
        {/* Order Info */}
        <View style={styles.orderInfo}>
          <View style={styles.orderInfoHeader}>
            <Text
              style={[styles.orderProductName, { color: theme.text }]}
              numberOfLines={2}
            >
              {item.productName || "Product"}
            </Text>
            {isDigital && (
              <View style={[styles.deliveryBadge, { backgroundColor: "#9C27B0" + "20" }]}>
                <Feather name="zap" size={10} color="#9C27B0" />
                <Text style={[styles.deliveryBadgeText, { color: "#9C27B0" }]}>Digital</Text>
              </View>
            )}
          </View>
          
          <View style={styles.orderDetailsRow}>
            <Text style={[styles.orderQuantity, { color: theme.subText }]}>
              Qty: {item.items?.length || 1}
            </Text>
            <Text style={[styles.orderDate, { color: theme.subText }]}>
              {formatDate(item.$createdAt)}
            </Text>
          </View>
          
          <View style={styles.orderFooter}>
            <Text style={[styles.orderPrice, { color: theme.text }]}>
              {userCurrency}{(item.totalPrice || item.total_amount || 0).toFixed(2)}
            </Text>
            <View
              style={[
                styles.orderStatusBadge,
                { backgroundColor: getStatusColor(item.status) + "20" },
              ]}
            >
              <Text
                style={[
                  styles.orderStatusText,
                  { color: getStatusColor(item.status) },
                ]}
              >
                {item.status || "Pending"}
              </Text>
            </View>
          </View>
        </View>
        
        <Feather name="chevron-right" size={20} color={theme.subText} />
      </Pressable>
    );
  };

  if (loading) {
    return (
      <View style={[styles.scene, styles.centerContent]}>
        <ActivityIndicator size="large" color={colors.peach} />
      </View>
    );
  }

  if (!auth?.userId) {
    return (
      <ScrollView style={styles.scene}>
        <View style={styles.centerContent}>
          <Feather name="shopping-cart" size={48} color={theme.subText} />
          <Text
            style={[
              styles.placeholderText,
              { color: theme.subText, marginTop: spacing.md },
            ]}
          >
            Please log in to view your orders
          </Text>
        </View>
      </ScrollView>
    );
  }

  if (orders.length === 0) {
    return (
      <ScrollView style={styles.scene}>
        <View style={styles.centerContent}>
          <View style={[styles.emptyIconContainer]}>
            <Feather name="shopping-cart" size={40} color={theme.subText} />
          </View>
          <Text
            style={[
              styles.placeholderText,
              { color: theme.subText, marginTop: spacing.md },
            ]}
          >
            Your is cart is empty
          </Text>
          <Text style={[styles.subPlaceholderText, { color: theme.subText }]}>
            Items that you add to cart will appear here
          </Text>
        </View>
      </ScrollView>
    );
  }

  return (
    <FlatList
      data={orders}
      renderItem={renderOrderItem}
      keyExtractor={(item) => item.$id}
      contentContainerStyle={styles.scene}
      showsVerticalScrollIndicator={false}
    />
  );
};

const ReceiptsRoute = () => {
  const theme = useAppTheme();
  return (
    <ScrollView style={styles.scene}>
      <Text style={[styles.placeholderText, { color: theme.text }]}>
        Receipts will appear here
      </Text>
    </ScrollView>
  );
};

const renderScene = SceneMap({
  cart: CartRoute,
  wishlist: WishlistRoute,
  ordersTracking: OrdersTrackingRoute,
  history: HistoryRoute,
  receipts: ReceiptsRoute,
});

export const AccountScreen = ({ navigation }) => {
  const theme = useAppTheme();
  const [index, setIndex] = React.useState(0);
  const [routes] = React.useState([
    { key: "cart", title: "Cart" },
    { key: "wishlist", title: "Wishlist" },
    { key: "ordersTracking", title: "Orders" },
    { key: "history", title: "History" },
    { key: "receipts", title: "Receipts" },
  ]);

  const renderTabBar = (props) => (
    <TabBar
      {...props}
      indicatorStyle={{ backgroundColor: colors.peach }}
      style={{ backgroundColor: theme.background }}
      labelStyle={{ color: theme.text, fontSize: 14 }}
      activeColor={theme.text}
      inactiveColor={theme.text}
      scrollEnabled={true}
    />
  );

  const handleBackPress = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    }
  };

  return (
    <SafeAreaView
      edges={["top", "left", "right"]}
      style={{ flex: 1, backgroundColor: theme.background }}
    >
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
        <Text style={[styles.headerTitle, { color: theme.text }]}>
          Store Center
        </Text>
        <View style={styles.headerSpacer} />
      </View>
      <TabView
        navigationState={{ index, routes }}
        renderScene={renderScene}
        onIndexChange={setIndex}
        renderTabBar={renderTabBar}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  scene: {
    flex: 1,
    padding: spacing.lg,
  },
  centerContent: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  placeholderText: {
    textAlign: "center",
    marginTop: spacing.xl,
    fontSize: 16,
  },
  subPlaceholderText: {
    textAlign: "center",
    marginTop: spacing.sm,
    fontSize: 14,
  },
  wishlistItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: spacing.sm,
    borderRadius: radii.chip,
    borderWidth: 1,
    marginBottom: spacing.md,
  },
  wishlistItemImage: {
    width: 80,
    height: 80,
    borderRadius: radii.chip,
    resizeMode: "cover",
  },
  wishlistItemInfo: {
    flex: 1,
    marginLeft: spacing.md,
  },
  wishlistItemName: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: spacing.xs,
  },
  wishlistItemPrice: {
    fontSize: 16,
    fontWeight: "700",
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
  },
  originalPrice: {
    fontSize: 14,
    textDecorationLine: "line-through",
    marginLeft: spacing.sm,
  },
  discountBadge: {
    backgroundColor: colors.peach,
    paddingHorizontal: spacing.xs,
    paddingVertical: 2,
    borderRadius: radii.chip,
    marginLeft: spacing.sm,
  },
  discountText: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.white,
  },
  removeButton: {
    padding: spacing.sm,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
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
  // Order card styles for CartRoute
  orderCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: spacing.sm,
    borderRadius: radii.chip,
    borderWidth: 1,
    marginBottom: spacing.md,
  },
  beautifulOrderCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: spacing.md,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: spacing.md,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  orderInfoHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 4,
  },
  deliveryBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    gap: 4,
  },
  deliveryBadgeText: {
    fontSize: 10,
    fontWeight: "600",
  },
  orderDetailsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  orderFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  emptyIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.md,
  },
  orderProductImage: {
    width: 60,
    height: 60,
    borderRadius: radii.chip,
    resizeMode: "cover",
  },
  orderInfo: {
    flex: 1,
    marginLeft: spacing.md,
  },
  orderProductName: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: spacing.xs,
  },
  orderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.xs,
  },
  orderPrice: {
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 10
  },
  orderStatusBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radii.chip,
  },
  orderStatusText: {
    fontSize: 12,
    fontWeight: "600",
    textTransform: "capitalize",
  },
  orderDate: {
    fontSize: 12,
  },
  // NEW STYLES for OrdersTrackingRoute
  orderHeader: {
    flexDirection: "column",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 12,
    gap: 10
  },
  orderId: {
    fontSize: 12,
    fontWeight: "600",
  },
  orderBadges: {
    flexDirection: "row",
    gap: 6,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: "600",
  },
  orderProductRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  orderProductInfo: {
    flex: 1,
    marginLeft: spacing.md,
  },
  orderQuantity: {
    fontSize: 12,
    marginTop: 4,
  },
  orderSection: {
    marginBottom: spacing.lg,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    marginBottom: spacing.sm,
  },
  paymentStatusSection: {
    borderTopWidth: 1,
    paddingTop: 12,
    marginBottom: 12,
  },
  statusRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  statusLabel: {
    fontSize: 13,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  statusBadgeText: {
    fontSize: 12,
    fontWeight: "600",
  },
  trackingNumber: {
    fontSize: 13,
    fontWeight: "500",
  },
  instructionBox: {
    padding: 12,
    borderRadius: 8,
    marginTop: 8,
  },
  instructionTitle: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 6,
  },
  instructionText: {
    fontSize: 12,
    lineHeight: 18,
  },
  successBox: {
    borderRadius: radii.card,
    padding: spacing.md,
    marginTop: spacing.md,
    borderWidth: 1,
    borderColor: "#32CD32" + "40",
  },
  successBoxContent: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: spacing.md,
  },
  successIcon: {
    marginRight: spacing.md,
  },
  successText: {
    flex: 1,
  },
  successTitle: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 4,
  },
  successDescription: {
    fontSize: 12,
  },
  revealButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radii.button,
    gap: spacing.xs,
  },
  revealButtonText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: "600",
  },
});

export default AccountScreen;
