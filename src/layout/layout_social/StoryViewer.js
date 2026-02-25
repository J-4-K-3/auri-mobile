import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useAppTheme } from '../../theme';

export default function StoryViewer() {
  const theme = useAppTheme();

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <Text style={[styles.text, { color: theme.text }]}>Social StoryViewer - Premium Layout</Text>
      <Text style={[styles.subtext, { color: theme.subText }]}>
        This is the differentiated story viewer for Social layout
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  text: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  subtext: {
    fontSize: 16,
    textAlign: 'center',
    marginTop: 10,
  },
});