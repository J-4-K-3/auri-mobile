import React, { useCallback, useEffect, useState } from 'react';
import { ImageBackground, View, Text, StyleSheet } from 'react-native';
import Animated, { useSharedValue, withTiming, useAnimatedStyle, runOnJS } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar, setStatusBarStyle } from 'expo-status-bar';
import * as NavigationBar from 'expo-navigation-bar';
import { useDispatch, useSelector } from 'react-redux';
import { Button } from '../../components/Button';
import { colors, spacing } from '../../theme/tokens';
import { completeOnboarding } from '../../store/slices/authSlice';
import { selectUi } from '../../store';

const slides = [
  {
    id: 'share',
    copy: 'Share your world',
    image: require('../../../assets/photos/share_your_world.jpg'),
  },
  {
    id: 'circle',
    copy: 'Stay close with your circle',
    image: require('../../../assets/photos/your_circle.jpg'),
  },
  {
    id: 'memories',
    copy: 'Stories that fade, memories that stay',
    image: require('../../../assets/photos/stories_memories.jpg'),
  },
];

export const OnboardingScreen = ({ navigation }) => {
  const [index, setIndex] = useState(0);
  const [gettingStarted, setGettingStarted] = useState(false);
  const opacity = useSharedValue(1);
  const ui = useSelector(selectUi);
  const dispatch = useDispatch();

  const advanceSlide = useCallback(() => {
    setIndex((prev) => (prev + 1) % slides.length);
  }, []);

  useEffect(() => {
    setStatusBarStyle('light');
    NavigationBar.setBackgroundColorAsync('transparent');
    NavigationBar.setButtonStyleAsync('light');
  }, []);

  useEffect(() => {
    if (ui.reduceMotion) return undefined;
    const timer = setInterval(() => {
      opacity.value = withTiming(0, { duration: 600 }, (finished) => {
        if (!finished) return;
        runOnJS(advanceSlide)();
        opacity.value = withTiming(1, { duration: 600 });
      });
    }, 5000);
    return () => clearInterval(timer);
  }, [advanceSlide, opacity, ui.reduceMotion]);

  const animatedStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  const slide = slides[index];

  const handleGetStarted = () => {
    if (gettingStarted) {
      return;
    }
    setGettingStarted(true);
    dispatch(completeOnboarding());
    navigation.replace('Auth');
    setGettingStarted(false);
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" translucent backgroundColor="transparent" />
      <Animated.View style={[StyleSheet.absoluteFill, animatedStyle]}>
        <ImageBackground source={slide.image} style={StyleSheet.absoluteFill}>
          <LinearGradient colors={['transparent', 'rgba(15,18,32,0.9)']} style={styles.fade} />
        </ImageBackground>
      </Animated.View>
      <View style={styles.content}>
        <Text style={styles.copy}>{slide.copy}</Text>
        <View style={styles.cta}>
          <Button title="Get Started" onPress={handleGetStarted} loading={gettingStarted} />
          <Text style={styles.meta}>Auri keeps your corner of the internet warm and respectful.</Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.slate900,
  },
  fade: {
    flex: 1,
  },
  content: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xxl * 2,
    gap: spacing.xxl,
  },
  copy: {
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: '700',
    lineHeight: 36,
  },
  cta: {
    gap: spacing.lg,
  },
  meta: {
    color: 'rgba(255,255,255,0.72)',
    fontSize: 15,
  },
});

