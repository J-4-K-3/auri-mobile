import React, { useState, useCallback, useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Dimensions,
  Image,
  TextInput,
} from "react-native";
import { BlurView } from "expo-blur";
import { StatusBar } from "expo-status-bar";
import { Feather } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import * as Location from "expo-location";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Extrapolate,
} from "react-native-reanimated";
import {
  PanGestureHandler,
  GestureHandlerRootView,
} from "react-native-gesture-handler";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSelector } from "react-redux";
import { useAppTheme } from "../theme";
import { colors, spacing, radii } from "../theme/tokens";
import { updateUserEdges } from "../lib/usersApi";

const { width: screenWidth, height: screenHeight } = Dimensions.get("window");

const SHOP_INTRO_KEY = "shop_intro_completed";

// Mock product images for the intro
const INTRO_PRODUCTS = [
  {
    id: "1",
    image: require("../../assets/photos/shop_image_1.jpg"),
    category: "Clothing",
  },
  {
    id: "2",
    image: require("../../assets/photos/shop_image_2.jpg"),
    category: "Lifestyle",
  },
  {
    id: "3",
    image: require("../../assets/photos/shop_image_3.jpg"),
    category: "Accessories",
  },
  {
    id: "4",
    image: require("../../assets/photos/digital_item_1.jpg"),
    category: "Voucher",
  },
  {
    id: "5",
    image: require("../../assets/photos/digital_item_2.jpg"),
    category: "Sales",
  },
];

export const ShopIntroFlow = () => {
  const theme = useAppTheme();
  const navigation = useNavigation();
  const auth = useSelector((state) => state.auth);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isCompleting, setIsCompleting] = useState(false);
  const [address, setAddress] = useState("");
  const [loadingLocation, setLoadingLocation] = useState(false);

  // Animation values
  const translateX = useSharedValue(0);
  const opacity = useSharedValue(1);
  const cardOpacity = useSharedValue(0);
  const cardTranslateY = useSharedValue(50);
  const isDragging = useSharedValue(false);

  // Clean image carousel animation values - ONE source of truth
  const imageTranslateX = useSharedValue(0);
  const imageIndex = useSharedValue(0);

  // Auto-swiping for product images with clean logic
  useEffect(() => {
    const id = setInterval(() => {
      imageIndex.value = (imageIndex.value + 1) % INTRO_PRODUCTS.length;

      imageTranslateX.value = withTiming(-imageIndex.value * screenWidth, {
        duration: 600,
      });
    }, 4000);

    return () => clearInterval(id);
  }, []);

  // Initialize animations
  useEffect(() => {
    // Animate card in
    cardOpacity.value = withTiming(1, { duration: 800 });
    cardTranslateY.value = withTiming(0, { duration: 800 });
  }, []);

  const completeIntro = useCallback(async () => {
    try {
      setIsCompleting(true);
      await AsyncStorage.setItem(SHOP_INTRO_KEY, "true");

      // Save address to user collection if user is authenticated and address is provided
      if (auth?.userId && address?.trim()) {
        try {
          await updateUserEdges(auth.userId, { address: address.trim() });
          console.log("Address saved successfully for user:", auth.userId);
        } catch (addressError) {
          console.error(
            "Error saving address to user collection:",
            addressError
          );
          // Continue with the flow even if address save fails
        }
      }

      // Fade out animation
      opacity.value = withTiming(0, { duration: 500 });

      setTimeout(() => {
        navigation.navigate("ShopScreen");
      }, 500);
    } catch (error) {
      console.error("Error saving intro completion:", error);
      navigation.navigate("ShopScreen");
    }
  }, [navigation, opacity, auth.userId, address]);

  const nextSlide = useCallback(() => {
    if (currentSlide < 3) {
      // Slide 2 and 3 have card slide-in animation from right
      cardOpacity.value = 0;
      cardTranslateY.value = 50;

      setTimeout(() => {
        setCurrentSlide((prev) => prev + 1);
        cardOpacity.value = withTiming(1, { duration: 500 });
        cardTranslateY.value = withTiming(0, { duration: 500 });
      }, 100);
    } else {
      // Last slide, complete intro
      completeIntro();
    }
  }, [currentSlide, cardOpacity, cardTranslateY, completeIntro]);

  const prevSlide = useCallback(() => {
    if (currentSlide > 0) {
      cardOpacity.value = 0;
      cardTranslateY.value = 50;

      setTimeout(() => {
        setCurrentSlide((prev) => prev - 1);
        cardOpacity.value = withTiming(1, { duration: 500 });
        cardTranslateY.value = withTiming(0, { duration: 500 });
      }, 100);
    }
  }, [currentSlide, cardOpacity, cardTranslateY]);

  const skipIntro = useCallback(async () => {
    await completeIntro();
  }, [completeIntro]);

  const cardAnimatedStyle = useAnimatedStyle(() => ({
    opacity: cardOpacity.value,
    transform: [{ translateY: cardTranslateY.value }],
  }));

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
        }, ${addressInfo.country || ""}`;
        setAddress(formattedAddress.trim());
      }
    } catch (error) {
      console.error("Error fetching location:", error);
      alert("Could not fetch location. Please enter manually.");
    } finally {
      setLoadingLocation(false);
    }
  };

  const renderSlide1 = () => (
    <Animated.View style={[styles.card, cardAnimatedStyle]}>
      <BlurView intensity={20} tint="dark" style={styles.glassCard}>
        <View style={styles.cardContent}>
          <Feather name="shopping-bag" size={48} color={colors.peach} />
          <Text style={[styles.cardTitle, { color: 'white' }]}>
            Welcome to Auri Shop
          </Text>
          <Text style={[styles.cardSubtitle, { color: colors.slate100 }]}>
            Discover curated pieces that feel like home. From local favorites to
            global treasures.
          </Text>

          <Pressable
            style={[styles.primaryButton, { backgroundColor: colors.peach }]}
            onPress={nextSlide}
          >
            <Text style={styles.primaryButtonText}>Next</Text>
            <View style={styles.buttonIconSpacing} />
            <Feather name="arrow-right" size={16} color={colors.white} />
          </Pressable>
        </View>
      </BlurView>
    </Animated.View>
  );

  const renderSlide2 = () => (
    <Animated.View style={[styles.card, cardAnimatedStyle]}>
      <BlurView intensity={20} tint="dark" style={styles.glassCard}>
        <View style={styles.cardContent}>
          <Feather name="map-pin" size={48} color={colors.peach} />
          <Text style={[styles.cardTitle, { color: 'white' }]}>
            Delivery Address
          </Text>
          <Text style={[styles.cardSubtitle, { color: colors.slate100 }]}>
            Enter your delivery address for faster, more accurate shopping
          </Text>
          <TextInput
            style={[
              styles.textInput,
              { borderColor: colors.slate100, color: theme.text },
            ]}
            placeholder="Enter your delivery address"
            placeholderTextColor={colors.slate100}
            value={address}
            onChangeText={setAddress}
            multiline
          />
          <Pressable
            style={styles.getLocation}
            onPress={getCurrentLocation}
            disabled={loadingLocation}
          >
            <Text style={styles.getLocationText}>
              {loadingLocation ? "Locating..." : "Use Current Location"}
            </Text>
          </Pressable>
          <View style={styles.buttonRow}>
            <Pressable
              style={[styles.secondaryButton, { borderColor: theme.border }]}
              onPress={skipIntro}
            >
              <Text style={[styles.secondaryButtonText, { color: 'white' }]}>
                Skip
              </Text>
            </Pressable>

            <Pressable
              style={[styles.primaryButton, { backgroundColor: colors.peach }]}
              onPress={nextSlide}
            >
              <Text style={styles.primaryButtonText}>Next</Text>
              <View style={styles.buttonIconSpacing} />
              <Feather name="arrow-right" size={16} color={colors.white} />
            </Pressable>
          </View>
        </View>
      </BlurView>
    </Animated.View>
  );

  const renderSlide3 = () => (
    <Animated.View style={[styles.card, cardAnimatedStyle]}>
      <BlurView intensity={20} tint="dark" style={styles.glassCard}>
        <View style={styles.cardContent}>
          <Feather name="info" size={48} color={colors.peach} />
          <Text style={[styles.cardTitle, { color: 'white' }]}>
            What Auri Shop has
          </Text>
          <Text style={[styles.cardSubtitle, { color: colors.slate100 }]}>
            Two ways to get what you like:
          </Text>

          <View style={styles.featureList}>
            <View style={styles.featureItem}>
              <Feather name="shopping-bag" size={20} color={colors.peach} />
              <View style={styles.featureText}>
                <Text style={[styles.featureTitle, { color: 'white' }]}>
                  Shop
                </Text>
                <Text
                  style={[
                    styles.featureDescription,
                    { color: colors.slate100 },
                  ]}
                >
                  Buy items that you love shipped to your doorstep
                </Text>
              </View>
            </View>
            <View style={styles.featureItem}>
              <Feather name="globe" size={20} color={colors.peach} />
              <View style={styles.featureText}>
                <Text style={[styles.featureTitle, { color: 'white' }]}>
                  Digital
                </Text>
                <Text
                  style={[
                    styles.featureDescription,
                    { color: colors.slate100 },
                  ]}
                >
                  Buy items you love using online
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.buttonRow}>
            <Pressable
              style={[styles.secondaryButton, { borderColor: theme.border }]}
              onPress={prevSlide}
            >
              <Feather name="arrow-left" size={16} color='white' />
              <Text style={[styles.secondaryButtonText, { color: 'white' }]}>
                Previous
              </Text>
            </Pressable>

            <Pressable
              style={[styles.primaryButton, { backgroundColor: colors.peach }]}
              onPress={nextSlide}
            >
              <Text style={styles.primaryButtonText}>Next</Text>
            </Pressable>
          </View>
        </View>
      </BlurView>
    </Animated.View>
  );

  const renderSlide4 = () => (
    <Animated.View style={[styles.card, cardAnimatedStyle]}>
      <BlurView intensity={20} tint="dark" style={styles.glassCard}>
        <View style={styles.cardContent}>
          <Feather name="info" size={48} color={colors.peach} />
          <Text style={[styles.cardTitle, { color: 'white' }]}>
            How Auri Shop Works
          </Text>
          <Text style={[styles.cardSubtitle, { color: colors.slate100 }]}>
            Two ways to get your favorites:
          </Text>

          <View style={styles.featureList}>
            <View style={styles.featureItem}>
              <Feather name="home" size={20} color={colors.peach} />
              <View style={styles.featureText}>
                <Text style={[styles.featureTitle, { color: 'white' }]}>
                  Local
                </Text>
                <Text
                  style={[
                    styles.featureDescription,
                    { color: colors.slate100 },
                  ]}
                >
                  Faster delivery from nearby stores
                </Text>
              </View>
            </View>
            <View style={styles.featureItem}>
              <Feather name="globe" size={20} color={colors.peach} />
              <View style={styles.featureText}>
                <Text style={[styles.featureTitle, { color: 'white' }]}>
                  Global
                </Text>
                <Text
                  style={[
                    styles.featureDescription,
                    { color: colors.slate100 },
                  ]}
                >
                  Wider variety from around the world
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.buttonRow}>
            <Pressable
              style={[styles.secondaryButton, { borderColor: theme.border }]}
              onPress={prevSlide}
            >
              <Feather name="arrow-left" size={16} color='white' />
              <Text style={[styles.secondaryButtonText, { color: 'white' }]}>
                Previous
              </Text>
            </Pressable>

            <Pressable
              style={[styles.primaryButton, { backgroundColor: colors.peach }]}
              onPress={completeIntro}
            >
              <Text style={styles.primaryButtonText}>Finish</Text>
            </Pressable>
          </View>
        </View>
      </BlurView>
    </Animated.View>
  );

  const renderCurrentSlide = () => {
    switch (currentSlide) {
      case 0:
        return renderSlide1();
      case 1:
        return renderSlide2();
      case 2:
        return renderSlide3();
      case 3:
        return renderSlide4();
      default:
        return null;
    }
  };

  // Image carousel animated style
  const imageAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: imageTranslateX.value }],
  }));

  return (
    <GestureHandlerRootView style={styles.container}>
      <Animated.View style={[styles.container, { opacity }]}>
        <StatusBar hidden />

        {/* Smooth Image Carousel */}
        <View style={styles.carouselViewport}>
          <PanGestureHandler
            onGestureEvent={(event) => {
              const { translationX, state } = event.nativeEvent;
              if (state === 3) {
                if (Math.abs(translationX) > 50) {
                  if (translationX < 0) {
                    imageIndex.value =
                      (imageIndex.value + 1) % INTRO_PRODUCTS.length;
                  } else {
                    imageIndex.value =
                      (imageIndex.value - 1 + INTRO_PRODUCTS.length) %
                      INTRO_PRODUCTS.length;
                  }
                }

                imageTranslateX.value = withTiming(
                  -imageIndex.value * screenWidth,
                  { duration: 450 }
                );
              } else {
                imageTranslateX.value =
                  translationX - imageIndex.value * screenWidth;
              }
            }}
            onGestureBegin={() => {
              isDragging.value = true;
            }}
            onGestureEnd={() => {
              isDragging.value = false;
            }}
          >
            <Animated.View
              style={[styles.imageCarouselContainer, imageAnimatedStyle]}
            >
              {INTRO_PRODUCTS.map((product) => (
                <Image
                  key={product.id}
                  source={product.image}
                  style={styles.backgroundImage}
                  resizeMode="cover"
                />
              ))}
            </Animated.View>
          </PanGestureHandler>
        </View>

        {/* Content */}
        <View style={styles.carouselOverlay} pointerEvents="box-none">
          <View style={styles.content}>{renderCurrentSlide()}</View>
        </View>
      </Animated.View>
    </GestureHandlerRootView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  carouselViewport: {
    width: screenWidth,
    height: screenHeight, // fullscreen height
    overflow: "hidden",
    alignSelf: "stretch",
  },

  imageCarouselContainer: {
    flexDirection: "row",
    width: screenWidth * INTRO_PRODUCTS.length,
    height: screenHeight,
  },

  backgroundImage: {
    width: screenWidth,
    height: "100%",
  },

  overlay: {
    position: "absolute",
    width: screenWidth,
    height: screenHeight,
    top: 0,
    left: 0,
  },
  carouselOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: "flex-end",
  },
  content: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 48, // adjust to taste
    alignItems: "center",
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xl,
  },
  card: {
    width: "100%",
    maxWidth: 350,
    maxHeight: screenHeight * 0.55,
  },
  // reduce/remove marginTop that made card huge
  glassCard: {
    borderRadius: radii.card,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
    marginTop: 0,
    width: "100%",
    maxWidth: 350,
  },
  cardContent: {
    padding: spacing.xxl,
    alignItems: "center",
    gap: spacing.lg,
  },
  cardTitle: {
    fontSize: 24,
    fontWeight: "700",
    textAlign: "center",
  },
  cardSubtitle: {
    fontSize: 16,
    textAlign: "center",
    lineHeight: 22,
  },
  textInput: {
    borderWidth: 1,
    borderRadius: radii.input,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    width: "100%",
    height: 48,
  },
  getLocation: {
    height: 48,
    width: "100%",
    borderWidth: 1,
    borderColor: colors.slate100,
    borderRadius: radii.input,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  getLocationText: {
    fontSize: 14,
    color: colors.slate100,
    textAlign: "center",
  },
  privacyNote: {
    fontSize: 12,
    textAlign: "center",
    fontStyle: "italic",
  },
  featureList: {
    width: "100%",
    gap: spacing.md,
  },
  featureItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.md,
  },
  featureText: {
    flex: 1,
  },
  featureTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 2,
  },
  featureDescription: {
    fontSize: 14,
    lineHeight: 20,
  },
  buttonRow: {
    flexDirection: "row",
    gap: spacing.md,
    width: "100%",
  },
  primaryButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.button,
  },
  primaryButtonText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: "600",
  },
  buttonIconSpacing: {
    width: spacing.sm,
  },
  secondaryButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.button,
    borderWidth: 1,
  },

  secondaryButtonText: {
    fontSize: 16,
    fontWeight: "600",
  },
});

export default ShopIntroFlow;
