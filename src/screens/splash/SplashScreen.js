import React, { useEffect, useCallback } from 'react';
import { Text, View, StyleSheet } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withRepeat, withTiming } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar, setStatusBarHidden } from 'expo-status-bar';
import * as NavigationBar from 'expo-navigation-bar';
import { useSelector, useDispatch } from 'react-redux';
import { useFocusEffect } from '@react-navigation/native';
import { colors } from '../../theme/tokens';
import { selectAuth } from '../../store';
import { setLoading } from '../../store/slices/uiSlice';

const WAVE_WIDTH = 240;
const SPLASH_NAV_COLOR = colors.peach;

export const SplashScreen = ({ navigation }) => {
  const auth = useSelector(selectAuth);
  const dispatch = useDispatch();
  const shimmer = useSharedValue(-WAVE_WIDTH);

  useFocusEffect(
    useCallback(() => {
      NavigationBar.setBackgroundColorAsync(SPLASH_NAV_COLOR).catch(() => undefined);
      NavigationBar.setButtonStyleAsync('light').catch(() => undefined);

      return () => {
        NavigationBar.setButtonStyleAsync('light').catch(() => undefined);
      };
    }, [])
  );

  useEffect(() => {
    setStatusBarHidden(true, 'fade');
    NavigationBar.setBackgroundColorAsync(SPLASH_NAV_COLOR).catch(() => undefined);
    NavigationBar.setButtonStyleAsync('light').catch(() => undefined);

    shimmer.value = withRepeat(withTiming(WAVE_WIDTH * 2, { duration: 2500 }), -1, false);

    const timeout = setTimeout(() => {
      dispatch(setLoading(false));
      const nextRoute = !auth.onboardingDone
        ? 'Onboarding'
        : auth.isAuthenticated
        ? 'Main'
        : 'Auth';
      navigation.replace(nextRoute);
      setStatusBarHidden(false, 'fade');
    }, 10000);

    return () => {
      clearTimeout(timeout);
      setStatusBarHidden(false, 'fade');
    };
  }, [auth, navigation, dispatch, shimmer]);

  const waveStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shimmer.value }],
  }));

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#FFC14D', '#FF8A65', '#F76E8E']} style={styles.gradient}>
        <View style={styles.logoContainer}>
          <Text style={styles.logo}>Auri</Text>
          <Text style={styles.tagline}>A calm place to share your world.</Text>
        </View>
        <Animated.View style={[styles.wave, waveStyle]}>
          <LinearGradient colors={['rgba(255,255,255,0.2)', 'rgba(255,255,255,0.05)']} style={styles.waveFill} />
        </Animated.View>
        <StatusBar hidden style="light" />
      </LinearGradient>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.gold,
  },
  gradient: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoContainer: {
    alignItems: 'center',
    gap: 12,
  },
  logo: {
    fontSize: 42,
    fontWeight: '700',
    color: colors.slate900,
    letterSpacing: 4,
  },
  tagline: {
    color: 'rgba(15,18,32,0.7)',
    fontSize: 16,
  },
  wave: {
    position: 'absolute',
    width: WAVE_WIDTH,
    height: WAVE_WIDTH,
    bottom: 120,
    opacity: 0.4,
  },
  waveFill: {
    flex: 1,
    borderRadius: WAVE_WIDTH,
  },
});
