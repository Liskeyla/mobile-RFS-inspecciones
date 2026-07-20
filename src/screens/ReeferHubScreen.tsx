import Ionicons from '@expo/vector-icons/Ionicons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { RootStackParamList } from '../navigation/AppNavigator';

type Props = NativeStackScreenProps<RootStackParamList, 'ModuloReefer'>;

const BLUE = '#1B3F6B';

type Row = {
  title: string;
  route: keyof Pick<
    RootStackParamList,
    | 'PtiInicioCola'
    | 'PtiRegistroCola'
    | 'PtiEstimacion'
    | 'PtiSeteoTemperatura'
    | 'PtiEstanqueidad'
    | 'PtiPostRepairInicioCola'
    | 'PtiPostRepair'
  >;
};

const ROWS: Row[] = [
  { title: 'Inicio de PTI', route: 'PtiInicioCola' },
  { title: 'Registro de PTI', route: 'PtiRegistroCola' },
  { title: 'Registro de Estimación', route: 'PtiEstimacion' },
  { title: 'Registro de Seteo de temperatura', route: 'PtiSeteoTemperatura' },
  { title: 'Registro de Estanqueidad', route: 'PtiEstanqueidad' },
  { title: 'Inicio de PTI Post Repair', route: 'PtiPostRepairInicioCola' },
  { title: 'Registro de PTI de Post Repair', route: 'PtiPostRepair' },
];

export function ReeferHubScreen({ navigation }: Props) {
  const go = (route: Row['route']) => {
    switch (route) {
      case 'PtiInicioCola':
        navigation.navigate('PtiInicioCola');
        break;
      case 'PtiRegistroCola':
        navigation.navigate('PtiRegistroCola');
        break;
      case 'PtiEstimacion':
        navigation.navigate('PtiEstimacion');
        break;
      case 'PtiSeteoTemperatura':
        navigation.navigate('PtiSeteoTemperatura');
        break;
      case 'PtiEstanqueidad':
        navigation.navigate('PtiEstanqueidad');
        break;
      case 'PtiPostRepairInicioCola':
        navigation.navigate('PtiPostRepairInicioCola');
        break;
      case 'PtiPostRepair':
        navigation.navigate('PtiPostRepair');
        break;
      default:
        break;
    }
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.heading}>Módulo Reefer · flujo PTI</Text>
      <Text style={styles.sub}>
        Los contenedores que completan despacho o inspecciones pendientes ingresan a la cola de Inicio de
        PTI; luego a cola de Registro de PTI (formulario completo).
      </Text>
      <View style={styles.block}>
        {ROWS.map((row) => (
          <Pressable
            key={row.title}
            style={({ pressed }) => [styles.row, pressed && { opacity: 0.92 }]}
            onPress={() => go(row.route)}
          >
            <Text style={styles.rowText}>{row.title}</Text>
            <Ionicons name="chevron-forward" size={22} color="#64748B" />
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#fff' },
  content: { padding: 18, paddingBottom: 36 },
  heading: { fontSize: 18, fontWeight: '800', color: '#111', marginBottom: 8 },
  sub: { fontSize: 13, color: '#475569', lineHeight: 19, marginBottom: 18 },
  block: { borderRadius: 12, borderWidth: StyleSheet.hairlineWidth, borderColor: '#E2E8F0' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 18,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E2E8F0',
  },
  rowText: { flex: 1, fontSize: 15, color: BLUE, fontWeight: '600' },
});
