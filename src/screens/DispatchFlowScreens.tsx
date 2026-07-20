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
import { DEMO_PRUEBA_LUZ_BOOKING_IDS, findDispatchBooking, listDispatchBookings, listDispatchContainers } from '../services/dispatchService';
import type { DispatchBooking, DispatchContainerQueueItem } from '../types/dispatch';

type BookingProps = NativeStackScreenProps<RootStackParamList, 'DespachoBookingCola'>;
type ContainerProps = NativeStackScreenProps<RootStackParamList, 'DespachoContenedorCola'>;

const BLUE_HEADER = '#1B3F6B';

function BookingFieldRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.bookingFieldRow}>
      <Text style={styles.bookingFieldLabel}>{label}</Text>
      <Text style={styles.bookingFieldValue}>{value || '—'}</Text>
    </View>
  );
}

function BookingCard({
  booking,
  t,
  onPress,
}: {
  booking: DispatchBooking;
  t: (key: string) => string;
  onPress: () => void;
}) {
  return (
    <Pressable
      style={({ pressed }) => [
        styles.bookingBlock,
        pressed && styles.bookingBlockPressed,
      ]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${t('despacho.booking.booking')} ${booking.booking}`}
    >
      {booking.id && DEMO_PRUEBA_LUZ_BOOKING_IDS.has(booking.id) ? (
        <Text style={styles.demoBookingHint}>{t('despacho.demoLuz.bookingHint')}</Text>
      ) : null}
      <BookingFieldRow label={t('despacho.booking.cliente')} value={booking.cliente} />
      <BookingFieldRow label={t('despacho.booking.booking')} value={booking.booking} />
      <BookingFieldRow label={t('despacho.booking.naviera')} value={booking.naviera} />
      <BookingFieldRow label={t('despacho.booking.patio')} value={booking.patio} />
      <BookingFieldRow label={t('despacho.booking.placa')} value={booking.placa} />
      <BookingFieldRow label={t('despacho.booking.producto')} value={booking.producto} />
      <BookingFieldRow label={t('despacho.booking.tipoCont')} value={booking.tipoContenedor} />
      <BookingFieldRow label={t('despacho.booking.sellos')} value={booking.sellos} />
      <BookingFieldRow
        label={t('despacho.booking.preasignados')}
        value={String(booking.contenedoresPreasignados)}
      />
      <BookingFieldRow
        label={t('despacho.booking.numCont')}
        value={String(booking.numeroContenedores)}
      />
    </Pressable>
  );
}

/** Cola de bookings exportados — seleccionar booking → cola de contenedores. */
export function DispatchBookingQueueScreen({ navigation }: BookingProps) {
  const { t } = useI18n();
  const [bookings, setBookings] = useState<DispatchBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');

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
        b.cliente.toUpperCase().includes(q) ||
        b.producto.toUpperCase().includes(q) ||
        b.placa.toUpperCase().includes(q),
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
        autoCapitalize="characters"
      />
      <FlatList
        data={filtered}
        keyExtractor={(b) => b.id}
        contentContainerStyle={styles.listPad}
        ItemSeparatorComponent={() => <View style={styles.bookingSeparator} />}
        renderItem={({ item }) => (
          <BookingCard
            booking={item}
            t={t}
            onPress={() =>
              navigation.navigate('DespachoContenedorCola', { bookingId: item.id })
            }
          />
        )}
        ListEmptyComponent={
          <Text style={styles.emptyText}>{t('despacho.booking.sinResultados')}</Text>
        }
      />
    </View>
  );
}

/** Cola de contenedores para despacho / evacuación (filtrada por booking). */
export function DispatchContainerQueueScreen({ navigation, route }: ContainerProps) {
  const { profile } = useAuth();
  const { t } = useI18n();
  const bookingId = route.params?.bookingId;
  const [items, setItems] = useState<DispatchContainerQueueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const resolvedProfile = resolveDemoProfile(profile);
  const booking = bookingId ? findDispatchBooking(bookingId) : undefined;

  useLayoutEffect(() => {
    navigation.setOptions({
      title: booking
        ? `${t('despacho.container.titleBooking')} · ${booking.booking}`
        : t('despacho.container.title'),
    });
  }, [navigation, t, booking]);

  useEffect(() => {
    if (!bookingId) {
      navigation.replace('DespachoBookingCola');
      return;
    }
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
  }, [bookingId, navigation]);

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
    const base = `${item.containerCode}-${item.shippingLine} - ${item.daysInStockMin} ${t('despacho.container.diasStock')} - ${item.daysInStockMax} ${t('despacho.container.diasStock')}, ${seteoLabel}`;
    return item.demoPruebaLuzLabel
      ? `${base}\n${item.demoPruebaLuzLabel}${booking?.producto ? ` · ${booking.producto}` : ''}`
      : base;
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
      {booking ? (
        <View style={styles.containerBookingBanner}>
          <Text style={styles.containerBookingLabel}>{t('despacho.booking.booking')}</Text>
          <Text style={styles.containerBookingValue}>{booking.booking}</Text>
          <Text style={styles.containerBookingSub}>
            {booking.cliente} · {booking.producto}
          </Text>
          {bookingId && DEMO_PRUEBA_LUZ_BOOKING_IDS.has(bookingId) ? (
            <Text style={styles.demoLuzBanner}>{t('despacho.demoLuz.banner')}</Text>
          ) : null}
        </View>
      ) : null}
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder={t('despacho.container.search')}
        placeholderTextColor="#94A3B8"
        style={styles.searchUnderline}
        autoCapitalize="characters"
      />
      <FlatList
        data={filtered}
        keyExtractor={(i) => i.id}
        contentContainerStyle={styles.listPad}
        renderItem={({ item }) => (
          <Pressable
            style={({ pressed }) => [styles.containerLine, pressed && styles.containerLinePressed]}
            onPress={() =>
              navigation.navigate('Inspeccion', {
                containerCode: item.containerCode,
                backupMode: 'despacho',
                demoProfile: resolvedProfile ?? undefined,
                dispatchProducto: booking?.producto ?? '',
                dispatchTipoRefrigerado: item.tipoRefrigerado,
                dispatchBooking: booking?.booking,
                dispatchSeteoStatus: item.seteoStatus,
              })
            }
          >
            <Text style={styles.containerLineText}>{renderLine(item)}</Text>
          </Pressable>
        )}
        ListEmptyComponent={
          <Text style={styles.emptyText}>{t('despacho.container.sinResultados')}</Text>
        }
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
    marginBottom: 4,
    fontSize: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#CBD5E1',
    paddingVertical: 10,
    color: '#0f172a',
  },
  listPad: { paddingBottom: 24 },
  bookingBlock: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: '#fff',
  },
  demoBookingHint: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  bookingBlockPressed: { backgroundColor: '#F8FAFC' },
  bookingSeparator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: '#CBD5E1',
    marginHorizontal: 16,
  },
  bookingFieldRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 5,
  },
  bookingFieldLabel: {
    width: 132,
    fontSize: 14,
    fontWeight: '700',
    color: '#64748B',
    paddingRight: 8,
  },
  bookingFieldValue: {
    flex: 1,
    fontSize: 14,
    fontWeight: '400',
    color: '#1E293B',
    lineHeight: 20,
  },
  emptyText: {
    textAlign: 'center',
    color: '#64748B',
    fontSize: 14,
    marginTop: 32,
    paddingHorizontal: 24,
  },
  containerBookingBanner: {
    marginHorizontal: 16,
    marginTop: 10,
    marginBottom: 4,
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: '#F0F9FF',
    borderRadius: 8,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#BAE6FD',
  },
  containerBookingLabel: { fontSize: 11, fontWeight: '700', color: '#0369A1', textTransform: 'uppercase' },
  containerBookingValue: { fontSize: 16, fontWeight: '800', color: '#0C4A6E', marginTop: 2 },
  containerBookingSub: { fontSize: 12, color: '#475569', marginTop: 4 },
  demoLuzBanner: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 8,
    lineHeight: 18,
  },
  containerLine: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E2E8F0',
  },
  containerLinePressed: { backgroundColor: '#F8FAFC' },
  containerLineText: { fontSize: 14, color: '#334155', lineHeight: 20 },
});
