import React, { useEffect } from 'react';
import { View, Text } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useAppTheme } from '../../theme';

export const CreateScreen = () => {
  const navigation = useNavigation();
  const theme = useAppTheme();

  useEffect(() => {
    navigation.navigate('CreateModal');
  }, [navigation]);

  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.background }}>
      <Text style={{ color: theme.text }}>Creating something warm</Text>
    </View>
  );
};

