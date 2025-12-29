import React from 'react';
import { Image, View, Text } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { radii, spacing, colors } from '../theme/tokens';

const fallbackBackgrounds = ['#FFC14D', '#FF8A65', '#F76E8E'];

const FallbackAvatar = ({ size }) => (
  <LinearGradient
    colors={fallbackBackgrounds}
    start={{ x: 0, y: 0 }}
    end={{ x: 1, y: 1 }}
    style={{
      width: size,
      height: size,
      borderRadius: size / 2,
      alignItems: 'center',
      justifyContent: 'center',
    }}
  >
    <Text style={{ color: colors.white, fontWeight: '700', fontSize: 25 }}>A</Text>
  </LinearGradient>
);

export const Avatar = ({ uri, size = 64, ring = false }) => {
  const innerSize = ring ? size - 6 : size;
  const hasUri = Boolean(uri);

  const core = hasUri ? (
    <Image
      source={{ uri }}
      style={{ width: innerSize, height: innerSize, borderRadius: innerSize / 2, borderColor: colors.black, borderWidth: 1 }}
      resizeMode="cover"
    />
  ) : (
    <FallbackAvatar size={innerSize} />
  );

  if (!ring) {
    return (
      <View style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden' }}>
        {core}
      </View>
    );
  }

  return (
    <LinearGradient
      colors={['#FFC14D', '#FF8A65', '#F76E8E']}
      style={{
        width: size,
        height: size,
        padding: spacing.xs,
        borderRadius: size / 2,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <View
        style={{
          width: innerSize,
          height: innerSize,
          borderRadius: innerSize / 2,
          overflow: 'hidden',
          backgroundColor: 'rgba(0,0,0,0.4)',
        }}
      >
        {core}
      </View>
    </LinearGradient>
  );
};
