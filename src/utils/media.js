import { Platform } from 'react-native';

export const shouldAutoplay = ({ reduceMotion, dataSaver }) => {
  if (reduceMotion || dataSaver) return false;
  if (Platform.OS === 'android' && Platform.Version < 26) return false;
  return true;
};

export const buildMediaKey = (uri) => uri.split('/').pop();

