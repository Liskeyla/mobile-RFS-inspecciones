import Ionicons from '@expo/vector-icons/Ionicons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { RootStackParamList } from '../../navigation/AppNavigator';

type Props = NativeStackScreenProps<RootStackParamList, 'GpsOperaciones'>;

const BLUE = '#1B3F6B';
const SCREEN_BG = '#F4F6F8';

type OperationCard = {
  id: string;
  step: string;
  title: string;
  role: string;
  relatesTo: string;
  icon: keyof typeof Ionicons.glyphMap;
  accent: string;
  iconBg: string;
  route: keyof Pick<
    RootStackParamList,
    'GpsRevision' | 'GpsReparaciones' | 'GpsInstalacion'
  >;
};

/** Orden de negocio: Revisión → Reparación (si aplica) → Instalación. */
const OPERATIONS: OperationCard[] = [
  {
    id: 'revision',
    step: '1',
    title: 'Revisión GPS',
    role: 'Primero: captura marca/modelo y verificación física del GPS.',
    relatesTo:
      'Según la marca, puede continuar a Reparación. Después se realiza la Instalación.',
    icon: 'checkmark-circle-outline',
    accent: '#0F766E',
    iconBg: '#CCFBF1',
    route: 'GpsRevision',
  },
  {
    id: 'reparacion',
    step: '2',
    title: 'Reparación GPS',
    role: 'Segundo: solo si la marca/dispositivo requiere reparación.',
    relatesTo:
      'Se abre desde Revisión cuando la marca es GLOBE TRACKER, o por cola directa. Luego sigue Instalación.',
    icon: 'construct-outline',
    accent: '#B45309',
    iconBg: '#FEF3C7',
    route: 'GpsReparaciones',
  },
  {
    id: 'instalacion',
    step: '3',
    title: 'Instalación GPS',
    role: 'Tercero: instalación / registro final del GPS en el contenedor.',
    relatesTo:
      'Cierra el flujo después de Revisión y, si aplicó, de Reparación.',
    icon: 'navigate-circle-outline',
    accent: BLUE,
    iconBg: '#DBEAFE',
    route: 'GpsInstalacion',
  },
];

/**
 * Menú Operaciones GPS.
 * Orden: Revisión → Reparación (según marca) → Instalación.
 */
export function GpsOperacionesScreen({ navigation }: Props) {
  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.heading}>Operaciones GPS</Text>
      <Text style={styles.lead}>
        El proceso empieza en Revisión. Luego Reparación solo si la marca lo requiere. Al final
        Instalación.
      </Text>

      <View style={styles.relationCard}>
        <Text style={styles.relationTitle}>Orden del flujo</Text>
        <View style={styles.flowRow}>
          <FlowNode label="1. Revisión" color="#0F766E" bg="#CCFBF1" />
          <Ionicons name="arrow-forward" size={16} color="#94A3B8" />
          <FlowNode label="2. Reparación" color="#B45309" bg="#FEF3C7" />
          <Ionicons name="arrow-forward" size={16} color="#94A3B8" />
          <FlowNode label="3. Instalación" color={BLUE} bg="#DBEAFE" />
        </View>
        <Text style={styles.flowNote}>
          En Revisión se identifica la marca. Si es{' '}
          <Text style={styles.flowStrong}>GLOBE TRACKER</Text> se repara; si no, se omite
          Reparación y se pasa a Instalación.
        </Text>
      </View>

      {OPERATIONS.map((op, index) => (
        <View key={op.id}>
          {index > 0 ? (
            <View style={styles.connector}>
              <View style={styles.connectorLine} />
              <Text style={styles.connectorTxt}>luego</Text>
              <View style={styles.connectorLine} />
            </View>
          ) : null}

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={op.title}
            accessibilityHint={op.relatesTo}
            style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
            onPress={() => navigation.navigate(op.route)}
          >
            <View style={styles.stepBadge}>
              <Text style={styles.stepBadgeTxt}>{op.step}</Text>
            </View>

            <View style={[styles.iconWrap, { backgroundColor: op.iconBg }]}>
              <Ionicons name={op.icon} size={32} color={op.accent} />
            </View>

            <View style={styles.cardBody}>
              <Text style={styles.cardTitle}>{op.title}</Text>
              <Text style={styles.cardRole}>{op.role}</Text>
              <Text style={styles.cardRelate}>{op.relatesTo}</Text>
            </View>

            <View style={styles.chevronWrap}>
              <Ionicons name="chevron-forward" size={20} color="#94A3B8" />
            </View>
          </Pressable>
        </View>
      ))}
    </ScrollView>
  );
}

function FlowNode({
  label,
  color,
  bg,
}: {
  label: string;
  color: string;
  bg: string;
}) {
  return (
    <View style={[styles.flowNode, { backgroundColor: bg, borderColor: color }]}>
      <Text style={[styles.flowNodeTxt, { color }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: SCREEN_BG },
  content: { padding: 18, paddingBottom: 40 },
  heading: {
    fontSize: 22,
    fontWeight: '800',
    color: BLUE,
    marginBottom: 8,
  },
  lead: {
    fontSize: 14,
    color: '#64748B',
    lineHeight: 20,
    marginBottom: 16,
  },
  relationCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
    marginBottom: 18,
  },
  relationTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: BLUE,
    marginBottom: 12,
  },
  flowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
    marginBottom: 12,
  },
  flowNode: {
    flex: 1,
    borderRadius: 10,
    borderWidth: 1,
    paddingVertical: 8,
    paddingHorizontal: 4,
    alignItems: 'center',
  },
  flowNodeTxt: { fontSize: 11, fontWeight: '800', textAlign: 'center' },
  flowNote: { fontSize: 12, color: '#64748B', lineHeight: 17 },
  flowStrong: { fontWeight: '800', color: '#92400E' },
  connector: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginVertical: 4,
    paddingHorizontal: 8,
  },
  connectorLine: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: '#CBD5E1' },
  connectorTxt: {
    fontSize: 10,
    fontWeight: '700',
    color: '#94A3B8',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    backgroundColor: '#fff',
    borderRadius: 16,
    paddingVertical: 16,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    minHeight: 120,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  cardPressed: {
    opacity: 0.92,
    transform: [{ scale: 0.99 }],
  },
  stepBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: BLUE,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  stepBadgeTxt: { color: '#fff', fontSize: 12, fontWeight: '800' },
  iconWrap: {
    width: 56,
    height: 56,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  cardBody: { flex: 1, paddingRight: 2 },
  cardTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 4,
  },
  cardRole: {
    fontSize: 13,
    color: '#334155',
    fontWeight: '600',
    lineHeight: 18,
    marginBottom: 6,
  },
  cardRelate: {
    fontSize: 12,
    color: '#64748B',
    lineHeight: 17,
  },
  chevronWrap: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
});
