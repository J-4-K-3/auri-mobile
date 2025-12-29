import React from 'react';
import { View, Pressable, Text } from 'react-native';
import { useAppTheme } from '../theme';
import { radii, spacing, colors } from '../theme/tokens';

export const SegmentedControl = ({ options, value, onChange }) => {
  const theme = useAppTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        backgroundColor: theme.card,
        padding: spacing.xs,
        borderRadius: radii.pill,
        borderWidth: 1,
        borderColor: theme.border,
      }}
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            style={{
              flex: 1,
              paddingVertical: spacing.sm,
              borderRadius: radii.pill,
              backgroundColor: active ? colors.peach : 'transparent',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text style={{ color: active ? '#fff' : theme.text, fontWeight: '600' }}>{option.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
};

