import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  ActivityIndicator,
  Alert,
  TouchableOpacity,
  TextInput,
  Modal,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather, Ionicons } from "@expo/vector-icons";
import { useSelector } from "react-redux";
import { useAppTheme } from "../../theme";
import { spacing, colors, radii, shadows } from "../../theme/tokens";
import { Button } from "../../components/Button";
import { fetchUserById } from "../../lib/usersApi";
import {
  APPWRITE_DATABASE_ID,
  COLLECTION_ORDERS_ID,
  COLLECTION_ORDER_RESULT_ID,
  databases,
} from "../../lib/Appwrite";

// Payment method options with premium styling
const PAYMENT_METHODS = [
  {
    id: "gcash",
    name: "GCash",
    uri: 'https://th.bing.com/th/id/OIP.rL_QkyaEfKgyIBpGTEgq9QAAAA?w=187&h=187&c=7&r=0&o=7&dpr=1.5&pid=1.7&rm=3',
    description: "Quick & easy mobile payment",
  },
  {
    id: "paypal",
    name: "PayPal",
    uri: 'https://th.bing.com/th/id/OIP.FtLN4CiwV6jwnXMfIDGS2QHaHa?w=177&h=180&c=7&r=0&o=7&dpr=1.5&pid=1.7&rm=3',
    description: "Secure online payments",
  },
  {
    id: "card",
    name: "Credit / Debit Card",
    uri: 'https://th.bing.com/th/id/OIP.E6olZ2NeGRb1qmT0uLTp5AHaHa?w=179&h=180&c=7&r=0&o=7&dpr=1.5&pid=1.7&rm=3',
    description: "Visa, Mastercard, Amex",
  },
  {
    id: "cash",
    name: "Cash on Delivery",
    uri: 'https://th.bing.com/th/id/OIP.A2e7RjxKydaExeMJMgUhJAHaHa?w=202&h=202&c=7&r=0&o=7&dpr=1.5&pid=1.7&rm=3',
    description: "Pay when you receive",
  },
];

// Get currency symbol
const getCurrencySymbol = (currencyCode) => {
  const symbols = {
    ZAR: "R",
    USD: "$",
    EUR: "€",
    GBP: "£",
    NGN: "₦",
    KES: "KSh",
    GHS: "₵",
    EGP: "E£",
    CHF: "CHF",
    CAD: "C$",
    AUD: "A$",
    JPY: "¥",
    CNY: "¥",
    INR: "₹",
    KRW: "₩",
    IDR: "Rp",
    SGD: "S$",
    AED: "د.إ",
    SAR: "﷼",
    BRL: "R$",
    MXN: "$",
    PHP: "₱",
  };
  return symbols[currencyCode] || "$";
};

// Format order ID for display
const formatOrderId = (orderId) => {
  if (!orderId) return "—";
  return orderId.length > 12
    ? `${orderId.substring(0, 8)}...${orderId.substring(orderId.length - 4)}`
    : orderId;
};

export const CartOrderScreen = ({ route, navigation }) => {
  const theme = useAppTheme();
  const auth = useSelector((state) => state.auth);

  // Get order document ID from route params
  const { orderId, orderDocumentId } = route.params || {};

  // State for order data
  const [order, setOrder] = useState(null);
  const [loadingOrder, setLoadingOrder] = useState(true);
  const [orderError, setOrderError] = useState(null);

  // State for user data
  const [userAddress, setUserAddress] = useState("");
  const [userName, setUserName] = useState("");
  const [userPhone, setUserPhone] = useState("");

  // State for checkout
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState("gcash");
  const [isProcessing, setIsProcessing] = useState(false);
  const [showPaymentPopup, setShowPaymentPopup] = useState(false);

  // New state for additional features
  const [quantity, setQuantity] = useState(order?.quantity || 1);
  const [selectedShipping, setSelectedShipping] = useState("standard");
  const [voucherCode, setVoucherCode] = useState("");
  const [giftCardCode, setGiftCardCode] = useState("");
  const [deliveryInstructions, setDeliveryInstructions] = useState("");
  const [tipAmount, setTipAmount] = useState(0);

  // Fetch order data directly from backend
  useEffect(() => {
    const fetchOrder = async () => {
      if (!orderDocumentId) {
        setOrderError("No order document ID provided");
        setLoadingOrder(false);
        return;
      }

      try {
        setLoadingOrder(true);
        const orderDoc = await databases.getDocument(
          APPWRITE_DATABASE_ID,
          COLLECTION_ORDERS_ID,
          orderDocumentId
        );
        setOrder(orderDoc);
      } catch (error) {
        console.error("Error fetching order:", error);
        setOrderError(error.message || "Failed to load order");
      } finally {
        setLoadingOrder(false);
      }
    };

    fetchOrder();
  }, [orderDocumentId]);

  // Fetch user address
  useEffect(() => {
    const fetchUserData = async () => {
      if (!auth.userId) return;

      try {
        const user = await fetchUserById(auth.userId);
        if (user) {
          setUserAddress(user.address || "");
          setUserName(user.name || "");
          setUserPhone(user.phone || "");
        }
      } catch (err) {
        console.error("Error fetching user:", err);
      }
    };

    fetchUserData();
  }, [auth.userId]);

  const handleBackPress = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    }
  };

  const handleSelectPaymentMethod = (methodId) => {
    setSelectedPaymentMethod(methodId);
  };

  const handleCheckout = async () => {
    if (!userAddress?.trim()) {
      Alert.alert(
        "Missing Address",
        "Please add a shipping address in your profile before checking out.",
        [
          {
            text: "Go to Profile",
            onPress: () => navigation.navigate("Account"),
          },
        ]
      );
      return;
    }

    // Show payment popup instead of processing directly
    setShowPaymentPopup(true);
  };

  const handlePaymentDone = async () => {
    setIsProcessing(true);
    setShowPaymentPopup(false);

    try {
      // Generate order number
      const orderNumber = `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;

      // Prepare order data for ORDER_RESULT_ID collection
      const orderData = {
        orderId: order?.orderId || orderId || orderNumber,
        orderNumber: orderNumber,
        userId: auth.userId,
        sellerId: order?.sellerId || "", // Need to get this from product data
        productId: order?.productId || "",
        productName: order?.productName || "",
        productImage: Array.isArray(order?.productImage) ? order.productImage : [order?.productImage].filter(Boolean),
        unitPrice: Math.round(discountedPrice * 100), // Convert to cents/integer
        currency: order?.currency || "USD",
        quantity: quantity,
        subtotal: Math.round(subtotal * 100), // Convert to cents/integer
        shippingFee: Math.round(shippingFee * 100), // Convert to cents/integer
        tax: Math.round(tax * 100), // Convert to cents/integer
        tip: Math.round(tip * 100), // Convert to cents/integer
        total: Math.round(total * 100), // Convert to cents/integer
        shippingMethod: selectedShipping,
        shippingAddress: userAddress,
        deliveryInstructions: deliveryInstructions,
        paymentMethod: selectedPaymentMethod,
        paymentType: selectedPaymentMethod,
        paymentStatus: "confirmed", // Since user clicked "Payment Done"
        status: "confirmed", // Order is confirmed after payment
      };

      // Send to ORDER_RESULT_ID collection
      await databases.createDocument(
        APPWRITE_DATABASE_ID,
        COLLECTION_ORDER_RESULT_ID,
        "unique()", // Let Appwrite generate the ID
        orderData
      );

      // Show success message
      Alert.alert(
        "Order Confirmed!",
        `Your order #${orderNumber} has been placed successfully!\n\nWe'll send a confirmation to your email.`,
        [
          {
            text: "View Orders",
            onPress: () => navigation.navigate("Orders"),
          },
          {
            text: "Continue Shopping",
            onPress: () => navigation.goBack(),
          },
        ]
      );
    } catch (error) {
      console.error("Error creating order:", error);
      Alert.alert(
        "Order Failed",
        "There was an error processing your order. Please try again.",
        [{ text: "OK" }]
      );
    } finally {
      setIsProcessing(false);
    }
  };

  // Calculate totals from order data
  const currencySymbol = getCurrencySymbol(order?.currency);
  const originalPrice = order?.price || order?.subtotal || 0;
  const discountPercent = order?.discount_percent || 0;
  const discountAmount = originalPrice * (discountPercent / 100);
  const discountedPrice = originalPrice - discountAmount;
  const subtotal = discountedPrice * quantity;
  const shippingFee = selectedShipping === "express" ? 7 : 0; // Standard is free, Express is $7
  const tax = 0; // No tax as requested
  const tip = parseFloat(tipAmount) || 0;
  const total = subtotal + shippingFee + tax + tip;

  // Loading state
  if (loadingOrder) {
    return (
      <SafeAreaView
        edges={["top", "left", "right"]}
        style={[styles.container, { backgroundColor: theme.background }]}
      >
        <View style={styles.header}>
          <TouchableOpacity
            onPress={handleBackPress}
            style={styles.backButton}
            hitSlop={8}
          >
            <Ionicons name="arrow-back" size={24} color={theme.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.text }]}>
            Checkout
          </Text>
          <View style={styles.headerSpacer} />
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.peach} />
          <Text style={[styles.loadingText, { color: theme.subText }]}>
            Loading order...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  // Error state
  if (orderError || !order) {
    return (
      <SafeAreaView
        edges={["top", "left", "right"]}
        style={[styles.container, { backgroundColor: theme.background }]}
      >
        <View style={styles.header}>
          <TouchableOpacity
            onPress={handleBackPress}
            style={styles.backButton}
            hitSlop={8}
          >
            <Ionicons name="arrow-back" size={24} color={theme.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.text }]}>
            Checkout
          </Text>
          <View style={styles.headerSpacer} />
        </View>
        <View style={styles.loadingContainer}>
          <Ionicons name="alert-circle" size={48} color={colors.peach} />
          <Text
            style={[
              styles.loadingText,
              { color: theme.subText, marginTop: spacing.md },
            ]}
          >
            {orderError || "Order not found"}
          </Text>
          <Button
            title="Go Back"
            onPress={() => navigation.goBack()}
            style={{ marginTop: spacing.lg }}
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      edges={["top", "left", "right"]}
      style={[styles.container, { backgroundColor: theme.background }]}
    >
      {/* Premium Header */}
      <View style={[styles.header, { borderBottomColor: colors.slate700 }]}>
        <TouchableOpacity
          onPress={handleBackPress}
          style={styles.backButton}
          hitSlop={8}
        >
          <Ionicons name="arrow-back" size={24} color={theme.text} />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={[styles.headerTitle, { color: theme.text }]}>
            Checkout
          </Text>
          <Text style={[styles.headerSubtitle, { color: theme.subText }]}>
            Order #{formatOrderId(order?.orderId || orderId)}
          </Text>
        </View>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Order Status Badge */}
        <View
          style={[
            styles.statusBadge,
            { backgroundColor: colors.success + "20" },
          ]}
        >
          <View
            style={[styles.statusDot, { backgroundColor: colors.success }]}
          />
          <Text style={[styles.statusText, { color: colors.success }]}>
            {order?.status === "pending"
              ? "Pending Payment"
              : order?.status || "Processing"}
          </Text>
        </View>

        {/* Product Card - Premium Design */}
        <View style={[styles.productCard, { backgroundColor: theme.card }]}>
          <View style={styles.productHeader}>
            <Text style={[styles.sectionLabel, { color: theme.subText }]}>
              PRODUCT
            </Text>
            <Text style={[styles.productId, { color: theme.subText }]}>
              ID: {formatOrderId(order?.productId)}
            </Text>
          </View>

          <View style={styles.productContent}>
            <Image
              source={{ uri: order?.productImage?.[0] || order?.productImage }}
              style={styles.productImage}
              resizeMode="cover"
            />
            <View style={styles.productDetails}>
              <Text
                style={[styles.productName, { color: theme.text }]}
                numberOfLines={2}
              >
                {order?.productName || "Product Name"}
              </Text>

              {/* Order Details Row */}
              <View style={styles.orderMetaRow}>
                <View
                  style={[
                    styles.metaBadge,
                    { backgroundColor: theme.background },
                  ]}
                >
                  <Text style={[styles.metaText, { color: theme.subText }]}>
                    {quantity} item(s)
                  </Text>
                </View>
                {order?.orderStage && (
                  <View
                    style={[
                      styles.metaBadge,
                      { backgroundColor: colors.peach + "20" },
                    ]}
                  >
                    <Text style={[styles.metaText, { color: colors.peach }]}>
                      {order.orderStage}
                    </Text>
                  </View>
                )}
              </View>

              {/* Price Display */}
              <View style={styles.priceContainer}>
                <Text style={[styles.productPrice, { color: colors.peach }]}>
                  {currencySymbol}
                  {discountedPrice.toFixed(2)}
                </Text>
                {discountAmount > 0 && (
                  <Text
                    style={[styles.originalPrice, { color: theme.subText }]}
                  >
                    {currencySymbol}
                    {originalPrice.toFixed(2)}
                  </Text>
                )}
              </View>
            </View>
          </View>

          {/* Item Summary */}
          <View style={[styles.itemSummary, { borderTopColor: theme.border }]}>
            <View style={styles.summaryItem}>
              <Text style={[styles.summaryItemLabel, { color: theme.subText }]}>
                Subtotal
              </Text>
              <Text style={[styles.summaryItemValue, { color: theme.text }]}>
                {currencySymbol}
                {subtotal.toFixed(2)}
              </Text>
            </View>
          </View>
        </View>

        {/* Quantity Section */}
        <View style={[styles.section, { backgroundColor: theme.card }]}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionIconContainer}>
              <Ionicons
                name="add-circle-outline"
                size={20}
                color={colors.peach}
              />
            </View>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              Quantity
            </Text>
          </View>
          <View style={styles.quantityContainer}>
            <TouchableOpacity
              onPress={() => setQuantity(Math.max(1, quantity - 1))}
              style={styles.quantityButton}
            >
              <Feather name="minus" size={16} color={theme.text} />
            </TouchableOpacity>
            <Text style={[styles.quantityText, { color: theme.text }]}>
              {quantity}
            </Text>
            <TouchableOpacity
              onPress={() => setQuantity(quantity + 1)}
              style={styles.quantityButton}
            >
              <Feather name="plus" size={16} color={theme.text} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Shipping Address Section */}
        <View style={[styles.section, { backgroundColor: theme.card }]}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionIconContainer}>
              <Ionicons
                name="location-outline"
                size={20}
                color={colors.peach}
              />
            </View>
            <View style={styles.sectionTitleRow}>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>
                Shipping Address
              </Text>
              <TouchableOpacity
                style={styles.editButton}
                onPress={() =>
                  Alert.alert(
                    "Edit Address",
                    "Please update your address in profile settings."
                  )
                }
              >
                <Feather name="edit-2" size={14} color={colors.peach} />
                <Text style={[styles.editButtonText, { color: colors.peach }]}>
                  Edit
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {userAddress ? (
            <View style={styles.addressContent}>
              <View style={styles.addressAvatar}>
                <Text style={styles.addressAvatarText}>
                  {userName?.charAt(0) || "U"}
                </Text>
              </View>
              <View style={styles.addressInfo}>
                <Text style={[styles.addressName, { color: theme.text }]}>
                  {userName || "Customer"}
                </Text>
                <Text style={[styles.addressPhone, { color: theme.subText }]}>
                  {userPhone}
                </Text>
                <Text
                  style={[styles.addressText, { color: theme.text }]}
                  numberOfLines={3}
                >
                  {userAddress}
                </Text>
              </View>
            </View>
          ) : (
            <TouchableOpacity
              style={[
                styles.emptyAddress,
                { backgroundColor: theme.background },
              ]}
              onPress={() =>
                Alert.alert(
                  "Add Address",
                  "Please add your shipping address in profile settings."
                )
              }
            >
              <View style={styles.emptyAddressContent}>
                <View
                  style={[
                    styles.emptyIcon,
                    { backgroundColor: theme.background },
                  ]}
                >
                  <Ionicons name="add" size={24} color={colors.peach} />
                </View>
                <View>
                  <Text style={[styles.emptyTitle, { color: theme.text }]}>
                    Add Shipping Address
                  </Text>
                  <Text
                    style={[styles.emptySubtitle, { color: theme.subText }]}
                  >
                    Required for delivery
                  </Text>
                </View>
              </View>
              <Ionicons
                name="chevron-forward"
                size={20}
                color={theme.subText}
              />
            </TouchableOpacity>
          )}
        </View>

        {/* Shipping Options */}
        <View style={[styles.section, { backgroundColor: theme.card }]}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionIconContainer}>
              <Ionicons name="airplane-outline" size={20} color={colors.peach} />
            </View>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              Shipping Options
            </Text>
          </View>
          <View style={styles.shippingOptions}>
            <TouchableOpacity
              style={[
                styles.shippingOption,
                {
                  backgroundColor:
                    selectedShipping === "standard"
                      ? colors.peach + "12"
                      : theme.background,
                  borderColor:
                    selectedShipping === "standard"
                      ? colors.peach
                      : theme.border,
                },
              ]}
              onPress={() => setSelectedShipping("standard")}
              activeOpacity={0.7}
            >
              <View style={styles.shippingLeft}>
                <View>
                  <Text
                    style={[
                      styles.shippingName,
                      {
                        color:
                          selectedShipping === "standard"
                            ? colors.peach
                            : theme.text,
                      },
                    ]}
                  >
                    Standard Shipping
                  </Text>
                  <Text
                    style={[
                      styles.shippingDescription,
                      { color: theme.subText },
                    ]}
                  >
                    3-5 business days
                  </Text>
                </View>
              </View>
              <Text
                style={[
                  styles.shippingPrice,
                  {
                    color:
                      selectedShipping === "standard"
                        ? colors.peach
                        : theme.text,
                  },
                ]}
              >
                Free
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.shippingOption,
                {
                  backgroundColor:
                    selectedShipping === "express"
                      ? colors.peach + "12"
                      : theme.background,
                  borderColor:
                    selectedShipping === "express"
                      ? colors.peach
                      : theme.border,
                },
              ]}
              onPress={() => setSelectedShipping("express")}
              activeOpacity={0.7}
            >
              <View style={styles.shippingLeft}>
                <View>
                  <Text
                    style={[
                      styles.shippingName,
                      {
                        color:
                          selectedShipping === "express"
                            ? colors.peach
                            : theme.text,
                      },
                    ]}
                  >
                    Express Shipping
                  </Text>
                  <Text
                    style={[
                      styles.shippingDescription,
                      { color: theme.subText },
                    ]}
                  >
                    1-2 business days
                  </Text>
                </View>
              </View>
              <Text
                style={[
                  styles.shippingPrice,
                  {
                    color:
                      selectedShipping === "express"
                        ? colors.peach
                        : theme.text,
                  },
                ]}
              >
                {currencySymbol}7.00
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Delivery Instructions */}
        <View style={[styles.section, { backgroundColor: theme.card }]}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionIconContainer}>
              <Ionicons
                name="document-text-outline"
                size={20}
                color={colors.peach}
              />
            </View>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              Delivery Instructions
            </Text>
          </View>
          <TextInput
            style={[
              styles.textInput,
              {
                backgroundColor: theme.background,
                color: theme.text,
                borderColor: theme.border,
              },
            ]}
            placeholder="Add delivery notes (e.g., leave at door, ring bell twice)"
            placeholderTextColor={theme.subText}
            value={deliveryInstructions}
            onChangeText={setDeliveryInstructions}
            multiline
            numberOfLines={3}
          />
        </View>

        {/* Arrival Date */}
        <View style={[styles.section, { backgroundColor: theme.card }]}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionIconContainer}>
              <Ionicons
                name="calendar-outline"
                size={20}
                color={colors.peach}
              />
            </View>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              Estimated Arrival
            </Text>
          </View>
          <View style={styles.estimatedArrivalContainer}>
            <Ionicons name="time-outline" size={20} color={colors.peach} />
            <Text style={[styles.estimatedArrivalText, { color: theme.text }]}>
              3 - 4 days arrival
            </Text>
          </View>
        </View>
        <View style={[styles.section, { backgroundColor: theme.card }]}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionIconContainer}>
              <Ionicons name="card-outline" size={20} color={colors.peach} />
            </View>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              Payment Method
            </Text>
          </View>

          <View style={styles.paymentMethods}>
            {PAYMENT_METHODS.map((method) => {
              const isSelected = selectedPaymentMethod === method.id;
              return (
                <TouchableOpacity
                  key={method.id}
                  style={[
                    styles.paymentOption,
                    {
                      backgroundColor: isSelected
                        ? colors.peach + "12"
                        : theme.background,
                      borderColor: isSelected ? colors.peach : theme.border,
                    },
                  ]}
                  onPress={() => handleSelectPaymentMethod(method.id)}
                  activeOpacity={0.7}
                >
                  <View style={styles.paymentLeft}>
                    <Image
                      source={method.icon}
                      style={[
                        styles.paymentIcon,
                        isSelected && styles.paymentIconSelected,
                      ]}
                      resizeMode="contain"
                    />
                    <View>
                      <Text
                        style={[
                          styles.paymentName,
                          { color: isSelected ? colors.peach : theme.text },
                        ]}
                      >
                        {method.name}
                      </Text>
                      <Text
                        style={[
                          styles.paymentDescription,
                          { color: theme.subText },
                        ]}
                      >
                        {method.description}
                      </Text>
                    </View>
                  </View>
                  <View
                    style={[
                      styles.radioCircle,
                      {
                        borderColor: isSelected ? colors.peach : theme.subText,
                      },
                    ]}
                  >
                    {isSelected && (
                      <View
                        style={[
                          styles.radioDot,
                          { backgroundColor: colors.peach },
                        ]}
                      />
                    )}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Voucher Code */}
        <View style={[styles.section, { backgroundColor: theme.card }]}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionIconContainer}>
              <Ionicons
                name="pricetag-outline"
                size={20}
                color={colors.peach}
              />
            </View>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              Voucher Code
            </Text>
          </View>
          <TextInput
            style={[
              styles.textInput,
              {
                backgroundColor: theme.background,
                color: theme.text,
                borderColor: theme.border,
              },
            ]}
            placeholder="Enter voucher code (optional)"
            placeholderTextColor={theme.subText}
            value={voucherCode}
            onChangeText={setVoucherCode}
            autoCapitalize="characters"
          />
        </View>

        {/* Gift Card */}
        <View style={[styles.section, { backgroundColor: theme.card }]}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionIconContainer}>
              <Ionicons name="gift-outline" size={20} color={colors.peach} />
            </View>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              Gift Card
            </Text>
          </View>
          <TextInput
            style={[
              styles.textInput,
              {
                backgroundColor: theme.background,
                color: theme.text,
                borderColor: theme.border,
              },
            ]}
            placeholder="Enter gift card code (optional)"
            placeholderTextColor={theme.subText}
            value={giftCardCode}
            onChangeText={setGiftCardCode}
            autoCapitalize="characters"
          />
        </View>

        {/* Tip for Delivery Driver */}
        <View style={[styles.section, { backgroundColor: theme.card }]}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionIconContainer}>
              <Ionicons name="heart-outline" size={20} color={colors.peach} />
            </View>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              Tip for Delivery Driver
            </Text>
          </View>
          <TextInput
            style={[
              styles.textInput,
              {
                backgroundColor: theme.background,
                color: theme.text,
                borderColor: theme.border,
              },
            ]}
            placeholder="Enter tip amount (optional)"
            placeholderTextColor={theme.subText}
            value={tipAmount}
            onChangeText={setTipAmount}
            keyboardType="numeric"
          />
        </View>

        {/* Circle Request */}
        <View style={[styles.section, { backgroundColor: theme.card }]}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionIconContainer}>
              <Ionicons name="people-outline" size={20} color={colors.peach} />
            </View>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              Circle Request
            </Text>
          </View>
          <View style={styles.circleRequestContainer}>
            <Text style={[styles.circleRequestText, { color: theme.subText }]}>
              Borrow or ask for small payment help from your friends and family
            </Text>
            <Text style={[styles.comingSoonText, { color: theme.subText }]}>
              Coming Soon
            </Text>
          </View>
        </View>

        {/* Order Summary - Detailed */}
        <View style={[styles.section, { backgroundColor: theme.card }]}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionIconContainer}>
              <Ionicons name="receipt-outline" size={20} color={colors.peach} />
            </View>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              Order Summary
            </Text>
          </View>

          <View style={styles.orderSummaryContent}>
            {/* Subtotal */}
            <View style={styles.summaryRow}>
              <Text style={[styles.summaryLabel, { color: theme.subText }]}>
                Subtotal ({quantity} item{quantity > 1 ? "s" : ""})
              </Text>
              <Text style={[styles.summaryValue, { color: theme.text }]}>
                {currencySymbol}
                {subtotal.toFixed(2)}
              </Text>
            </View>

            {/* Discount */}
            {discountAmount > 0 && (
              <View style={styles.summaryRow}>
                <View style={styles.labelWithIcon}>
                  <Feather name="tag" size={14} color={colors.success} />
                  <Text style={[styles.summaryLabel, { color: theme.subText }]}>
                    Discount ({discountPercent}%)
                  </Text>
                </View>
                <Text style={[styles.summaryValue, { color: colors.success }]}>
                  -{currencySymbol}
                  {discountAmount.toFixed(2)}
                </Text>
              </View>
            )}

            {/* Shipping */}
            <View style={styles.summaryRow}>
              <View style={styles.labelWithIcon}>
                <Feather name="truck" size={14} color={theme.subText} />
                <Text style={[styles.summaryLabel, { color: theme.subText }]}>
                  Shipping ({selectedShipping})
                </Text>
              </View>
              <Text style={[styles.summaryValue, { color: theme.text }]}>
                {currencySymbol}
                {shippingFee.toFixed(2)}
              </Text>
            </View>

            {/* Tax */}
            <View style={styles.summaryRow}>
              <Text style={[styles.summaryLabel, { color: theme.subText }]}>
                Tax
              </Text>
              <Text style={[styles.summaryValue, { color: colors.success }]}>
                {currencySymbol}
                {tax.toFixed(2)}
              </Text>
            </View>

            {/* Tip */}
            {tip > 0 && (
              <View style={styles.summaryRow}>
                <View style={styles.labelWithIcon}>
                  <Feather name="heart" size={14} color={colors.peach} />
                  <Text style={[styles.summaryLabel, { color: theme.subText }]}>
                    Tip for Driver
                  </Text>
                </View>
                <Text style={[styles.summaryValue, { color: colors.peach }]}>
                  {currencySymbol}
                  {tip.toFixed(2)}
                </Text>
              </View>
            )}

            {/* Divider */}
            <View style={[styles.divider, { backgroundColor: theme.border }]} />

            {/* Total */}
            <View style={styles.totalRow}>
              <View>
                <Text style={[styles.totalLabel, { color: theme.text }]}>
                  Total
                </Text>
                <Text style={[styles.totalNote, { color: theme.subText }]}>
                  Includes all fees
                </Text>
              </View>
              <Text style={[styles.totalValue, { color: colors.peach }]}>
                {currencySymbol}
                {total.toFixed(2)}
              </Text>
            </View>
          </View>
        </View>

        {/* Trust Indicators */}
        <View style={styles.trustSection}>
          <View style={styles.trustItem}>
            <Ionicons
              name="shield-checkmark-outline"
              size={16}
              color={colors.success}
            />
            <Text style={[styles.trustText, { color: theme.subText }]}>
              Secure checkout
            </Text>
          </View>
          <View style={styles.trustItem}>
            <Ionicons name="refresh-outline" size={16} color={colors.success} />
            <Text style={[styles.trustText, { color: theme.subText }]}>
              30-day returns
            </Text>
          </View>
          <View style={styles.trustItem}>
            <Ionicons name="headset-outline" size={16} color={colors.success} />
            <Text style={[styles.trustText, { color: theme.subText }]}>
              24/7 support
            </Text>
          </View>
        </View>

        {/* Bottom padding for fixed button */}
        <View style={styles.bottomPadding} />
      </ScrollView>

      {/* Fixed Bottom Button - Premium */}
      <View
        style={[
          styles.bottomBar,
          { backgroundColor: theme.card, borderTopColor: colors.slate700 },
        ]}
      >
        <View style={styles.bottomBarContent}>
          <View style={styles.bottomTotal}>
            <Text style={[styles.bottomTotalLabel, { color: theme.subText }]}>
              Total
            </Text>
            <Text style={[styles.bottomTotalValue, { color: colors.peach }]}>
              {currencySymbol}
              {total.toFixed(2)}
            </Text>
          </View>
          <Button
            title={isProcessing ? "Processing..." : "Complete Purchase"}
            onPress={handleCheckout}
            loading={isProcessing}
            disabled={!userAddress?.trim() || isProcessing}
            style={styles.checkoutButton}
          />
        </View>
      </View>

      {/* Payment Confirmation Popup */}
      <Modal
        visible={showPaymentPopup}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowPaymentPopup(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.card }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>
                Complete Your Payment
              </Text>
              <TouchableOpacity
                onPress={() => setShowPaymentPopup(false)}
                style={styles.modalCloseButton}
              >
                <Ionicons name="close" size={24} color={theme.subText} />
              </TouchableOpacity>
            </View>

            <View style={styles.modalBody}>
              <View style={styles.paymentIconContainer}>
                <Ionicons name="card-outline" size={48} color={colors.peach} />
              </View>

              <Text style={[styles.modalMessage, { color: theme.text }]}>
                Please complete your payment externally or through the payment method selected above.
              </Text>

              <Text style={[styles.modalSubMessage, { color: theme.subText }]}>
                Once you have completed the payment, click the button below to confirm your order.
              </Text>

              <View style={styles.orderSummaryPreview}>
                <Text style={[styles.previewTitle, { color: theme.text }]}>
                  Order Summary
                </Text>
                <View style={styles.previewRow}>
                  <Text style={[styles.previewLabel, { color: theme.subText }]}>
                    Total Amount:
                  </Text>
                  <Text style={[styles.previewValue, { color: colors.peach }]}>
                    {currencySymbol}{total.toFixed(2)}
                  </Text>
                </View>
                <View style={styles.previewRow}>
                  <Text style={[styles.previewLabel, { color: theme.subText }]}>
                    Payment Method:
                  </Text>
                  <Text style={[styles.previewValue, { color: theme.text }]}>
                    {PAYMENT_METHODS.find(m => m.id === selectedPaymentMethod)?.name || selectedPaymentMethod}
                  </Text>
                </View>
              </View>
            </View>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={[styles.cancelButton, { borderColor: theme.border }]}
                onPress={() => setShowPaymentPopup(false)}
              >
                <Text style={[styles.cancelButtonText, { color: theme.text }]}>
                  Cancel
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.paymentDoneButton, { backgroundColor: colors.success }]}
                onPress={handlePaymentDone}
                disabled={isProcessing}
              >
                {isProcessing ? (
                  <ActivityIndicator size="small" color="white" />
                ) : (
                  <Text style={styles.paymentDoneButtonText}>
                    Payment Done
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

// Static styles - no theme references here
const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  // Header
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerCenter: {
    flex: 1,
    alignItems: "center",
  },
  headerSpacer: {
    width: 40,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: radii.button,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "transparent",
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "700",
    letterSpacing: -0.3,
  },
  headerSubtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  // Loading
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: spacing.md,
  },
  loadingText: {
    fontSize: 14,
  },
  // Scroll
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  // Status Badge
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "center",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
    marginBottom: spacing.md,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: spacing.sm,
  },
  statusText: {
    fontSize: 13,
    fontWeight: "600",
  },
  // Product Card
  productCard: {
    borderRadius: radii.card,
    padding: spacing.lg,
    marginBottom: spacing.md,
    ...shadows.ios,
  },
  productHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.md,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.8,
    textTransform: "uppercase",
  },
  productId: {
    fontSize: 11,
    fontWeight: "500",
  },
  productContent: {
    flexDirection: "row",
    gap: spacing.md,
  },
  productImage: {
    width: 90,
    height: 90,
    borderRadius: radii.input,
    resizeMode: "cover",
  },
  productDetails: {
    flex: 1,
    justifyContent: "center",
  },
  productName: {
    fontSize: 16,
    fontWeight: "600",
    lineHeight: 22,
    marginBottom: spacing.sm,
  },
  orderMetaRow: {
    flexDirection: "row",
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  metaBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radii.chip,
  },
  metaText: {
    fontSize: 11,
    fontWeight: "500",
  },
  priceContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  productPrice: {
    fontSize: 20,
    fontWeight: "700",
  },
  originalPrice: {
    fontSize: 14,
    textDecorationLine: "line-through",
  },
  itemSummary: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  summaryItem: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  summaryItemLabel: {
    fontSize: 13,
    fontWeight: "500",
  },
  summaryItemValue: {
    fontSize: 13,
    fontWeight: "600",
  },
  // Sections
  section: {
    borderRadius: radii.card,
    padding: spacing.lg,
    marginBottom: spacing.md,
    ...shadows.ios,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: spacing.md,
  },
  sectionIconContainer: {
    width: 36,
    height: 36,
    borderRadius: radii.chip,
    backgroundColor: colors.peach + "15",
    alignItems: "center",
    justifyContent: "center",
    marginRight: spacing.sm,
  },
  sectionTitleRow: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    flex: 1,
  },
  editButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radii.chip,
    backgroundColor: colors.peach + "15",
  },
  editButtonText: {
    fontSize: 12,
    fontWeight: "600",
  },
  // Address
  addressContent: {
    flexDirection: "row",
    gap: spacing.md,
  },
  addressAvatar: {
    width: 44,
    height: 44,
    borderRadius: radii.avatar,
    backgroundColor: colors.peach + "20",
    alignItems: "center",
    justifyContent: "center",
  },
  addressAvatarText: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.peach,
  },
  addressInfo: {
    flex: 1,
  },
  addressName: {
    fontSize: 15,
    fontWeight: "600",
    marginBottom: 2,
  },
  addressPhone: {
    fontSize: 13,
    marginBottom: 4,
  },
  addressText: {
    fontSize: 13,
    lineHeight: 20,
  },
  emptyAddress: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: spacing.md,
    borderRadius: radii.input,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: colors.slate700,
  },
  emptyAddressContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  emptyIcon: {
    width: 48,
    height: 48,
    borderRadius: radii.input,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.slate700,
    borderStyle: "dashed",
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 2,
  },
  emptySubtitle: {
    fontSize: 12,
  },
  // Payment Methods
  paymentMethods: {
    gap: spacing.sm,
  },
  paymentOption: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: spacing.md,
    borderRadius: radii.input,
    borderWidth: 1.5,
  },
  paymentLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  paymentIcon: {
    width: 32,
    height: 32,
    marginRight: spacing.md,
  },
  paymentIconSelected: {
    opacity: 0.9,
  },
  paymentName: {
    fontSize: 15,
    fontWeight: "600",
    marginBottom: 2,
  },
  paymentDescription: {
    fontSize: 12,
  },
  radioCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  radioDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  // Order Summary
  orderSummaryContent: {
    gap: spacing.sm,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  labelWithIcon: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  summaryLabel: {
    fontSize: 14,
    fontWeight: "500",
  },
  summaryValue: {
    fontSize: 14,
    fontWeight: "600",
  },
  divider: {
    height: 1,
    marginVertical: spacing.sm,
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  totalLabel: {
    fontSize: 18,
    fontWeight: "700",
  },
  totalNote: {
    fontSize: 11,
    marginTop: 2,
  },
  totalValue: {
    fontSize: 24,
    fontWeight: "700",
  },
  // Trust Section
  trustSection: {
    flexDirection: "row",
    justifyContent: "space-around",
    paddingVertical: spacing.md,
  },
  trustItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  trustText: {
    fontSize: 11,
    fontWeight: "500",
  },
  // Bottom Padding
  bottomPadding: {
    height: 100,
  },
  // Bottom Bar
  bottomBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
    borderTopWidth: StyleSheet.hairlineWidth,
    ...shadows.ios,
  },
  bottomBarContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  bottomTotal: {
    flex: 1,
  },
  bottomTotalLabel: {
    fontSize: 12,
    fontWeight: "500",
  },
  bottomTotalValue: {
    fontSize: 22,
    fontWeight: "700",
  },
  checkoutButton: {
    flex: 1.5,
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: spacing.lg,
  },
  modalContent: {
    borderRadius: radii.card,
    padding: 0,
    width: "100%",
    maxWidth: 400,
    ...shadows.ios,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: spacing.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.slate700,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "700",
  },
  modalCloseButton: {
    padding: spacing.sm,
    borderRadius: radii.button,
    backgroundColor: "transparent",
  },
  modalBody: {
    padding: spacing.lg,
    alignItems: "center",
  },
  paymentIconContainer: {
    marginBottom: spacing.md,
  },
  modalMessage: {
    fontSize: 16,
    fontWeight: "600",
    textAlign: "center",
    marginBottom: spacing.sm,
  },
  modalSubMessage: {
    fontSize: 14,
    textAlign: "center",
    lineHeight: 20,
    marginBottom: spacing.lg,
  },
  orderSummaryPreview: {
    width: "100%",
    padding: spacing.md,
    backgroundColor: colors.slate800 + "20",
    borderRadius: radii.input,
    marginBottom: spacing.lg,
  },
  previewTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: spacing.sm,
  },
  previewRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.xs,
  },
  previewLabel: {
    fontSize: 14,
  },
  previewValue: {
    fontSize: 14,
    fontWeight: "600",
  },
  modalFooter: {
    flexDirection: "row",
    gap: spacing.sm,
    padding: spacing.lg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.slate700,
  },
  cancelButton: {
    flex: 1,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.button,
    borderWidth: 1,
    alignItems: "center",
  },
  cancelButtonText: {
    fontSize: 14,
    fontWeight: "600",
  },
  paymentDoneButton: {
    flex: 1,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.button,
    alignItems: "center",
  },
  paymentDoneButtonText: {
    color: "white",
    fontSize: 14,
    fontWeight: "700",
  },
  // Quantity
  quantityContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  quantityButton: {
    width: 40,
    height: 40,
    borderRadius: radii.button,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: colors.slate700,
  },
  quantityText: {
    fontSize: 18,
    fontWeight: "600",
    minWidth: 40,
    textAlign: "center",
  },
  // Shipping Options
  shippingOptions: {
    gap: spacing.sm,
  },
  shippingOption: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: spacing.md,
    borderRadius: radii.input,
    borderWidth: 1.5,
  },
  shippingLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  shippingName: {
    fontSize: 15,
    fontWeight: "600",
    marginBottom: 2,
  },
  shippingDescription: {
    fontSize: 12,
  },
  shippingPrice: {
    fontSize: 15,
    fontWeight: "600",
  },
  // Text Input
  textInput: {
    borderWidth: 1,
    borderRadius: radii.input,
    padding: spacing.md,
    fontSize: 14,
    minHeight: 44,
  },
  // Estimated Arrival
  estimatedArrivalContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: spacing.sm,
  },
  estimatedArrivalText: {
    fontSize: 16,
    fontWeight: "600",
  },
  // Circle Request
  circleRequestContainer: {
    gap: spacing.sm,
  },
  comingSoonText: {
    fontSize: 12,
    fontStyle: "italic",
    textAlign: "center",
  },
});
