import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../auth/AuthContext';
import { resolveDemoProfile } from '../auth/webProfileStorage';
import { RootStackParamList } from '../navigation/AppNavigator';

type Props = NativeStackScreenProps<RootStackParamList, 'Modulo'>;

export function ModuloScreen({ route, navigation }: Props) {
  const { profile } = useAuth();
  const { title } = route.params;
  const listDemoLabel =
    resolveDemoProfile(profile) === 'rfs3'
      ? 'Ir a Inspecciones Dry (demo)'
      : 'Ir a Inspecciones Reefer (demo)';

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.body}>
        Módulo en construcción. Aquí enlazaremos el flujo real y el backend.
      </Text>
      <Pressable
        style={styles.button}
        onPress={() => navigation.navigate('InspeccionesDry')}
      >
        <Text style={styles.buttonText}>{listDemoLabel}</Text>
      </Pressable>
      <Pressable style={[styles.button, styles.secondary]} onPress={() => navigation.navigate('MenuPrincipal')}>
        <Text style={[styles.buttonText, styles.secondaryText]}>Menú principal</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', padding: 16, justifyContent: 'center', gap: 12 },
  title: { fontSize: 24, fontWeight: '700', color: '#1E293B' },
  body: { fontSize: 15, color: '#334155', lineHeight: 22 },
  button: {
    marginTop: 8,
    backgroundColor: '#1D4E89',
    borderRadius: 8,
    paddingVertical: 12,
  },
  secondary: { backgroundColor: '#E2E8F0' },
  buttonText: { textAlign: 'center', color: '#fff', fontWeight: '600' },
  secondaryText: { color: '#334155' },
});
