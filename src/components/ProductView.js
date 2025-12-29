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
import { useAppTheme } from "../theme";
import { Button } from "./Button";
import { colors, spacing, radii } from "../theme/tokens";
import styles from "./ProductStyles";

export const ProductView = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const theme = useAppTheme();
  const { product } = route.params;

  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [selectedSize, setSelectedSize] = useState("M");
  const [selectedColor, setSelectedColor] = useState(
    product?.colors?.[0] || "Black"
  );
  const [quantity, setQuantity] = useState(1);
  const [showBottomSheet, setShowBottomSheet] = useState(false);

  // Sample sizes
  const sizes = ["S", "M", "MD", "L", "XL"];

  // Sample colors (you can expand this based on product data)
  const availableColors = product?.colors || ["Black", "White", "Blue", "Red"];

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

  const totalPrice = (product?.price || 0) * quantity;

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
                  ${product?.price?.toFixed(2)}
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
                          ${product?.price?.toFixed(2)}
                        </Text>
                        <Text
                          style={[
                            styles.originalPrice,
                            { color: theme.subText },
                          ]}
                        >
                          ${(product?.price * 1.2)?.toFixed(2)}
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
                            Premium Quality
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
                            Comfortable Fit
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
                            Durable Material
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
                      {sizes.map((size) => (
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
                          <Text
                            style={[
                              styles.colorCardText,
                              selectedColor === color &&
                                styles.selectedColorCardText,
                            ]}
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
                        Free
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
                        1 Year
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
                        {product?.discount ? `${product.discount}% OFF` : "No"}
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
                        ${totalPrice.toFixed(2)}
                      </Text>
                    </View>
                    <Button
                      title="Add to cart"
                      onPress={() => {
                        handleAddToCart;
                        console.log("Added to cart:", {
                          product,
                          size: selectedSize,
                          color: selectedColor,
                          quantity,
                        });
                        setShowBottomSheet(false);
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
