import Ionicons from '@expo/vector-icons/Ionicons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useCallback, useEffect, useLayoutEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import type { RootStackParamList } from '../navigation/AppNavigator';
import { listOperativeQueueContainers } from '../services/inspectionService';
import { captureVideo } from '../services/mediaCapture';
import type { OperativeQueueItem } from '../types/domain';

const HEADER_BLUE = '#1B3F6B';
const TEAL = '#0f766e';
const SCREEN_BG = '#F4F6F8';

/** Cola de contenedores operativos (Prueba de luz). */
export function OperativeQueueScreen({
  navigation,
}: NativeStackScreenProps<RootStackParamList, 'ColaOperativosLuz'>) {
  const [items, setItems] = useState<OperativeQueueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  const load = useCallback(async () => {
    try {
      setError(null);
      const data = await listOperativeQueueContainers();
      setItems(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    setLoading(true);
    load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = query.trim().toUpperCase();
    if (!q) return items;
    return items.filter(
      (row) =>
        row.containerCode.toUpperCase().includes(q) ||
        row.shippingLine.toUpperCase().includes(q),
    );
  }, [items, query]);

  if (loading && !refreshing) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={HEADER_BLUE} />
        <Text style={styles.loadingText}>Cargando…</Text>
      </View>
    );
  }

  return (
    <View style={styles.queueScreen}>
      <View style={styles.searchWrap}>
        <Ionicons name="search-outline" size={22} color="#64748B" style={{ marginRight: 8 }} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Buscar contenedor..."
          placeholderTextColor="#94A3B8"
          style={styles.searchInput}
        />
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}

      <FlatList
        data={filtered}
        keyExtractor={(i) => i.id}
        contentContainerStyle={styles.listPad}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              load();
            }}
          />
        }
        renderItem={({ item }) => (
          <Pressable
            style={({ pressed }) => [styles.queueCard, pressed && { opacity: 0.94 }]}
            onPress={() =>
              navigation.navigate('PruebaLuzDetalle', {
                containerCode: item.containerCode,
                shippingLine: item.shippingLine,
                daysInStock: item.daysInStock,
                tipoContenedor: item.containerTypeShort ?? "40' DRY HIGH CUBE CONTAINER",
              })
            }
          >
            <Text style={styles.queueLine}>
              {item.containerCode} - {item.shippingLine} - {item.daysInStock} días en Stock
            </Text>
          </Pressable>
        )}
      />
    </View>
  );
}

/** Detalle Prueba de luz: info mínima + vídeo + enviar. */
export function LightTestDetailScreen({
  route,
  navigation,
}: NativeStackScreenProps<RootStackParamList, 'PruebaLuzDetalle'>) {
  const { containerCode, shippingLine, daysInStock, tipoContenedor } = route.params;
  const tipo = tipoContenedor ?? "40' DRY HIGH CUBE CONTAINER";

  useLayoutEffect(() => {
    navigation.setOptions({ title: containerCode });
  }, [navigation, containerCode]);

  const onVideo = async () => {
    const v = await captureVideo();
    if (!v?.uri) return;
    Alert.alert('Vídeo', 'Vídeo capturado (demo).');
  };

  return (
    <ScrollView style={styles.detailScroll} contentContainerStyle={styles.detailContent}>
      <Text style={styles.detailSection}>Información del contenedor</Text>

      <RowKV label="Código de contenedor" value={containerCode} />
      <RowKV label="Naviera" value={shippingLine} />
      <RowKV label="Tipo" value={tipo} />
      <RowKV label="Dias de estadia" value={String(daysInStock)} />

      <Pressable style={styles.tealBtn} onPress={() => void onVideo()}>
        <Text style={styles.tealBtnTxt}>REALIZAR VÍDEO</Text>
      </Pressable>
      <Pressable
        style={styles.tealBtn}
        onPress={() => Alert.alert('Enviar', 'Guardado y enviado (demo).')}
      >
        <Text style={styles.tealBtnTxt}>GUARDAR Y ENVIAR</Text>
      </Pressable>
    </ScrollView>
  );
}

function RowKV({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.kv}>
      <Text style={styles.kvLabel}>{label}</Text>
      <Text style={styles.kvValue}>{value}</Text>
    </View>
  );
}

/** Buscar contenedor — fotografía de servicios. */
export function ServicePhotoSearchScreen({
  navigation,
}: NativeStackScreenProps<RootStackParamList, 'FotoServiciosBuscar'>) {
  const [query, setQuery] = useState('');

  const onBuscar = () => {
    const q = query.trim();
    if (!q) {
      Alert.alert('Buscar', 'Ingrese un código de contenedor.');
      return;
    }
    navigation.navigate('FotoServiciosResultado', { query: q });
  };

  return (
    <View style={styles.fotoScreen}>
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="Buscar contenedor"
        placeholderTextColor="#94A3B8"
        style={styles.fotoInput}
        autoCapitalize="characters"
      />
      <Pressable style={styles.buscarGray} onPress={onBuscar}>
        <Text style={styles.buscarGrayTxt}>BUSCAR</Text>
      </Pressable>
    </View>
  );
}

/** Resultado búsqueda fotografía de servicios (post-BUSCAR). */
export function ServicePhotoResultScreen({
  route,
}: NativeStackScreenProps<RootStackParamList, 'FotoServiciosResultado'>) {
  const { query } = route.params;
  return (
    <View style={styles.compScreen}>
      <Text style={styles.compTitle}>Contenedor: {query}</Text>
      <Text style={styles.compSub}>
        Registre las fotos de servicio desde la cámara (integración pendiente).
      </Text>
      <Pressable style={styles.tealBtn} onPress={() => Alert.alert('Cámara', 'Demo')}>
        <Text style={styles.tealBtnTxt}>ABRIR CÁMARA</Text>
      </Pressable>
    </View>
  );
}

/** Servicios complementarios — flujo distinto a inspección/despacho. */
export function ComplementaryServicesScreen() {
  return (
    <ScrollView style={styles.compScroll} contentContainerStyle={styles.compContent}>
      <Text style={styles.compHead}>Servicios complementarios</Text>
      <Text style={styles.compLead}>
        Seleccione el tipo de servicio a documentar. No utiliza el formulario de inspección Dry.
      </Text>

      {['Lavado especial', 'Refrigeración adicional', 'Sellado extra', 'Otro'].map((t) => (
        <Pressable
          key={t}
          style={({ pressed }) => [styles.compCard, pressed && { opacity: 0.92 }]}
          onPress={() => Alert.alert(t, 'Flujo de servicio (demo).')}
        >
          <Text style={styles.compCardTxt}>{t}</Text>
          <Ionicons name="chevron-forward" size={20} color="#64748B" />
        </Pressable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: SCREEN_BG },
  loadingText: { marginTop: 10, color: '#64748B' },
  queueScreen: { flex: 1, backgroundColor: SCREEN_BG },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 10,
    backgroundColor: '#fff',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 12,
    minHeight: 46,
  },
  searchInput: { flex: 1, fontSize: 15, color: '#0f172a' },
  error: { color: '#b91c1c', paddingHorizontal: 16, marginBottom: 8 },
  listPad: { paddingHorizontal: 16, paddingBottom: 24 },
  queueCard: {
    backgroundColor: '#E8EBEF',
    borderRadius: 10,
    paddingVertical: 14,
    paddingHorizontal: 12,
    marginBottom: 10,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#CBD5E1',
  },
  queueLine: { fontSize: 14, fontWeight: '600', color: '#334155' },

  detailScroll: { flex: 1, backgroundColor: SCREEN_BG },
  detailContent: { padding: 18, paddingBottom: 32 },
  detailSection: { fontSize: 17, fontWeight: '800', color: TEAL, marginBottom: 14 },
  kv: {
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#CBD5E1',
  },
  kvLabel: { fontSize: 13, color: '#64748B', marginBottom: 4 },
  kvValue: { fontSize: 15, fontWeight: '600', color: '#111' },
  tealBtn: {
    backgroundColor: TEAL,
    borderRadius: 4,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 16,
  },
  tealBtnTxt: { color: '#fff', fontWeight: '800', fontSize: 13 },

  fotoScreen: { flex: 1, backgroundColor: SCREEN_BG, paddingHorizontal: 20, paddingTop: 24 },
  fotoInput: {
    fontSize: 16,
    color: '#111',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#94A3B8',
  },
  buscarGray: {
    alignSelf: 'flex-end',
    marginTop: 14,
    backgroundColor: '#D1D5DB',
    paddingVertical: 10,
    paddingHorizontal: 22,
    borderRadius: 4,
  },
  buscarGrayTxt: { fontWeight: '800', fontSize: 13, color: '#111' },

  compScreen: { flex: 1, backgroundColor: SCREEN_BG, padding: 20 },
  compScroll: { flex: 1, backgroundColor: SCREEN_BG },
  compContent: { padding: 18, paddingBottom: 32 },
  compTitle: { fontSize: 18, fontWeight: '800', color: '#111', marginBottom: 8 },
  compSub: { fontSize: 14, color: '#475569', lineHeight: 20, marginBottom: 16 },
  compHead: { fontSize: 20, fontWeight: '800', color: HEADER_BLUE, marginBottom: 8 },
  compLead: { fontSize: 14, color: '#475569', lineHeight: 20, marginBottom: 18 },
  compCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 10,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#E2E8F0',
  },
  compCardTxt: { fontSize: 15, fontWeight: '600', color: '#0f172a' },
});
