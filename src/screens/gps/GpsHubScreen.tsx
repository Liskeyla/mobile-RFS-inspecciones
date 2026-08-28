import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useEffect } from 'react';
import { View } from 'react-native';

import type { RootStackParamList } from '../../navigation/AppNavigator';

type Props = NativeStackScreenProps<RootStackParamList, 'GpsHub'>;

/**
 * Redirige a Operaciones GPS. Los catálogos ya no forman parte del flujo de campo.
 */
export function GpsHubScreen({ navigation }: Props) {
  useEffect(() => {
    navigation.replace('GpsOperaciones');
  }, [navigation]);

  return <View style={{ flex: 1, backgroundColor: '#F4F6F8' }} />;
}
