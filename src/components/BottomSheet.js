import React from 'react';
import { Dimensions, View, Pressable } from 'react-native';
import Animated, { useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppTheme } from '../theme';
import { radii, spacing } from '../theme/tokens';

const { height } = Dimensions.get('window');

export const BottomSheet = ({ visible, onClose, children }) => {
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const animated = useAnimatedStyle(() => ({
    transform: [
      {
        translateY: withSpring(visible ? 0 : height, {
          damping: 18,
          stiffness: 150,
        }),
      },
    ],
  }));

  if (!visible) return null;

  return (
    <View
      style={{
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        top: 0,
        backgroundColor: 'rgba(15, 18, 32, 0.64)',
        justifyContent: 'flex-end',
      }}
    >
      <Pressable style={{ flex: 1 }} onPress={onClose} />
      <Animated.View
        style={[
          {
            backgroundColor: theme.card,
            paddingBottom: insets.bottom + spacing.xl,
            paddingHorizontal: spacing.xl,
            paddingTop: spacing.xl,
            borderTopLeftRadius: radii.card,
            borderTopRightRadius: radii.card,
          },
          animated,
        ]}
      >
        {children}
      </Animated.View>
    </View>
  );
};

