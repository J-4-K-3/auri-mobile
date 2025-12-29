// MasonryTile.js
import React from 'react';
import { Image, Text, View, Pressable } from 'react-native';
import { Video } from 'expo-av';
import Animated, { useSharedValue, useAnimatedStyle, withTiming } from 'react-native-reanimated';
import { useAppTheme } from '../theme';
import { Card } from './Card';
import { spacing, colors } from '../theme/tokens';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export const MasonryTile = ({ item, onPress, isActive }) => {
  const theme = useAppTheme();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    scale.value = withTiming(0.98, { duration: 150 });
  };

  const handlePressOut = () => {
    scale.value = withTiming(1, { duration: 150 });
  };

  const cover = item?.media?.[0];

  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[{ marginBottom: spacing.xl }, animatedStyle]}
    >
      <Card style={{ padding: 0, overflow: 'hidden' }}>
        {cover ? (
          cover.type === 'video' ? (
            <Video
              source={{ uri: cover.uri }}
              style={{
                width: '100%',
                height: item.aspectRatio > 1 ? 220 : 180,
              }}
              shouldPlay={isActive}   // fixed: only play if active
              isLooping
              isMuted
              resizeMode="cover"
            />
          ) : (
            <Image
              source={{ uri: cover.uri }}
              resizeMode="cover"
              style={{
                width: '100%',
                height: item.aspectRatio > 1 ? 220 : 180,
              }}
            />
          )
        ) : (
          <View
            style={{
              width: '100%',
              height: 200,
              backgroundColor: colors.slate800,
            }}
          />
        )}
        <View style={{ padding: spacing.lg }}>
          <Text
            style={{
              color: theme.text,
              fontWeight: '600',
              marginBottom: spacing.sm,
            }}
            numberOfLines={2}
          >
            {item.text}
          </Text>
          {item.tags?.length ? (
            <Text
              style={{
                color: theme.subText,
                fontSize: 13,
              }}
              numberOfLines={1}
            >
              {item.tags.join(' • ')}
            </Text>
          ) : null}
        </View>
      </Card>
    </AnimatedPressable>
  );
};
