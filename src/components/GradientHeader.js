import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { gradients } from '../theme/tokens';
import { spacing } from '../theme/tokens';

export const GradientHeader = ({ title, subtitle, right }) => {
  return (
    <LinearGradient colors={gradients.warm} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.wrapper}>
      <View style={styles.content}>
        <View style={{ flex: 1 }}>
          {title ? <Text style={styles.title}>{title}</Text> : null}
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        </View>
        {right}
      </View>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xxl,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xl,
  },
  title: {
    color: '#0F1220',
    fontWeight: '700',
    fontSize: 24,
  },
  subtitle: {
    color: 'rgba(15, 18, 32, 0.72)',
    marginTop: spacing.sm,
    fontSize: 14,
  },
});

