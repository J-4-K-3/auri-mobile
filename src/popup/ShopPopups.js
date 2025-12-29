import {
  View,
  Text,
  StyleSheet,
  Pressable,
  TextInput,
  ScrollView,
  Switch,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useAppTheme } from "../theme";
import { colors, spacing, radii } from "../theme/tokens";
import { Button } from "../components/Button";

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

  if (!showPreferences) return null;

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
});