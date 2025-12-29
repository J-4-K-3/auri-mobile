import React from 'react';
import { Pressable, Text, View, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useAppTheme } from '../theme';
import { colors, radii, spacing } from '../theme/tokens';

const gradientMap = {
  primary: ['#FFC14D', '#FF8A65', '#F76E8E'],
  subtle: ['rgba(255, 138, 101, 0.7)', 'rgba(247, 110, 142, 0.85)'],
};

export const Button = ({
  title,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  style,
  accessory,
}) => {
  const theme = useAppTheme();

  const content = (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: spacing.lg,
        paddingHorizontal: spacing.xl,
        borderRadius: radii.pill,
        gap: spacing.md,
      }}
    >
      {loading ? (
        <ActivityIndicator color={colors.white} />
      ) : (
        <>
          <Text
            style={{
              color: variant === 'ghost' ? theme.text : colors.white,
              fontWeight: '600',
              fontSize: 16,
            }}
          >
            {title}
          </Text>
          {accessory}
        </>
      )}
    </View>
  );

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [{ opacity: pressed ? 0.9 : 1 }, style]}
    >
      {variant === 'primary' ? (
        <LinearGradient colors={gradientMap.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: radii.pill }}>
          {content}
        </LinearGradient>
      ) : variant === 'subtle' ? (
        <LinearGradient
          colors={gradientMap.subtle}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ borderRadius: radii.pill }}
        >
          {content}
        </LinearGradient>
      ) : (
        <View
          style={{
            borderRadius: radii.pill,
            borderWidth: 1,
            borderColor: theme.border,
          }}
        >
          {content}
        </View>
      )}
    </Pressable>
  );
};

