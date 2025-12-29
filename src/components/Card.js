import React from 'react';
import { View } from 'react-native';
import { useAppTheme } from '../theme';
import { radii, spacing } from '../theme/tokens';
import { shadowForPlatform } from '../theme/shadows';

export const Card = ({ children, style }) => {
  const theme = useAppTheme();
  return (
    <View
      style={[
        {
          backgroundColor: theme.card,
          borderRadius: radii.card,
          padding: spacing.xl,
          borderWidth: 1,
          borderColor: theme.border,
          ...shadowForPlatform,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
};

