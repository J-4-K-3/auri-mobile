import React from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { TabView, SceneMap, TabBar } from 'react-native-tab-view';
import { Feather } from '@expo/vector-icons';
import { useAppTheme } from '../../theme';
import { spacing, colors, radii } from '../../theme/tokens';

const WishlistRoute = () => {
  const theme = useAppTheme();
  return (
    <ScrollView style={styles.scene}>
      <Text style={[styles.placeholderText, { color: theme.text }]}>Wishlist items will appear here</Text>
    </ScrollView>
  );
};

const OrdersTrackingRoute = () => {
  const theme = useAppTheme();
  return (
    <ScrollView style={styles.scene}>
      <Text style={[styles.placeholderText, { color: theme.text }]}>Orders and tracking will appear here</Text>
    </ScrollView>
  );
};

const HistoryRoute = () => {
  const theme = useAppTheme();
  return (
    <ScrollView style={styles.scene}>
      <Text style={[styles.placeholderText, { color: theme.text }]}>Purchase history will appear here</Text>
    </ScrollView>
  );
};

const CartRoute = () => {
  const theme = useAppTheme();
  return (
    <ScrollView style={styles.scene}>
      <Text style={[styles.placeholderText, { color: theme.text }]}>Cart items will appear here</Text>
    </ScrollView>
  );
};

const ReceiptsRoute = () => {
  const theme = useAppTheme();
  return (
    <ScrollView style={styles.scene}>
      <Text style={[styles.placeholderText, { color: theme.text }]}>Receipts will appear here</Text>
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
    { key: 'cart', title: 'Cart' },
    { key: 'wishlist', title: 'Wishlist' },
    { key: 'ordersTracking', title: 'Orders' },
    { key: 'history', title: 'History' },
    { key: 'receipts', title: 'Receipts' },
  ]);

  const renderTabBar = props => (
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
      edges={['top', 'left', 'right']}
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
        <Text style={[styles.headerTitle, { color: theme.text }]}>Store Center</Text>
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
  placeholderText: {
    textAlign: 'center',
    marginTop: spacing.xl,
    fontSize: 16,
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
});
