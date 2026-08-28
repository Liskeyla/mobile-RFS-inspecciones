import Ionicons from '@expo/vector-icons/Ionicons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { RootStackParamList } from '../../navigation/AppNavigator';

type Props = NativeStackScreenProps<RootStackParamList, 'ServiciosComplementarios'>;

const BLUE = '#1B3F6B';
const SCREEN_BG = '#F4F6F8';

type ServiceItem = {
  id: string;
  title: string;
  description: string;
  icon: keyof typeof Ionicons.glyphMap;
  route?: 'GpsOperaciones';
  comingSoon?: boolean;
};

const SERVICES: ServiceItem[] = [
  {
    id: 'gps',
    title: 'Servicio de GPS',
    description: 'Revisión, reparación e instalación en campo',
    icon: 'navigate-circle-outline',
    route: 'GpsOperaciones',
  },
  {
    id: 'lavado',
    title: 'Lavado especial',
    description: 'Próximamente',
    icon: 'water-outline',
    comingSoon: true,
  },
  {
    id: 'refri',
    title: 'Refrigeración adicional',
    description: 'Próximamente',
    icon: 'snow-outline',
    comingSoon: true,
  },
  {
    id: 'sellado',
    title: 'Sellado extra',
    description: 'Próximamente',
    icon: 'lock-closed-outline',
    comingSoon: true,
  },
];

/**
 * Hub de Servicios Complementarios.
 * Aquí se irán agregando todos los servicios; por ahora GPS es el activo.
 */
export function ComplementaryServicesScreen({ navigation }: Props) {
  const onPress = (item: ServiceItem) => {
    if (item.comingSoon || !item.route) {
      Alert.alert(item.title, 'Este servicio estará disponible próximamente.');
      return;
    }
    navigation.navigate(item.route);
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.head}>Servicios complementarios</Text>
      <Text style={styles.lead}>
        Seleccione el servicio. El módulo GPS está disponible; el resto se habilitará
        progresivamente.
      </Text>

      {SERVICES.map((item) => (
        <Pressable
          key={item.id}
          style={({ pressed }) => [
            styles.card,
            item.id === 'gps' && styles.cardActive,
            pressed && { opacity: 0.92 },
          ]}
          onPress={() => onPress(item)}
        >
          <View style={[styles.iconWrap, item.id === 'gps' && styles.iconWrapActive]}>
            <Ionicons
              name={item.icon}
              size={24}
              color={item.id === 'gps' ? '#fff' : BLUE}
            />
          </View>
          <View style={styles.cardBody}>
            <Text style={styles.cardTitle}>{item.title}</Text>
            <Text style={styles.cardDesc}>{item.description}</Text>
          </View>
          {item.comingSoon ? (
            <View style={styles.badge}>
              <Text style={styles.badgeTxt}>Pronto</Text>
            </View>
          ) : (
            <Ionicons name="chevron-forward" size={20} color="#64748B" />
          )}
        </Pressable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: SCREEN_BG },
  content: { padding: 18, paddingBottom: 36 },
  head: { fontSize: 20, fontWeight: '800', color: BLUE, marginBottom: 8 },
  lead: { fontSize: 14, color: '#475569', lineHeight: 20, marginBottom: 18 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  cardActive: {
    borderColor: '#93C5FD',
    backgroundColor: '#F8FBFF',
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#E8EEF4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrapActive: { backgroundColor: BLUE },
  cardBody: { flex: 1 },
  cardTitle: { fontSize: 15, fontWeight: '700', color: '#0f172a' },
  cardDesc: { fontSize: 12, color: '#64748B', marginTop: 2, lineHeight: 16 },
  badge: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  badgeTxt: { fontSize: 10, fontWeight: '700', color: '#92400E' },
});
