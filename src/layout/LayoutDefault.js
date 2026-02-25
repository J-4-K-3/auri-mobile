import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useAppTheme } from '../theme';

// This is the default Auri layout - it simply returns the children
// which will be the MainTabs navigator
export const LayoutDefault = ({ children }) => {
  const theme = useAppTheme();

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});

export default LayoutDefault;

