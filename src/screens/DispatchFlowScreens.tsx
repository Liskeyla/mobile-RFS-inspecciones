import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useCallback, useEffect, useLayoutEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useAuth } from '../auth/AuthContext';
import { resolveDemoProfile } from '../auth/webProfileStorage';
import { useI18n } from '../i18n/I18nContext';
import type { RootStackParamList } from '../navigation/AppNavigator';
import { listDispatchBookings, listDispatchContainers } from '../services/dispatchService';
import type { DispatchBooking, DispatchContainerQueueItem } from '../types/dispatch';

type BookingProps = NativeStackScreenProps<RootStackParamList, 'DespachoBookingCola'>;
type ContainerProps = NativeStackScreenProps<RootStackParamList, 'DespachoContenedorCola'>;

const BLUE_HEADER = '#1B3F6B';

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

/** Cola de despacho por booking (evacuación y flujos con booking). */
export function DispatchBookingQueueScreen({ navigation }: BookingProps) {
  const { t } = useI18n();
  const [bookings, setBookings] = useState<DispatchBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<DispatchBooking | null>(null);

  useLayoutEffect(() => {
    navigation.setOptions({ title: t('despacho.booking.title') });
  }, [navigation, t]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setBookings(await listDispatchBookings());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = query.trim().toUpperCase();
    if (!q) return bookings;
    return bookings.filter(
      (b) =>
        b.booking.toUpperCase().includes(q) ||
        b.cliente.toUpperCase().includes(q),
    );
  }, [bookings, query]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={BLUE_HEADER} />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder={t('despacho.booking.search')}
        placeholderTextColor="#94A3B8"
        style={styles.searchUnderline}
      />
      <FlatList
        data={filtered}
        keyExtractor={(b) => b.id}
        contentContainerStyle={styles.listPad}
        ListHeaderComponent={
          selected ? (
            <View style={styles.bookingCard}>
              <DetailRow label={t('despacho.booking.cliente')} value={selected.cliente} />
              <DetailRow label={t('despacho.booking.booking')} value={selected.booking} />
              <DetailRow label={t('despacho.booking.naviera')} value={selected.naviera} />
              <DetailRow label={t('despacho.booking.patio')} value={selected.patio} />
              <DetailRow label={t('despacho.booking.placa')} value={selected.placa} />
              <DetailRow label={t('despacho.booking.producto')} value={selected.producto} />
              <DetailRow label={t('despacho.booking.tipoCont')} value={selected.tipoContenedor} />
              <DetailRow label={t('despacho.booking.sellos')} value={selected.sellos} />
              <DetailRow
                label={t('despacho.booking.preasignados')}
                value={String(selected.contenedoresPreasignados)}
              />
              <DetailRow
                label={t('despacho.booking.numCont')}
                value={String(selected.numeroContenedores)}
              />
              <Pressable
                style={styles.primaryBtn}
                onPress={() =>
                  navigation.navigate('DespachoContenedorCola', { bookingId: selected.id })
                }
              >
                <Text style={styles.primaryBtnText}>{t('despacho.booking.verContenedores')}</Text>
              </Pressable>
            </View>
          ) : null
        }
        renderItem={({ item }) => (
          <Pressable
            style={[styles.bookingRow, selected?.id === item.id && styles.bookingRowActive]}
            onPress={() => setSelected(item)}
          >
            <Text style={styles.bookingRowTitle}>{item.booking}</Text>
            <Text style={styles.bookingRowSub}>{item.cliente}</Text>
          </Pressable>
        )}
      />
    </View>
  );
}

/** Cola de contenedores para despacho / evacuación. */
export function DispatchContainerQueueScreen({ navigation, route }: ContainerProps) {
  const { profile } = useAuth();
  const { t } = useI18n();
  const bookingId = route.params?.bookingId;
  const [items, setItems] = useState<DispatchContainerQueueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const resolvedProfile = resolveDemoProfile(profile);

  useLayoutEffect(() => {
    navigation.setOptions({
      title: bookingId ? t('despacho.container.titleBooking') : t('despacho.container.title'),
    });
  }, [navigation, t, bookingId]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const data = await listDispatchContainers(bookingId);
        if (!cancelled) setItems(data);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [bookingId]);

  const filtered = useMemo(() => {
    const q = query.trim().toUpperCase();
    if (!q) return items;
    return items.filter((row) => row.containerCode.toUpperCase().includes(q));
  }, [items, query]);

  const renderLine = (item: DispatchContainerQueueItem) => {
    const seteoLabel =
      item.seteoStatus === 'EJECUTADO'
        ? t('despacho.container.seteoEjecutado')
        : t('despacho.container.sinSeteo');
    return `${item.containerCode}-${item.shippingLine} - ${item.daysInStockMin} ${t('despacho.container.diasStock')} - ${item.daysInStockMax} ${t('despacho.container.diasStock')}, ${seteoLabel}`;
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={BLUE_HEADER} />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder={t('despacho.container.search')}
        placeholderTextColor="#94A3B8"
        style={styles.searchUnderline}
      />
      <FlatList
        data={filtered}
        keyExtractor={(i) => i.id}
        contentContainerStyle={styles.listPad}
        renderItem={({ item }) => (
          <Pressable
            style={styles.containerLine}
            onPress={() =>
              navigation.navigate('Inspeccion', {
                containerCode: item.containerCode,
                backupMode: 'despacho',
                demoProfile: resolvedProfile ?? undefined,
                dispatchProducto: item.producto,
                dispatchTipoRefrigerado: item.tipoRefrigerado,
                dispatchSeteoStatus: item.seteoStatus,
              })
            }
          >
            <Text style={styles.containerLineText}>{renderLine(item)}</Text>
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#fff' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  searchUnderline: {
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 8,
    fontSize: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#CBD5E1',
    paddingVertical: 10,
    color: '#0f172a',
  },
  listPad: { paddingBottom: 24 },
  bookingRow: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E2E8F0',
  },
  bookingRowActive: { backgroundColor: '#F0F9FF' },
  bookingRowTitle: { fontSize: 15, fontWeight: '700', color: '#0f172a' },
  bookingRowSub: { fontSize: 13, color: '#64748B', marginTop: 4 },
  bookingCard: {
    margin: 16,
    padding: 12,
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E2E8F0',
  },
  detailLabel: { fontSize: 14, fontWeight: '700', color: '#334155', flex: 1 },
  detailValue: { fontSize: 14, color: '#64748B', flex: 1.2, textAlign: 'right' },
  primaryBtn: {
    marginTop: 16,
    backgroundColor: '#0D9488',
    borderRadius: 6,
    paddingVertical: 14,
    alignItems: 'center',
  },
  primaryBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  containerLine: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E2E8F0',
  },
  containerLineText: { fontSize: 14, color: '#334155', lineHeight: 20 },
});
