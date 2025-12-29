import { Platform } from 'react-native';
import { shadows } from './tokens';

export const shadowForPlatform = Platform.select({
  ios: shadows.ios,
  android: shadows.android,
  default: {},
});

