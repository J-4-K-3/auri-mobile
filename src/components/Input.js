import React from 'react';
import { TextInput, View, Text } from 'react-native';
import { useAppTheme } from '../theme';
import { radii, spacing } from '../theme/tokens';

export const Input = React.forwardRef(({ label, error, style, ...props }, ref) => {
  const theme = useAppTheme();
  return (
    <View style={{ width: '100%' }}>
      {label ? (
        <Text style={{ color: theme.subText, marginBottom: spacing.sm, fontWeight: '500' }}>{label}</Text>
      ) : null}
      <TextInput
        ref={ref}
        placeholderTextColor={theme.subText}
        style={[
          {
            backgroundColor: theme.card,
            borderRadius: radii.input,
            padding: spacing.lg,
            borderWidth: 1,
            borderColor: error ? '#FF5A5F' : theme.border,
            color: theme.text,
          },
          style,
        ]}
        {...props}
      />
      {error ? (
        <Text style={{ color: '#FF5A5F', marginTop: spacing.xs, fontSize: 12 }}>{error}</Text>
      ) : null}
    </View>
  );
});

Input.displayName = 'Input';

