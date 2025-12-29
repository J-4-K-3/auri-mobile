import React from 'react';
import { Pressable, Text } from 'react-native';
import { useAppTheme } from '../theme';
import { colors, radii, spacing } from '../theme/tokens';

export const Chip = ({ label, active = false, onPress, style }) => {
  const theme = useAppTheme();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        {
          paddingHorizontal: spacing.lg,
          paddingVertical: spacing.sm,
          borderRadius: radii.chip,
          backgroundColor: active ? colors.peach : theme.card,
          borderWidth: 1,
          borderColor: active ? colors.blush : theme.border,
          opacity: pressed ? 0.9 : 1,
        },
        style,
      ]}
    >
      <Text
        style={{
          color: active ? colors.white : theme.text,
          fontWeight: active ? '600' : '500',
          fontSize: 14,
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
};

