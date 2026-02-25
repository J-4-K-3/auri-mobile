import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Image,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Feather, FontAwesome } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useAppTheme } from "../../theme";
import { spacing, colors, radii, gradients, typography, shadows } from "../../theme/tokens";

export default function Wallet() {
  const theme = useAppTheme();
  const navigation = useNavigation();
  const [balance] = useState(25.5); // Example balance

  const handleBackPress = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    }
  };

  const handleWithdrawPress = (method) => {
    if (method.available) {
      Alert.alert(
        `Withdraw via ${method.name}`,
        `Enter amount to withdraw via ${method.name}`,
        [
          { text: "Cancel", style: "cancel" },
          { text: "Continue", style: "default" },
        ]
      );
    } else {
      Alert.alert(
        `${method.name}`,
        `${method.name} withdraw method is coming soon! Stay tuned for updates.`
      );
    }
  };

  const handleShopPress = () => {
    Alert.alert("Shop", "Navigate to Shop to use your wallet balance");
  };

  const handleSharePress = () => {
    Alert.alert(
      "Share with Family & Friends",
      "Share your wallet balance with your connections"
    );
  };

  const withdrawMethods = [
    {
      id: 1,
      name: "PayPal",
      icon: "dollar-sign",
      available: true,
      description: "Instant transfer",
    },
    {
      id: 2,
      name: "Western Union",
      icon: "globe",
      available: false,
      description: "Coming soon",
    },
    {
      id: 3,
      name: "Gcash",
      icon: "smartphone",
      available: false,
      description: "Coming soon",
    },
    {
      id: 4,
      name: "Card",
      icon: "credit-card",
      available: false,
      description: "Coming soon",
    },
    {
      id: 5,
      name: "Bank",
      icon: "home",
      available: false,
      description: "Coming soon",
    },
    {
      id: 6,
      name: "More",
      icon: "plus-circle",
      available: false,
      description: "Coming soon",
    },
  ];

  return (
    <SafeAreaView
      edges={["top", "left", "right"]}
      style={{ flex: 1, backgroundColor: theme.background }}
    >
      {/* Header */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingHorizontal: spacing.lg,
          paddingVertical: spacing.md,
        }}
      >
        <TouchableOpacity
          onPress={handleBackPress}
          hitSlop={8}
          style={{
            width: 40,
            height: 40,
            borderRadius: 20,
            borderWidth: 1,
            borderColor: theme.border,
            backgroundColor: theme.card,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Feather name="arrow-left" size={20} color={theme.text} />
        </TouchableOpacity>
        <Text
          style={{
            fontSize: typography.title.fontSize,
            fontWeight: "600",
            color: theme.text,
          }}
        >
          Wallet
        </Text>
        <TouchableOpacity
          hitSlop={8}
          style={{
            width: 40,
            height: 40,
            borderRadius: 20,
            borderWidth: 1,
            borderColor: theme.border,
            backgroundColor: theme.card,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Feather name="bell" size={20} color={theme.text} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg }}
        showsVerticalScrollIndicator={false}
      >
        {/* Balance Card with Gradient */}
        <LinearGradient
          colors={gradients.warm}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{
            borderRadius: radii.card,
            padding: spacing.xl,
            ...shadows.ios,
          }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <View>
              <Text
                style={{
                  fontSize: typography.caption.fontSize,
                  fontWeight: "500",
                  color: "rgba(255,255,255,0.8)",
                  marginBottom: spacing.xs,
                }}
              >
                Total Balance
              </Text>
              <Text
                style={{
                  fontSize: 36,
                  fontWeight: "700",
                  color: colors.white,
                }}
              >
                ${balance.toFixed(2)}
              </Text>
            </View>
            <View
              style={{
                width: 56,
                height: 56,
                borderRadius: 28,
                backgroundColor: "rgba(255,255,255,0.2)",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Feather name="dollar-sign" size={28} color={colors.white} />
            </View>
          </View>

          {/* Quick Actions */}
          <View
            style={{
              flexDirection: "row",
              marginTop: spacing.xl,
              gap: spacing.md,
            }}
          >
            <TouchableOpacity
              style={{
                flex: 1,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: "rgba(255,255,255,0.2)",
                borderRadius: radii.button,
                paddingVertical: spacing.sm,
                gap: spacing.sm,
              }}
              onPress={handleShopPress}
            >
              <Feather name="shopping-bag" size={18} color={colors.white} />
              <Text
                style={{
                  fontSize: typography.caption.fontSize,
                  fontWeight: "600",
                  color: colors.white,
                }}
              >
                Shop
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={{
                flex: 1,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: "rgba(255,255,255,0.2)",
                borderRadius: radii.button,
                paddingVertical: spacing.sm,
                gap: spacing.sm,
              }}
              onPress={handleSharePress}
            >
              <Feather name="users" size={18} color={colors.white} />
              <Text
                style={{
                  fontSize: typography.caption.fontSize,
                  fontWeight: "600",
                  color: colors.white,
                }}
              >
                Share
              </Text>
            </TouchableOpacity>
          </View>
        </LinearGradient>

        {/* Earnings Section */}
        <View style={{ gap: spacing.md }}>
          <Text
            style={{
              fontSize: typography.body.fontSize,
              fontWeight: "600",
              color: theme.text,
            }}
          >
            Earnings
          </Text>

          {/* Mini Games Earnings */}
          <TouchableOpacity
            style={{
              flexDirection: "row",
              alignItems: "center",
              backgroundColor: theme.card,
              borderRadius: radii.card,
              padding: spacing.md,
              borderWidth: 1,
              borderColor: theme.border,
            }}
            onPress={() => navigation.navigate("Games")}
          >
            <View
              style={{
                width: 48,
                height: 48,
                borderRadius: 24,
                backgroundColor: "rgba(247, 110, 142, 0.15)",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Feather name="slack" size={24} color={colors.blush} />
            </View>
            <View style={{ flex: 1, marginLeft: spacing.md }}>
              <Text
                style={{
                  fontSize: typography.body.fontSize,
                  fontWeight: "600",
                  color: theme.text,
                }}
              >
                Mini Games
              </Text>
              <Text
                style={{
                  fontSize: typography.caption.fontSize,
                  color: theme.subText,
                }}
              >
                Earn from playing games
              </Text>
            </View>
            <Text
              style={{
                fontSize: typography.body.fontSize,
                fontWeight: "600",
                color: colors.success,
              }}
            >
              +$5.00
            </Text>
            <Feather
              name="chevron-right"
              size={20}
              color={theme.subText}
              style={{ marginLeft: spacing.sm }}
            />
          </TouchableOpacity>

          {/* Rewards */}
          <TouchableOpacity
            style={{
              flexDirection: "row",
              alignItems: "center",
              backgroundColor: theme.card,
              borderRadius: radii.card,
              padding: spacing.md,
              borderWidth: 1,
              borderColor: theme.border,
            }}
          >
            <View
              style={{
                width: 48,
                height: 48,
                borderRadius: 24,
                backgroundColor: "rgba(255, 193, 77, 0.15)",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Feather name="gift" size={24} color={colors.gold} />
            </View>
            <View style={{ flex: 1, marginLeft: spacing.md }}>
              <Text
                style={{
                  fontSize: typography.body.fontSize,
                  fontWeight: "600",
                  color: theme.text,
                }}
              >
                Rewards
              </Text>
              <Text
                style={{
                  fontSize: typography.caption.fontSize,
                  color: theme.subText,
                }}
              >
                Bonus rewards & incentives
              </Text>
            </View>
            <Text
              style={{
                fontSize: typography.body.fontSize,
                fontWeight: "600",
                color: colors.success,
              }}
            >
              +$20.50
            </Text>
            <Feather
              name="chevron-right"
              size={20}
              color={theme.subText}
              style={{ marginLeft: spacing.sm }}
            />
          </TouchableOpacity>
        </View>

        {/* Withdraw Methods */}
        <View style={{ gap: spacing.md }}>
          <Text
            style={{
              fontSize: typography.body.fontSize,
              fontWeight: "600",
              color: theme.text,
            }}
          >
            Withdraw Funds
          </Text>
          <View
            style={{
              flexDirection: "row",
              flexWrap: "wrap",
              gap: spacing.md,
            }}
          >
            {withdrawMethods.map((method) => (
              <TouchableOpacity
                key={method.id}
                style={{
                  width: "47%",
                  backgroundColor: theme.card,
                  borderRadius: radii.card,
                  padding: spacing.md,
                  borderWidth: 1,
                  borderColor: method.available
                    ? colors.teal
                    : theme.border,
                  alignItems: "center",
                  position: "relative",
                  overflow: "hidden",
                }}
                onPress={() => handleWithdrawPress(method)}
              >
                {!method.available && (
                  <View
                    style={{
                      position: "absolute",
                      top: 0,
                      right: 0,
                      backgroundColor: colors.warn,
                      paddingHorizontal: spacing.sm,
                      paddingVertical: spacing.xs,
                      borderBottomLeftRadius: radii.chip,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 10,
                        fontWeight: "600",
                        color: colors.slate900,
                      }}
                    >
                      SOON
                    </Text>
                  </View>
                )}
                <View
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 22,
                    backgroundColor: method.available
                      ? "rgba(57, 182, 179, 0.15)"
                      : "rgba(245, 166, 35, 0.15)",
                    alignItems: "center",
                    justifyContent: "center",
                    marginBottom: spacing.sm,
                  }}
                >
                  <Feather
                    name={method.icon}
                    size={22}
                    color={method.available ? colors.teal : colors.warn}
                  />
                </View>
                <Text
                  style={{
                    fontSize: typography.caption.fontSize,
                    fontWeight: "600",
                    color: theme.text,
                    textAlign: "center",
                  }}
                >
                  {method.name}
                </Text>
                <Text
                  style={{
                    fontSize: 11,
                    color: theme.subText,
                    textAlign: "center",
                    marginTop: 2,
                  }}
                >
                  {method.description}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Transaction History */}
        <View style={{ gap: spacing.md }}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <Text
              style={{
                fontSize: typography.body.fontSize,
                fontWeight: "600",
                color: theme.text,
              }}
            >
              Recent Transactions
            </Text>
            <TouchableOpacity>
              <Text
                style={{
                  fontSize: typography.caption.fontSize,
                  color: colors.link,
                }}
              >
                See All
              </Text>
            </TouchableOpacity>
          </View>

          <View
            style={{
              backgroundColor: theme.card,
              borderRadius: radii.card,
              borderWidth: 1,
              borderColor: theme.border,
              overflow: "hidden",
            }}
          >
            {/* Transaction 1 */}
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                padding: spacing.md,
                borderBottomWidth: 1,
                borderBottomColor: theme.border,
              }}
            >
              <View
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  backgroundColor: "rgba(46, 204, 113, 0.15)",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Feather name="arrow-down" size={20} color={colors.success} />
              </View>
              <View style={{ flex: 1, marginLeft: spacing.md }}>
                <Text
                  style={{
                    fontSize: typography.caption.fontSize,
                    fontWeight: "600",
                    color: theme.text,
                  }}
                >
                  Mini Game Reward
                </Text>
                <Text
                  style={{
                    fontSize: 11,
                    color: theme.subText,
                  }}
                >
                  Today, 2:30 PM
                </Text>
              </View>
              <Text
                style={{
                  fontSize: typography.body.fontSize,
                  fontWeight: "600",
                  color: colors.success,
                }}
              >
                +$0.50
              </Text>
            </View>

            {/* Transaction 2 */}
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                padding: spacing.md,
                borderBottomWidth: 1,
                borderBottomColor: theme.border,
              }}
            >
              <View
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  backgroundColor: "rgba(46, 204, 113, 0.15)",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Feather name="gift" size={20} color={colors.success} />
              </View>
              <View style={{ flex: 1, marginLeft: spacing.md }}>
                <Text
                  style={{
                    fontSize: typography.caption.fontSize,
                    fontWeight: "600",
                    color: theme.text,
                  }}
                >
                  Daily Bonus
                </Text>
                <Text
                  style={{
                    fontSize: 11,
                    color: theme.subText,
                  }}
                >
                  Yesterday
                </Text>
              </View>
              <Text
                style={{
                  fontSize: typography.body.fontSize,
                  fontWeight: "600",
                  color: colors.success,
                }}
              >
                +$1.00
              </Text>
            </View>

            {/* Transaction 3 */}
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                padding: spacing.md,
              }}
            >
              <View
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  backgroundColor: "rgba(255, 90, 95, 0.15)",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Feather name="arrow-up" size={20} color={colors.error} />
              </View>
              <View style={{ flex: 1, marginLeft: spacing.md }}>
                <Text
                  style={{
                    fontSize: typography.caption.fontSize,
                    fontWeight: "600",
                    color: theme.text,
                  }}
                >
                  Withdraw to PayPal
                </Text>
                <Text
                  style={{
                    fontSize: 11,
                    color: theme.subText,
                  }}
                >
                  2 days ago
                </Text>
              </View>
              <Text
                style={{
                  fontSize: typography.body.fontSize,
                  fontWeight: "600",
                  color: colors.error,
                }}
              >
                -$5.00
              </Text>
            </View>
          </View>
        </View>

        {/* Share with Family & Friends Banner */}
        <TouchableOpacity
          style={{
            flexDirection: "row",
            alignItems: "center",
            backgroundColor: "rgba(57, 182, 179, 0.1)",
            borderRadius: radii.card,
            padding: spacing.md,
            borderWidth: 1,
            borderColor: colors.teal,
          }}
          onPress={() => navigation.navigate("Connections")}
        >
          <View
            style={{
              width: 48,
              height: 48,
              borderRadius: 24,
              backgroundColor: colors.teal,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Feather name="users" size={24} color={colors.white} />
          </View>
          <View style={{ flex: 1, marginLeft: spacing.md }}>
            <Text
              style={{
                fontSize: typography.body.fontSize,
                fontWeight: "600",
                color: theme.text,
              }}
            >
              Share with Family & Friends
            </Text>
            <Text
              style={{
                fontSize: typography.caption.fontSize,
                color: theme.subText,
              }}
            >
              Split bills, send money to your connections
            </Text>
          </View>
          <Feather name="chevron-right" size={20} color={colors.teal} />
        </TouchableOpacity>

        {/* Bottom Spacing */}
        <View style={{ height: spacing.xxl }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({});

