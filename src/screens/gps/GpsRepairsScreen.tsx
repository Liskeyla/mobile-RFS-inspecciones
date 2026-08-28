import Ionicons from '@expo/vector-icons/Ionicons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import {
  GPS_REPAIR_QUEUE,
  type GpsRepairPriority,
  type GpsRepairQueueItem,
  type GpsRepairQueueStatus,
} from '../../data/gpsMock';
import type { RootStackParamList } from '../../navigation/AppNavigator';

type Props = NativeStackScreenProps<RootStackParamList, 'GpsReparaciones'>;

const BLUE = '#1B3F6B';
const SCREEN_BG = '#F4F6F8';

function statusStyle(estado: GpsRepairQueueStatus) {
  switch (estado) {
    case 'En reparación':
      return { bg: '#DBEAFE', fg: '#1D4ED8' };
    case 'Espera repuesto':
      return { bg: '#FEF3C7', fg: '#B45309' };
    case 'Finalizada':
      return { bg: '#D1FAE5', fg: '#065F46' };
    case 'Pendiente':
    default:
      return { bg: '#E2E8F0', fg: '#475569' };
  }
}

function priorityStyle(prioridad: GpsRepairPriority) {
  switch (prioridad) {
    case 'Alta':
      return { bg: '#FEE2E2', fg: '#B91C1C' };
    case 'Media':
      return { bg: '#FFEDD5', fg: '#C2410C' };
    case 'Baja':
    default:
      return { bg: '#F1F5F9', fg: '#64748B' };
  }
}

/** Solo pendientes / activas — no finalizadas en la cola operativa. */
function isActiveInQueue(estado: GpsRepairQueueStatus) {
  return estado !== 'Finalizada';
}

/**
 * Cola de contenedores pendientes de Reparación GPS.
 * Solo proceso de reparación — sin revisiones ni instalaciones.
 */
export function GpsRepairsScreen({ navigation }: Props) {
  const [query, setQuery] = useState('');
  const items = useMemo(
    () => GPS_REPAIR_QUEUE.filter((r) => isActiveInQueue(r.estadoReparacion)),
    []
  );

  const filtered = useMemo(() => {
    const q = query.trim().toUpperCase();
    if (!q) return items;
    return items.filter(
      (row) =>
        row.containerNumber.includes(q) ||
        row.linea.toUpperCase().includes(q) ||
        row.maquina.toUpperCase().includes(q) ||
        row.marcaGps.toUpperCase().includes(q) ||
        row.estadoReparacion.toUpperCase().includes(q) ||
        row.prioridad.toUpperCase().includes(q)
    );
  }, [items, query]);

  const sorted = useMemo(() => {
    const weight: Record<GpsRepairPriority, number> = { Alta: 0, Media: 1, Baja: 2 };
    return [...filtered].sort(
      (a, b) => weight[a.prioridad] - weight[b.prioridad]
    );
  }, [filtered]);

  const renderCard = ({ item }: { item: GpsRepairQueueItem }) => {
    const st = statusStyle(item.estadoReparacion);
    const pr = priorityStyle(item.prioridad);
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Reparar contenedor ${item.containerNumber}`}
        style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
        onPress={() =>
          navigation.navigate('GpsReparacionDetalle', { repairId: item.repairId })
        }
      >
        <View style={styles.cardTop}>
          <Text style={styles.containerCode}>{item.containerNumber}</Text>
          <View style={[styles.badge, { backgroundColor: pr.bg }]}>
            <Text style={[styles.badgeTxt, { color: pr.fg }]}>{item.prioridad}</Text>
          </View>
        </View>

        <View style={styles.row}>
          <Text style={styles.label}>Línea</Text>
          <Text style={styles.value}>{item.linea}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Máquina</Text>
          <Text style={styles.value}>{item.maquina}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Marca GPS</Text>
          <Text style={styles.value}>{item.marcaGps}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Estado</Text>
          <View style={[styles.badge, { backgroundColor: st.bg }]}>
            <Text style={[styles.badgeTxt, { color: st.fg }]}>{item.estadoReparacion}</Text>
          </View>
        </View>

        <View style={styles.cardFooter}>
          <Text style={styles.footerHint}>Abrir formulario de reparación</Text>
          <Ionicons name="chevron-forward" size={18} color={BLUE} />
        </View>
      </Pressable>
    );
  };

  return (
    <View style={styles.screen}>
      <View style={styles.headerBlock}>
        <Text style={styles.headerTitle}>Cola de reparación</Text>
        <Text style={styles.headerSub}>
          Contenedores pendientes de reparación GPS. Seleccione uno para abrir el
          formulario.
        </Text>
      </View>

      <View style={styles.searchWrap}>
        <Ionicons name="search-outline" size={20} color="#94A3B8" />
        <TextInput
          style={styles.searchInput}
          value={query}
          onChangeText={setQuery}
          placeholder="Buscar contenedor, línea o marca..."
          placeholderTextColor="#94A3B8"
          autoCapitalize="characters"
        />
      </View>

      <Text style={styles.count}>
        {sorted.length} pendiente{sorted.length === 1 ? '' : 's'}
      </Text>

      <FlatList
        data={sorted}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listPad}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="construct-outline" size={40} color="#94A3B8" />
            <Text style={styles.emptyTitle}>Sin reparaciones en cola</Text>
            <Text style={styles.emptySub}>
              No hay contenedores pendientes de reparación GPS.
            </Text>
          </View>
        }
        renderItem={renderCard}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: SCREEN_BG },
  headerBlock: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 4 },
  headerTitle: { fontSize: 18, fontWeight: '800', color: BLUE },
  headerSub: { fontSize: 13, color: '#64748B', lineHeight: 18, marginTop: 4 },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 16,
    marginTop: 12,
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 12,
    minHeight: 46,
  },
  searchInput: { flex: 1, fontSize: 15, color: '#0f172a' },
  count: {
    marginHorizontal: 16,
    marginTop: 10,
    marginBottom: 4,
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
  },
  listPad: { paddingHorizontal: 16, paddingBottom: 32, paddingTop: 6 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    minHeight: 150,
  },
  cardPressed: { opacity: 0.94, transform: [{ scale: 0.99 }] },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    gap: 8,
  },
  containerCode: {
    flex: 1,
    fontSize: 17,
    fontWeight: '800',
    color: BLUE,
    letterSpacing: 0.3,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  badgeTxt: { fontSize: 11, fontWeight: '800' },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
    marginBottom: 6,
  },
  label: { fontSize: 12, color: '#94A3B8', fontWeight: '600', width: 110 },
  value: { flex: 1, fontSize: 13, color: '#334155', fontWeight: '600', textAlign: 'right' },
  cardFooter: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#E2E8F0',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 2,
  },
  footerHint: { fontSize: 13, fontWeight: '700', color: BLUE },
  empty: { alignItems: 'center', paddingTop: 56, paddingHorizontal: 24 },
  emptyTitle: { marginTop: 12, fontSize: 16, fontWeight: '800', color: '#334155' },
  emptySub: { marginTop: 6, fontSize: 13, color: '#94A3B8', textAlign: 'center', lineHeight: 18 },
});
