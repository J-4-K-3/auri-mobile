import { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  TextInput,
  ScrollView,
  Switch,
  Image,
  FlatList,
  Alert,
  ActivityIndicator,
  Linking
} from "react-native";
import { Feather } from "@expo/vector-icons";
import * as Clipboard from 'expo-clipboard';
import { useAppTheme } from "../theme";
import { colors, spacing, radii } from "../theme/tokens";
import { Button } from "../components/Button";
import { useSelector } from "react-redux";
import { fetchProductById } from "../lib/productsApi";
import {
  APPWRITE_DATABASE_ID,
  COLLECTION_SHOP_WISHLIST_ID,
  databases,
  IDs,
  Permission,
  Role,
  Query,
} from "../lib/Appwrite";

export const PreferencesPopup = ({
  showPreferences,
  setShowPreferences,
  region,
  setRegion,
  price,
  setPrice,
  autoplay,
  setAutoplay,
  deliveryAddress,
  setDeliveryAddress,
  placeholderAddress,
  getCurrentLocation,
  loadingLocation,
  navigation,
  deliveryTime,
  setDeliveryTime,
}) => {
  const theme = useAppTheme();
  const [searchQuery, setSearchQuery] = useState("");

  if (!showPreferences) return null;

  const handleSearchSubmit = () => {
    if (searchQuery.trim()) {
      setShowPreferences(false);
      navigation.navigate("ShopIntroStack", {
        screen: "searchResult",
        params: { searchQuery: searchQuery.trim() },
      });
      setSearchQuery("");
    }
  };

  return (
    <View style={styles.popupOverlay}>
      <View style={[styles.popup, { backgroundColor: theme.card }]}>
        <View style={styles.popupHeader}>
          <Pressable onPress={() => setShowPreferences(false)} hitSlop={8}>
            <Feather name="x" size={20} color={theme.text} />
          </Pressable>
          <Text style={[styles.popupTitle, { color: theme.text }]}>
            Preferences
          </Text>
          <View />
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          style={styles.scrollView}
        >
          {/* Search Input */}
          <Text style={[styles.sectionLabel, { color: theme.subText }]}>
            Search Products
          </Text>
          <View style={styles.searchRow}>
            <TextInput
              style={[
                styles.searchInput,
                { color: theme.text, borderColor: theme.border },
              ]}
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search for items..."
              placeholderTextColor={theme.subText}
              returnKeyType="search"
              onSubmitEditing={handleSearchSubmit}
            />
            <Pressable
              style={[styles.searchButton, { backgroundColor: colors.peach }]}
              onPress={handleSearchSubmit}
            >
              <Feather name="search" size={18} color={colors.white} />
            </Pressable>
          </View>
          {/* Region */}
          <Text style={[styles.sectionLabel, { color: theme.subText }]}>
            Show items from
          </Text>
          <View style={styles.row}>
            {["Local", "Global", "Both"].map((item) => (
              <Pressable
                key={item}
                onPress={() => setRegion(item)}
                style={[
                  styles.pill,
                  region === item && {
                    backgroundColor: colors.peach,
                    borderColor: colors.peach,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.pillText,
                    {
                      color: region === item ? colors.white : theme.text,
                    },
                  ]}
                >
                  {item}
                </Text>
              </Pressable>
            ))}
          </View>

          {/* Currency */}
          <Text style={[styles.sectionLabel, { color: theme.subText }]}>
            Default currency
          </Text>
          <View style={styles.currencyRow}>
            <Feather name="dollar-sign" size={14} color={theme.text} />
            <Text style={[styles.currencyText, { color: theme.text }]}>
              USD
            </Text>
          </View>

          {/* Price comfort */}
          <Text style={[styles.sectionLabel, { color: theme.subText }]}>
            Price comfort
          </Text>
          <View style={styles.priceRow}>
            {["Budget-friendly", "Balanced", "Premium"].map((item) => (
              <Pressable
                key={item}
                onPress={() => setPrice(item)}
                style={[
                  styles.pill,
                  price === item && {
                    backgroundColor: colors.peach,
                    borderColor: colors.peach,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.pillText,
                    { color: price === item ? colors.white : theme.text },
                  ]}
                >
                  {`${price === item ? "●" : "○"} ${item}`}
                </Text>
              </Pressable>
            ))}
          </View>

          {/* Delivery address */}
          <Text style={[styles.sectionLabel, { color: theme.subText }]}>
            Delivery address
          </Text>
          <View style={styles.addressRow}>
            <TextInput
              style={[
                styles.input,
                { color: theme.text, borderColor: theme.border },
              ]}
              value={deliveryAddress}
              onChangeText={setDeliveryAddress}
              placeholder={placeholderAddress || "Enter delivery address"}
            />
            <Pressable
              style={[
                styles.locationButton,
                {
                  backgroundColor: loadingLocation
                    ? theme.subText
                    : colors.peach,
                },
              ]}
              onPress={getCurrentLocation}
              disabled={loadingLocation}
            >
              <Feather
                name="map-pin"
                size={14}
                color={loadingLocation ? theme.text : colors.white}
              />
              <Text
                style={[
                  styles.locationText,
                  { color: loadingLocation ? theme.text : colors.white },
                ]}
              >
                {loadingLocation ? "Locating..." : "Get current location"}
              </Text>
            </Pressable>
          </View>

          {/* Autoplay */}
          <Pressable
            onPress={() => setAutoplay((v) => !v)}
            style={styles.toggleRow}
          >
            <Text style={[styles.toggleText, { color: theme.text }]}>
              Autoplay highlights
            </Text>
            <Feather
              name={autoplay ? "check-circle" : "circle"}
              size={18}
              color={autoplay ? colors.peach : theme.subText}
            />
          </Pressable>

          {/* Delivery time */}
          <Text style={[styles.sectionLabel, { color: theme.subText }]}>
            Preferred delivery time [local items only]
          </Text>
          <View style={styles.row}>
            {["Any", "Same day", "Next day"].map((item) => (
              <Pressable
                key={item}
                onPress={() => setDeliveryTime(item)}
                style={[
                  styles.pill,
                  deliveryTime === item && {
                    backgroundColor: colors.peach,
                    borderColor: colors.peach,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.pillText,
                    {
                      color: deliveryTime === item ? colors.white : theme.text,
                    },
                  ]}
                >
                  {item}
                </Text>
              </Pressable>
            ))}
          </View>

          {/* More settings */}
          <Button
            title="More in settings"
            onPress={() =>
              navigation.navigate("ProfileStack", {
                screen: "SettingsScreen",
              })
            }
            style={styles.moreButton}
            variant="ghost"
          />
        </ScrollView>

        {/* Actions */}
        <View style={styles.popupActions}>
          <Pressable
            onPress={() => {
              setRegion("Both");
              setPrice("Balanced");
              setAutoplay(true);
              setDeliveryAddress("");
              setDeliveryTime("Any");
            }}
          >
            <Text style={[styles.resetText, { color: theme.subText }]}>
              Reset
            </Text>
          </Pressable>

          <Pressable
            style={[styles.saveButton, { backgroundColor: colors.peach }]}
            onPress={() => setShowPreferences(false)}
          >
            <Text style={styles.saveText}>Save</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
};

export const FiltersPopup = ({
  showFilters,
  setShowFilters,
  sortBy,
  setSortBy,
  minPrice,
  setMinPrice,
  maxPrice,
  setMaxPrice,
  freeShipping,
  setFreeShipping,
  inStock,
  setInStock,
  onSale,
  setOnSale,
  minRating,
  setMinRating,
  discountOnly,
  setDiscountOnly,
}) => {
  const theme = useAppTheme();

  if (!showFilters) return null;

  return (
    <View style={styles.popupOverlay}>
      <View style={[styles.popup, { backgroundColor: theme.card }]}>
        <View style={styles.popupHeader}>
          <Pressable onPress={() => setShowFilters(false)} hitSlop={8}>
            <Feather name="x" size={20} color={theme.text} />
          </Pressable>
          <Text style={[styles.popupTitle, { color: theme.text }]}>
            Filters
          </Text>
          <View />
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          style={styles.scrollView}
        >
          {/* Minimum Rating */}
          <Text style={[styles.sectionLabel, { color: theme.subText }]}>
            Minimum rating
          </Text>
          <View style={styles.toggleRow}>
            <Text style={[styles.toggleText, { color: theme.text }]}>
              4+ stars only
            </Text>
            <Switch
              value={minRating >= 4}
              onValueChange={(value) => setMinRating(value ? 4 : 0)}
              trackColor={{ false: theme.subText, true: colors.peach }}
              thumbColor={minRating >= 4 ? colors.white : theme.text}
            />
          </View>

          {/* Discount Filter */}
          <Text style={[styles.sectionLabel, { color: theme.subText }]}>
            Discount filter
          </Text>
          <View style={styles.toggleRow}>
            <Text style={[styles.toggleText, { color: theme.text }]}>
              Discounted items only
            </Text>
            <Switch
              value={discountOnly}
              onValueChange={setDiscountOnly}
              trackColor={{ false: theme.subText, true: colors.peach }}
              thumbColor={discountOnly ? colors.white : theme.text}
            />
          </View>

          {/* Sort by */}
          <Text style={[styles.sectionLabel, { color: theme.subText }]}>
            Sort by
          </Text>
          <View style={styles.priceRow}>
            {[
              "Relevance",
              "Price: Low to High",
              "Price: High to Low",
              "Newest",
            ].map((item) => (
              <Pressable
                key={item}
                onPress={() => setSortBy(item)}
                style={[
                  styles.pill,
                  sortBy === item && {
                    backgroundColor: colors.peach,
                    borderColor: colors.peach,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.pillText,
                    {
                      color: sortBy === item ? colors.white : theme.text,
                    },
                  ]}
                >
                  {item}
                </Text>
              </Pressable>
            ))}
          </View>

          {/* Price range */}
          <Text style={[styles.sectionLabel, { color: theme.subText }]}>
            Price range
          </Text>
          <View style={styles.priceRangeRow}>
            <TextInput
              style={[
                styles.input,
                { borderColor: theme.border, flex: 1, color: theme.text },
              ]}
              value={minPrice}
              onChangeText={setMinPrice}
              placeholder="Min price"
              keyboardType="numeric"
            />
            <Text style={[styles.rangeText, { color: theme.text }]}>-</Text>
            <TextInput
              style={[
                styles.input,
                { color: theme.text, borderColor: theme.border, flex: 1 },
              ]}
              value={maxPrice}
              onChangeText={setMaxPrice}
              placeholder="Max price"
              keyboardType="numeric"
            />
          </View>

          {/* Additional Filters */}
          <Text style={[styles.sectionLabel, { color: theme.subText }]}>
            Additional filters
          </Text>
          <Pressable
            onPress={() => setFreeShipping((v) => !v)}
            style={styles.toggleRow}
          >
            <Text style={[styles.toggleText, { color: theme.text }]}>
              Free shipping
            </Text>
            <Feather
              name={freeShipping ? "check-circle" : "circle"}
              size={18}
              color={freeShipping ? colors.peach : theme.subText}
            />
          </Pressable>
          <Pressable
            onPress={() => setInStock((v) => !v)}
            style={styles.toggleRow}
          >
            <Text style={[styles.toggleText, { color: theme.text }]}>
              In stock
            </Text>
            <Feather
              name={inStock ? "check-circle" : "circle"}
              size={18}
              color={inStock ? colors.peach : theme.subText}
            />
          </Pressable>
          <Pressable
            onPress={() => setOnSale((v) => !v)}
            style={styles.toggleRow}
          >
            <Text style={[styles.toggleText, { color: theme.text }]}>
              On sale
            </Text>
            <Feather
              name={onSale ? "check-circle" : "circle"}
              size={18}
              color={onSale ? colors.peach : theme.subText}
            />
          </Pressable>
        </ScrollView>

        {/* Actions */}
        <View style={styles.popupActions}>
          <Pressable
            onPress={() => {
              setSortBy("Relevance");
              setMinPrice("");
              setMaxPrice("");
              setFreeShipping(false);
              setInStock(false);
              setOnSale(false);
              setMinRating(0);
              setDiscountOnly(false);
            }}
          >
            <Text style={[styles.resetText, { color: theme.subText }]}>
              Reset
            </Text>
          </Pressable>

          <Pressable
            style={[styles.saveButton, { backgroundColor: colors.peach }]}
            onPress={() => setShowFilters(false)}
          >
            <Text style={styles.saveText}>Apply</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
};

export const CardsPopup = ({ showCards, setShowCards }) => {
  const theme = useAppTheme();

  if (!showCards) return null;

  return (
    <View style={styles.popupOverlay}>
      <View style={[styles.popup, { backgroundColor: theme.card }]}>
        <View style={styles.popupHeader}>
          <Pressable onPress={() => setShowCards(false)} hitSlop={8}>
            <Feather name="x" size={20} color={theme.text} />
          </Pressable>
          <Text style={[styles.popupTitle, { color: theme.text }]}>
            Add Credit/Debit Card
          </Text>
          <View />
        </View>

        <Text style={[styles.sectionLabel, { color: theme.subText }]}>
          Add your credit or debit card for secure online payments. Visa, Mastercard, and other major cards accepted.
        </Text>

        <View style={styles.popupActions}>
          <Pressable
            style={[styles.saveButton, { backgroundColor: colors.peach }]}
            onPress={() => {
              // Handle add card
              setShowCards(false);
            }}
          >
            <Text style={styles.saveText}>Add Card</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
};

export const PaypalPopup = ({ showPaypal, setShowPaypal }) => {
  const theme = useAppTheme();

  if (!showPaypal) return null;

  return (
    <View style={styles.popupOverlay}>
      <View style={[styles.popup, { backgroundColor: theme.card }]}>
        <View style={styles.popupHeader}>
          <Pressable onPress={() => setShowPaypal(false)} hitSlop={8}>
            <Feather name="x" size={20} color={theme.text} />
          </Pressable>
          <Text style={[styles.popupTitle, { color: theme.text }]}>
            Link PayPal
          </Text>
          <View />
        </View>

        <Text style={[styles.sectionLabel, { color: theme.subText }]}>
          Link your PayPal account for fast and secure payments worldwide.
        </Text>

        <View style={styles.popupActions}>
          <Pressable
            style={[styles.saveButton, { backgroundColor: colors.peach }]}
            onPress={() => {
              // Handle link paypal
              setShowPaypal(false);
            }}
          >
            <Text style={styles.saveText}>Link PayPal</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
};

export const GcashPopup = ({ showGcash, setShowGcash }) => {
  const theme = useAppTheme();

  if (!showGcash) return null;

  return (
    <View style={styles.popupOverlay}>
      <View style={[styles.popup, { backgroundColor: theme.card }]}>
        <View style={styles.popupHeader}>
          <Pressable onPress={() => setShowGcash(false)} hitSlop={8}>
            <Feather name="x" size={20} color={theme.text} />
          </Pressable>
          <Text style={[styles.popupTitle, { color: theme.text }]}>
            Link GCash
          </Text>
          <View />
        </View>

        <Text style={[styles.sectionLabel, { color: theme.subText }]}>
          Connect your GCash wallet for convenient Philippine mobile payments.
        </Text>

        <View style={styles.popupActions}>
          <Pressable
            style={[styles.saveButton, { backgroundColor: colors.peach }]}
            onPress={() => {
              // Handle link gcash
              setShowGcash(false);
            }}
          >
            <Text style={styles.saveText}>Link GCash</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
};

export const CashPopup = ({ showCash, setShowCash }) => {
  const theme = useAppTheme();

  if (!showCash) return null;

  return (
    <View style={styles.popupOverlay}>
      <View style={[styles.popup, { backgroundColor: theme.card }]}>
        <View style={styles.popupHeader}>
          <Pressable onPress={() => setShowCash(false)} hitSlop={8}>
            <Feather name="x" size={20} color={theme.text} />
          </Pressable>
          <Text style={[styles.popupTitle, { color: theme.text }]}>
            Cash on Delivery
          </Text>
          <View />
        </View>

        <Text style={[styles.sectionLabel, { color: theme.subText }]}>
          Cash on Delivery allows you to pay in person when receiving your items. Availability depends on the seller.
        </Text>

        <View style={styles.popupActions}>
          <Pressable
            style={[styles.saveButton, { backgroundColor: colors.peach, opacity: 0.5 }]}
            onPress={() => {
              // Handle enable cash
              setShowCash(false);
            }}
          >
            <Text style={styles.saveText}>Enable Cash on Delivery</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
};

// Digital Category Popup - shows items for selected digital category
export const DigitalCategoryPopup = ({
  showDigitalCategory,
  setShowDigitalCategory,
  selectedCategory,
  categoryItems,
  categoryTitle,
  navigation,
  currencySymbol = "$",
}) => {
  const theme = useAppTheme();
  const auth = useSelector((state) => state.auth);
  const [wishlist, setWishlist] = useState([]);
  const [loadingWishlist, setLoadingWishlist] = useState(false);

  // Fetch wishlist items on mount
  useEffect(() => {
    const fetchWishlist = async () => {
      if (!auth?.userId) return;
      try {
        const response = await databases.listDocuments(
          APPWRITE_DATABASE_ID,
          COLLECTION_SHOP_WISHLIST_ID,
          [Query.equal("userId", auth.userId)]
        );
        if (response.documents.length > 0) {
          setWishlist(response.documents[0].items || []);
        }
      } catch (error) {
        console.error("Error fetching wishlist:", error);
      }
    };
    fetchWishlist();
  }, [auth?.userId]);

  if (!showDigitalCategory) return null;

  const handleBuy = (item) => {
    setShowDigitalCategory(false);
    navigation.navigate("ShopIntroStack", {
      screen: "DigitalView",
      params: { product: item },
    });
  };

  const handleWishlist = async (item) => {
    if (!auth?.userId) {
      Alert.alert("Sign In Required", "Please sign in to add items to your wishlist.");
      return;
    }

    setLoadingWishlist(true);
    try {
      const response = await databases.listDocuments(
        APPWRITE_DATABASE_ID,
        COLLECTION_SHOP_WISHLIST_ID,
        [Query.equal("userId", auth.userId)]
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
          ]
        );
      }

      const currentItems = wishlistDoc.items || [];
      const isInWishlist = currentItems.includes(item.id);

      let updatedItems;
      if (isInWishlist) {
        updatedItems = currentItems.filter((id) => id !== item.id);
        Alert.alert("Removed", `${item.name} removed from wishlist.`);
      } else {
        updatedItems = [...currentItems, item.id];
        Alert.alert("Added", `${item.name} added to wishlist!`);
      }

      await databases.updateDocument(
        APPWRITE_DATABASE_ID,
        COLLECTION_SHOP_WISHLIST_ID,
        wishlistDoc.$id,
        {
          items: updatedItems,
        }
      );

      setWishlist(updatedItems);
    } catch (error) {
      console.error("Error updating wishlist:", error);
      Alert.alert("Error", "Failed to update wishlist. Please try again.");
    } finally {
      setLoadingWishlist(false);
    }
  };

  const renderItem = ({ item }) => {
    const isInWishlist = wishlist.includes(item.id);

    return (
      <View style={[styles.digitalItemCard, { backgroundColor: theme.background, borderColor: theme.border }]}>
        <View style={[styles.digitalItemIconContainer, { backgroundColor: `${item.color || colors.peach}20` }]}>
          <Feather name={item.icon || "file"} size={24} color={item.color || colors.peach} />
        </View>
        <View style={styles.digitalItemInfo}>
          <Text style={[styles.digitalItemName, { color: theme.text }]} numberOfLines={2}>
            {item.name}
          </Text>
          <Text style={[styles.digitalItemDescription, { color: theme.subText }]} numberOfLines={2}>
            {item.description || "No description available"}
          </Text>
          <Text style={[styles.digitalItemPrice, { color: colors.peach }]}>
            {currencySymbol}{(item.price || 0).toFixed(2)}
          </Text>
        </View>
        <View style={styles.digitalItemActions}>
          <Pressable
            style={[styles.digitalBuyButton, { backgroundColor: colors.peach }]}
            onPress={() => handleBuy(item)}
          >
            <Feather name="shopping-bag" size={14} color={colors.white} />
            <Text style={styles.digitalBuyText}>Buy</Text>
          </Pressable>
          <Pressable
            style={[styles.digitalWishlistButton, { borderColor: theme.border }]}
            onPress={() => !loadingWishlist && handleWishlist(item)}
            disabled={loadingWishlist}
          >
            <Feather
              name={isInWishlist ? "heart" : "heart"}
              size={16}
              color={isInWishlist ? colors.peach : theme.subText}
            />
          </Pressable>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.popupOverlay}>
      <View style={[styles.digitalPopup, { backgroundColor: theme.card }]}>
        <View style={styles.popupHeader}>
          <Pressable onPress={() => setShowDigitalCategory(false)} hitSlop={8}>
            <Feather name="x" size={20} color={theme.text} />
          </Pressable>
          <Text style={[styles.popupTitle, { color: theme.text }]}>
            {categoryTitle || "Select Item"}
          </Text>
          <View style={{ width: 20 }} />
        </View>

        {categoryItems && categoryItems.length > 0 ? (
          <FlatList
            data={categoryItems}
            renderItem={renderItem}
            keyExtractor={(item) => item.id?.toString() || Math.random().toString()}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.digitalItemsList}
          />
        ) : (
          <View style={styles.emptyCategoryContainer}>
            <Feather name="inbox" size={48} color={theme.subText} />
            <Text style={[styles.emptyCategoryText, { color: theme.subText }]}>
              No items available in this category
            </Text>
          </View>
        )}
      </View>
    </View>
  );
};

// Reward Voucher Popup - for users to offer/claim vouchers
export const RewardVoucherPopup = ({
  showRewardVoucher,
  setShowRewardVoucher,
}) => {
  const theme = useAppTheme();
  const [activeTab, setActiveTab] = useState("claim"); // "claim" or "offer"
  const [voucherCode, setVoucherCode] = useState("");
  const [offerAmount, setOfferAmount] = useState("");
  const [loading, setLoading] = useState(false);

  if (!showRewardVoucher) return null;

  const handleClaim = () => {
    if (!voucherCode.trim()) {
      Alert.alert("Error", "Please enter a voucher code");
      return;
    }
    setLoading(true);
    // Simulate claiming - in real app, validate with backend
    setTimeout(() => {
      setLoading(false);
      Alert.alert("Success!", `Voucher ${voucherCode} claimed successfully!`);
      setVoucherCode("");
    }, 1000);
  };

  const handleOffer = () => {
    if (!offerAmount.trim()) {
      Alert.alert("Error", "Please enter a voucher amount");
      return;
    }
    setLoading(true);
    // Simulate offering - in real app, create voucher in backend
    setTimeout(() => {
      setLoading(false);
      Alert.alert("Voucher Created!", `Your ${offerAmount} voucher is ready to share! Share the code with friends.`);
      setOfferAmount("");
    }, 1000);
  };

  return (
    <View style={styles.popupOverlay}>
      <View style={[styles.digitalPopup, { backgroundColor: theme.card }]}>
        <View style={styles.popupHeader}>
          <Pressable onPress={() => setShowRewardVoucher(false)} hitSlop={8}>
            <Feather name="x" size={20} color={theme.text} />
          </Pressable>
          <Text style={[styles.popupTitle, { color: theme.text }]}>
            Reward Vouchers
          </Text>
          <View style={{ width: 20 }} />
        </View>

        {/* Tab Switcher */}
        <View style={[styles.voucherTabContainer, { backgroundColor: theme.background, borderColor: theme.border }]}>
          <Pressable
            style={[styles.voucherTab, activeTab === "claim" && { backgroundColor: colors.peach }]}
            onPress={() => setActiveTab("claim")}
          >
            <Text style={[styles.voucherTabText, { color: activeTab === "claim" ? colors.white : theme.text }]}>
              Claim Voucher
            </Text>
          </Pressable>
          <Pressable
            style={[styles.voucherTab, activeTab === "offer" && { backgroundColor: colors.peach }]}
            onPress={() => setActiveTab("offer")}
          >
            <Text style={[styles.voucherTabText, { color: activeTab === "offer" ? colors.white : theme.text }]}>
              Offer Voucher
            </Text>
          </Pressable>
        </View>

        {activeTab === "claim" ? (
          <View style={styles.voucherContent}>
            <View style={[styles.voucherIconContainer, { backgroundColor: `${colors.peach}20` }]}>
              <Feather name="gift" size={32} color={colors.peach} />
            </View>
            <Text style={[styles.voucherDescription, { color: theme.subText }]}>
              Enter a voucher code shared by someone to claim your reward!
            </Text>
            <TextInput
              style={[styles.voucherInput, { color: theme.text, borderColor: theme.border, backgroundColor: theme.background }]}
              value={voucherCode}
              onChangeText={setVoucherCode}
              placeholder="Enter voucher code"
              placeholderTextColor={theme.subText}
              autoCapitalize="characters"
            />
            <Pressable
              style={[styles.voucherButton, { backgroundColor: colors.peach, opacity: 0.75 }]}
              //onPress={handleClaim}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color={colors.white} />
              ) : (
                <>
                  <Feather name="gift" size={18} color={colors.white} />
                  <Text style={styles.voucherButtonText}>Claim Voucher</Text>
                </>
              )}
            </Pressable>
          </View>
        ) : (
          <View style={styles.voucherContent}>
            <View style={[styles.voucherIconContainer, { backgroundColor: `${colors.peach}20` }]}>
              <Feather name="share-2" size={32} color={colors.peach} />
            </View>
            <Text style={[styles.voucherDescription, { color: theme.subText }]}>
              Create a voucher to give to friends! They can use it on any product in the Auri platform.
            </Text>
            <TextInput
              style={[styles.voucherInput, { color: theme.text, borderColor: theme.border, backgroundColor: theme.background }]}
              value={offerAmount}
              onChangeText={setOfferAmount}
              placeholder="Voucher amount (e.g. $10)"
              placeholderTextColor={theme.subText}
              keyboardType="numeric"
            />
            <Pressable
              style={[styles.voucherButton, { backgroundColor: colors.peach, opacity: 0.75 }]}
              //onPress={handleOffer}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color={colors.white} />
              ) : (
                <>
                  <Feather name="plus-circle" size={18} color={colors.white} />
                  <Text style={styles.voucherButtonText}>Create Voucher</Text>
                </>
              )}
            </Pressable>
          </View>
        )}
      </View>
    </View>
  );
};

export const DigitalItemRevealPopup = ({
  showReveal,
  setShowReveal,
  order,
}) => {
  const theme = useAppTheme();
  const [rating, setRating] = useState(0);
  const [reviewText, setReviewText] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [productCode, setProductCode] = useState("");
  const [loadingCode, setLoadingCode] = useState(false);

  useEffect(() => {
    if (showReveal && order) {
      if (order.product_code) {
        setProductCode(order.product_code);
      } else if (order.productId) {
        // Fetch product code from product API
        fetchCode();
      }
    }
  }, [showReveal, order]);

  const fetchCode = async () => {
    setLoadingCode(true);
    try {
      const product = await fetchProductById(order.productId);
      if (product && product.product_code) {
        setProductCode(product.product_code);
      }
    } catch (error) {
      console.error("Error fetching product code for reveal:", error);
    } finally {
      setLoadingCode(false);
    }
  };

  if (!showReveal || !order) return null;

  const handleCopyCode = async () => {
    if (productCode) {
      await Clipboard.setStringAsync(productCode);
      Alert.alert("Copied!", "Product code copied to clipboard");
    }
  };

  const handleSubmitReview = async () => {
    if (rating === 0) {
      Alert.alert("Please rate", "Please select a star rating to continue");
      return;
    }
    setSubmittingReview(true);
    try {
      setTimeout(() => {
        setSubmittingReview(false);
        Alert.alert("Thank you!", "Your review has been submitted successfully");
        setRating(0);
        setReviewText("");
      }, 1000);
    } catch (error) {
      setSubmittingReview(false);
      Alert.alert("Error", "Failed to submit review. Please try again.");
    }
  };

  return (
    <View style={styles.popupOverlay}>
      <View style={[styles.digitalRevealPopup, { backgroundColor: theme.card }]}>
        <View style={styles.popupHeader}>
          <Pressable onPress={() => setShowReveal(false)} hitSlop={8}>
            <Feather name="x" size={20} color={theme.text} />
          </Pressable>
          <Text style={[styles.popupTitle, { color: theme.text }]}>
            Your Digital Item
          </Text>
          <View style={{ width: 20 }} />
        </View>

        <ScrollView showsVerticalScrollIndicator={false} style={styles.digitalRevealScroll}>
          {/* Product Info Section */}
          <View style={[styles.digitalRevealProductCard, { backgroundColor: theme.background }]}>
            {order.productImage && (
              <Image
                source={{ uri: order.productImage[0] || order.productImage }}
                style={styles.digitalRevealProductImage}
                resizeMode="cover"
              />
            )}
            <Text style={[styles.digitalRevealProductName, { color: theme.text }]}>
              {order.productName || "Digital Product"}
            </Text>
            <Text style={[styles.digitalRevealOrderId, { color: theme.subText }]}>
              Order: {order.order_number || order.$id?.substring(0, 8).toUpperCase()}
            </Text>
          </View>

          {/* Code/PIN Reveal Section */}
            <View style={[styles.digitalRevealCodeSection, { backgroundColor: colors.peach + "15", borderColor: colors.peach + "30" }]}>
              <View style={styles.digitalRevealCodeHeader}>
                <View style={[styles.digitalRevealCodeIcon, { backgroundColor: colors.peach + "20" }]}>
                  <Feather name="unlock" size={20} color={colors.peach} />
                </View>
                <Text style={[styles.digitalRevealCodeTitle, { color: theme.text }]}>
                  Your Code / PIN
                </Text>
              </View>
              <View style={[styles.digitalRevealCodeBox, { backgroundColor: theme.card, borderColor: colors.peach + "40" }]}>
                {loadingCode ? (
                  <ActivityIndicator size="small" color={colors.peach} />
                ) : (
                  <Text style={[styles.digitalRevealCode, { color: colors.peach }]}>
                    {productCode || "CODE-NOT-FOUND"}
                  </Text>
                )}
              </View>
              <Text style={[styles.digitalRevealCodeHint, { color: theme.subText }]}>
                Use this code in your phone app to activate your product
              </Text>
              
              {!loadingCode && productCode ? (
                <Pressable
                  style={[styles.copyButton, { backgroundColor: colors.peach + "10", borderColor: colors.peach + "30" }]}
                  onPress={handleCopyCode}
                >
                  <Feather name="copy" size={14} color={colors.peach} />
                  <Text style={[styles.copyButtonText, { color: colors.peach }]}>Copy Code</Text>
                </Pressable>
              ) : null}
            </View>
          

          {/* Review Section */}
          <View>
            <Text style={[styles.digitalRevealReviewTitle, { color: theme.text }]}>
              Rate your experience
            </Text>
            <Text style={[styles.digitalRevealReviewSubtitle, { color: theme.subText }]}>
              Help us improve by sharing your feedback
            </Text>

            {/* Star Rating */}
            <View style={styles.digitalRevealStarContainer}>
              {[1, 2, 3, 4, 5].map((star) => (
                <Pressable
                  key={star}
                  onPress={() => setRating(star)}
                  style={styles.digitalRevealStar}
                >
                  <Feather
                    name={star <= rating ? "star" : "star"}
                    size={32}
                    color={star <= rating ? colors.peach : theme.subText}
                    fill={star <= rating ? colors.peach : "none"}
                  />
                </Pressable>
              ))}
            </View>

            {/* Review Text */}
            {rating > 0 && (
              <View style={[styles.digitalRevealReviewInput, { backgroundColor: theme.background, borderColor: theme.border }]}>
                <TextInput
                  style={[styles.digitalRevealReviewTextInput, { color: theme.text }]}
                  placeholder="Share your experience (optional)"
                  placeholderTextColor={theme.subText}
                  multiline
                  numberOfLines={3}
                  value={reviewText}
                  onChangeText={setReviewText}
                  maxLength={200}
                />
              </View>
            )}
          </View>
        </ScrollView>

        {/* Action Buttons */}
        <View style={styles.digitalRevealActions}>
          <Pressable
            style={[styles.digitalRevealCloseButton, { borderColor: theme.border }]}
            onPress={() => setShowReveal(false)}
          >
            <Text style={[styles.digitalRevealCloseButtonText, { color: theme.text }]}>
              Close
            </Text>
          </Pressable>
          {rating > 0 && (
            <Pressable
              style={[styles.digitalRevealSubmitButton, { backgroundColor: colors.peach, opacity: submittingReview ? 0.6 : 1 }]}
              onPress={handleSubmitReview}
              disabled={submittingReview}
            >
              {submittingReview ? (
                <ActivityIndicator size="small" color={colors.white} />
              ) : (
                <>
                  <Feather name="send" size={16} color={colors.white} />
                  <Text style={styles.digitalRevealSubmitButtonText}>Submit Review</Text>
                </>
              )}
            </Pressable>
          )}
        </View>
      </View>
    </View>
  );
};

// Become Seller Popup - for becoming a seller with advantages list
export const BecomeSellerPopup = ({
  showBecomeSeller,
  setShowBecomeSeller,
  navigation,
}) => {
  const theme = useAppTheme();

  if (!showBecomeSeller) return null;

  const advantages = [
    { icon: "dollar-sign", title: "Earn Money", description: "Sell digital products and earn real income" },
    { icon: "globe", title: "Global Reach", description: "Access customers worldwide" },
    { icon: "smartphone", title: "Easy Setup", description: "Start selling in minutes" },
    { icon: "trending-up", title: "Grow Your Brand", description: "Build your digital business" },
    { icon: "users", title: "No Inventory", description: "Sell digital products only - no shipping needed" },
  ];

  return (
    <View style={styles.popupOverlay}>
      <View style={[styles.becomeSellerPopup, { backgroundColor: theme.card }]}>
        <View style={styles.popupHeader}>
          <Pressable onPress={() => setShowBecomeSeller(false)} hitSlop={8}>
            <Feather name="x" size={20} color={theme.text} />
          </Pressable>
          <Text style={[styles.popupTitle, { color: theme.text }]}>
            Become a Seller
          </Text>
          <View style={{ width: 20 }} />
        </View>

        <ScrollView showsVerticalScrollIndicator={false} style={styles.becomeSellerScroll}>
          {/* Header */}
          <View style={styles.becomeSellerHeader}>
            <View style={[styles.becomeSellerIcon, { backgroundColor: `${colors.peach}20` }]}>
              <Feather name="shopping-bag" size={40} color={colors.peach} />
            </View>
            <Text style={[styles.becomeSellerTitle, { color: theme.text }]}>
              Sell on Auri Mini
            </Text>
            <Text style={[styles.becomeSellerSubtitle, { color: theme.subText }]}>
              Join us with many sellers on Auri's digital marketplace
            </Text>
          </View>

          {/* Advantages List */}
          <Text style={[styles.advantagesTitle, { color: theme.text }]}>
            Why Sell on Auri?
          </Text>
          {advantages.map((advantage, index) => (
            <View key={index} style={[styles.advantageItem, { backgroundColor: theme.background, borderColor: theme.border }]}>
              <View style={[styles.advantageIcon, { backgroundColor: `${colors.peach}20` }]}>
                <Feather name={advantage.icon} size={18} color={colors.peach} />
              </View>
              <View style={styles.advantageText}>
                <Text style={[styles.advantageTitle, { color: theme.text }]}>
                  {advantage.title}
                </Text>
                <Text style={[styles.advantageDescription, { color: theme.subText }]}>
                  {advantage.description}
                </Text>
              </View>
            </View>
          ))}

          {/* Digital Products Info */}
          <View style={[styles.digitalInfoCard, { backgroundColor: `${colors.peach}15` }]}>
            <Feather name="package" size={24} color={colors.peach} />
            <View style={styles.digitalInfoText}>
              <Text style={[styles.digitalInfoTitle, { color: theme.text }]}>
                What can I sell?
              </Text>
              <Text style={[styles.digitalInfoDescription, { color: theme.subText }]}>
                Mobile data, eSIM, gift cards, game vouchers, CV designs, UI designs, illustrations, logos, and more!
              </Text>
            </View>
          </View>
        </ScrollView>

        {/* Action Buttons */}
        <View style={styles.becomeSellerActions}>
          <Pressable
            style={[styles.contactButton, { borderColor: theme.border }]}
            onPress={() => {
              setShowBecomeSeller(false);
              Linking.openURL("mailto:innoxation.tech@gmail.com");
            }}
          >
            <Feather name="mail" size={16} color={theme.text} />
            <Text style={[styles.contactButtonText, { color: theme.text }]}>Contact Us</Text>
          </Pressable>
          <Pressable
            style={[styles.dashboardButton, { backgroundColor: colors.peach }]}
            onPress={() => {
              setShowBecomeSeller(false);
              Linking.openURL("https://seller-mini.vercel.app/");
            }}
          >
            <Feather name="external-link" size={16} color={colors.white} />
            <Text style={styles.dashboardButtonText}>Go to Dashboard</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  popupOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0,0,0,0.35)",
    justifyContent: "center",
    alignItems: "center",
  },
  popup: {
    width: "90%",
    maxHeight: "80%",
    borderRadius: radii.card,
    padding: spacing.xl,
  },
  popupHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.lg,
  },
  popupTitle: {
    fontSize: 18,
    fontWeight: "700",
  },
  scrollView: {},
  sectionLabel: {
    fontSize: 13,
    opacity: 0.7,
    marginTop: spacing.lg,
  },
  row: {
    flexDirection: "row",
    gap: spacing.sm,
    marginTop: spacing.xs,
    flexWrap: "wrap",
  },
  priceRow: {
    flexDirection: "column",
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  pill: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.15)",
  },
  pillText: {
    fontSize: 14,
  },
  toggleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: spacing.xl,
  },
  toggleText: {
    fontSize: 14,
  },
  popupActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "center",
    marginTop: spacing.lg,
    gap: spacing.md,
  },
  saveButton: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.button,
  },
  saveText: {
    color: colors.white,
    fontWeight: "700",
  },
  currencyRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  currencyText: {
    fontSize: 14,
  },
  addressRow: {
    marginTop: spacing.xs,
    gap: spacing.sm,
  },
  input: {
    borderWidth: 1,
    borderRadius: radii.button,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.lg,
    fontSize: 14,
  },
  locationButton: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radii.button,
    gap: spacing.xs,
    width: "100%",
    height: 48,
    justifyContent: "center",
  },
  locationText: {
    fontSize: 14,
  },
  resetText: {
    opacity: 0.7,
    fontSize: 14,
  },
  moreButton: {
    marginTop: spacing.xxl,
  },
  priceRangeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  rangeText: {
    fontSize: 14,
  },
  // Search styles
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  searchInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: radii.button,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.lg,
    fontSize: 14,
  },
  searchButton: {
    width: 48,
    height: 48,
    borderRadius: radii.button,
    alignItems: "center",
    justifyContent: "center",
  },
  // Digital popup styles
  digitalPopup: {
    width: "95%",
    maxHeight: "85%",
    borderRadius: radii.card,
    padding: spacing.lg,
  },
  digitalItemsList: {
    paddingBottom: spacing.lg,
  },
  digitalItemCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: spacing.md,
    borderRadius: radii.card,
    borderWidth: 1,
    marginBottom: spacing.sm,
  },
  digitalItemIconContainer: {
    width: 56,
    height: 56,
    borderRadius: radii.card,
    alignItems: "center",
    justifyContent: "center",
    marginRight: spacing.md,
  },
  digitalItemInfo: {
    flex: 1,
    marginRight: spacing.sm,
  },
  digitalItemName: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 2,
  },
  digitalItemDescription: {
    fontSize: 12,
    marginBottom: 4,
  },
  digitalItemPrice: {
    fontSize: 14,
    fontWeight: "700",
  },
  digitalItemActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  digitalBuyButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radii.button,
    gap: spacing.xs,
  },
  digitalBuyText: {
    color: colors.white,
    fontWeight: "600",
    fontSize: 12,
  },
  digitalWishlistButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyCategoryContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: spacing.xxl,
  },
  emptyCategoryText: {
    fontSize: 14,
    marginTop: spacing.md,
  },
  // Voucher Popup Styles
  voucherTabContainer: {
    flexDirection: "row",
    borderRadius: radii.button,
    padding: 4,
    marginBottom: spacing.lg,
  },
  voucherTab: {
    flex: 1,
    paddingVertical: spacing.sm,
    alignItems: "center",
    borderRadius: radii.button,
  },
  voucherTabText: {
    fontSize: 14,
    fontWeight: "600",
  },
  voucherContent: {
    alignItems: "center",
    paddingVertical: spacing.md,
  },
  voucherIconContainer: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.md,
  },
  voucherDescription: {
    fontSize: 14,
    textAlign: "center",
    marginBottom: spacing.lg,
    lineHeight: 20,
  },
  voucherInput: {
    width: "100%",
    borderWidth: 1,
    borderRadius: radii.button,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    fontSize: 16,
    marginBottom: spacing.lg,
    textAlign: "center",
  },
  voucherButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
    borderRadius: radii.button,
    gap: spacing.sm,
  },
  voucherButtonText: {
    color: colors.white,
    fontWeight: "700",
    fontSize: 16,
  },
  // Become Seller Popup Styles
  becomeSellerPopup: {
    width: "95%",
    maxHeight: "90%",
    borderRadius: radii.card,
    padding: spacing.lg,
  },
  becomeSellerScroll: {
    flexGrow: 0,
  },
  becomeSellerHeader: {
    alignItems: "center",
    marginBottom: spacing.xl,
  },
  becomeSellerIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.md,
  },
  becomeSellerTitle: {
    fontSize: 22,
    fontWeight: "700",
    marginBottom: spacing.xs,
  },
  becomeSellerSubtitle: {
    fontSize: 14,
    textAlign: "center",
  },
  advantagesTitle: {
    fontSize: 16,
    fontWeight: "700",
    marginBottom: spacing.md,
  },
  advantageItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: spacing.md,
    borderRadius: radii.card,
    borderWidth: 1,
    marginBottom: spacing.sm,
  },
  advantageIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginRight: spacing.md,
  },
  advantageText: {
    flex: 1,
  },
  advantageTitle: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 2,
  },
  advantageDescription: {
    fontSize: 12,
  },
  digitalInfoCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: spacing.md,
    borderRadius: radii.card,
    marginTop: spacing.md,
    gap: spacing.md,
  },
  digitalInfoText: {
    flex: 1,
  },
  digitalInfoTitle: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 2,
  },
  digitalInfoDescription: {
    fontSize: 12,
    lineHeight: 18,
  },
  becomeSellerActions: {
    flexDirection: "row",
    gap: spacing.md,
    marginTop: spacing.lg,
  },
  contactButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: spacing.md,
    borderRadius: radii.button,
    borderWidth: 1,
    gap: spacing.sm,
  },
  contactButtonText: {
    fontSize: 14,
    fontWeight: "600",
  },
  dashboardButton: {
    flex: 1.5,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: spacing.md,
    borderRadius: radii.button,
    gap: spacing.sm,
  },
  dashboardButtonText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: "700",
  },
  digitalRevealPopup: {
    width: "95%",
    maxHeight: "90%",
    borderRadius: radii.card,
    padding: spacing.lg,
  },
  digitalRevealScroll: {
    flexGrow: 0,
    marginBottom: spacing.md,
  },
  digitalRevealProductCard: {
    borderRadius: radii.card,
    padding: spacing.md,
    marginBottom: spacing.lg,
    alignItems: "center",
  },
  digitalRevealProductImage: {
    width: 100,
    height: 100,
    borderRadius: radii.card,
    marginBottom: spacing.md,
  },
  digitalRevealProductName: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: spacing.xs,
  },
  digitalRevealOrderId: {
    fontSize: 12,
  },
  digitalRevealCodeSection: {
    borderRadius: radii.card,
    padding: spacing.md,
    marginBottom: spacing.lg,
    borderWidth: 1,
  },
  digitalRevealCodeHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: spacing.md,
  },
  digitalRevealCodeIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginRight: spacing.sm,
  },
  digitalRevealCodeTitle: {
    fontSize: 16,
    fontWeight: "600",
  },
  digitalRevealCodeBox: {
    borderRadius: radii.button,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 2,
    justifyContent: "center",
    alignItems: "center",
  },
  digitalRevealCode: {
    fontSize: 16,
    fontWeight: "700",
    letterSpacing: 1,
  },
  digitalRevealCodeHint: {
    fontSize: 12,
    textAlign: "center",
  },
  copyButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
    borderRadius: radii.button,
    borderWidth: 1,
    marginTop: spacing.sm,
    gap: spacing.xs,
    alignSelf: 'center',
  },
  copyButtonText: {
    fontSize: 12,
    fontWeight: "600",
  },
  digitalRevealReviewTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: spacing.xs,
  },
  digitalRevealReviewSubtitle: {
    fontSize: 13,
    marginBottom: spacing.md,
  },
  digitalRevealStarContainer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  digitalRevealStar: {
    padding: spacing.sm,
  },
  digitalRevealReviewInput: {
    borderRadius: radii.card,
    borderWidth: 1,
    padding: spacing.md,
    minHeight: 80,
  },
  digitalRevealReviewTextInput: {
    flex: 1,
    fontSize: 14,
  },
  digitalRevealActions: {
    flexDirection: "row",
    gap: spacing.md,
    paddingTop: spacing.md,
  },
  digitalRevealCloseButton: {
    flex: 1,
    paddingVertical: spacing.md,
    borderRadius: radii.button,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  digitalRevealCloseButtonText: {
    fontSize: 14,
    fontWeight: "600",
  },
  digitalRevealSubmitButton: {
    flex: 1,
    flexDirection: "row",
    paddingVertical: spacing.md,
    borderRadius: radii.button,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs,
  },
  digitalRevealSubmitButtonText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: "600",
  },
});