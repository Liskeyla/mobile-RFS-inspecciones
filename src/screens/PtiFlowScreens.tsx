import Ionicons from '@expo/vector-icons/Ionicons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useCallback, useEffect, useMemo, useState } from 'react';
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
import { listReeferInspectionContainers } from '../services/inspectionService';
import type { ReeferContainerListItem } from '../types/domain';

const BLUE = '#1B3F6B';

type ColaProps = NativeStackScreenProps<RootStackParamList, 'PtiInicioCola'>;
type ColaRegProps = NativeStackScreenProps<RootStackParamList, 'PtiRegistroCola'>;

function useContainerQueue() {
  const [items, setItems] = useState<ReeferContainerListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      const data = await listReeferInspectionContainers();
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

  return { items, loading, refreshing, error, load, setRefreshing };
}

/** Cola antes de iniciar registro técnico (datos desde inspección / pendientes — demo mismo mock). */
export function PtiInicioColaScreen({ navigation }: ColaProps) {
  const { items, loading, refreshing, error, load, setRefreshing } = useContainerQueue();

  if (loading && !refreshing) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={BLUE} />
        <Text style={styles.loadingText}>Cargando cola…</Text>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <Text style={styles.colaTitle}>Cola · Inicio de PTI</Text>
      <Text style={styles.colaSub}>Seleccione un contenedor para iniciar Pre-Trip.</Text>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <FlatList
        data={items}
        keyExtractor={(i) => `inicio-${i.id}`}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
        renderItem={({ item }) => (
          <Pressable
            style={({ pressed }) => [styles.card, pressed && { opacity: 0.92 }]}
            onPress={() =>
              navigation.navigate('PtiInicioDetalle', {
                containerCode: item.containerCode,
                shippingLine: item.shippingLine,
              })
            }
          >
            <Text style={styles.cardCode}>{item.containerCode}</Text>
            <Text style={styles.cardLine}>{item.shippingLine}</Text>
            <Ionicons name="chevron-forward" size={20} color="#94A3B8" style={styles.chevr} />
          </Pressable>
        )}
      />
    </View>
  );
}

export function PtiRegistroColaScreen({ navigation }: ColaRegProps) {
  const { items, loading, refreshing, error, load, setRefreshing } = useContainerQueue();

  if (loading && !refreshing) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={BLUE} />
        <Text style={styles.loadingText}>Cargando cola…</Text>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <Text style={styles.colaTitle}>Cola · Registro de PTI</Text>
      <Text style={styles.colaSub}>Contenedores con inicio confirmado pasan aquí para registro formal.</Text>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <FlatList
        data={items}
        keyExtractor={(i) => `reg-${i.id}`}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
        renderItem={({ item }) => (
          <Pressable
            style={({ pressed }) => [styles.card, pressed && { opacity: 0.92 }]}
            onPress={() =>
              navigation.navigate('PtiRegistroDetalle', {
                containerCode: item.containerCode,
                shippingLine: item.shippingLine,
              })
            }
          >
            <Text style={styles.cardCode}>{item.containerCode}</Text>
            <Text style={styles.cardLine}>{item.shippingLine}</Text>
            <Ionicons name="chevron-forward" size={20} color="#94A3B8" style={styles.chevr} />
          </Pressable>
        )}
      />
    </View>
  );
}

type InicioDetailProps = NativeStackScreenProps<RootStackParamList, 'PtiInicioDetalle'>;

export function PtiInicioDetalleScreen({ route }: InicioDetailProps) {
  const { containerCode, shippingLine } = route.params;

  const onConfirm = () => {
    Alert.alert('Confirmar Inicio de PTI', `${containerCode} listo para cola Registro de PTI (demo).`);
  };

  return (
    <ScrollView style={styles.form} contentContainerStyle={styles.formContent}>
      <Text style={styles.section}>Información del contenedor</Text>
      <KV k="Código de contenedor" v={containerCode} />
      <KV k="Naviera" v={shippingLine} />
      <KV k="Tipo" v={`40' REEFER HC CONTAINER`} />
      <Text style={[styles.lab, { marginTop: 12 }]}>Torres</Text>
      <Text style={styles.ph}>Seleccione una torre</Text>

      <Text style={[styles.section, { marginTop: 22 }]}>Cargar Data Log</Text>
      <Text style={styles.lab}>Nombre del archivo Data Log seleccionado</Text>
      <TextInput style={styles.under} editable={false} placeholder="—" placeholderTextColor="#94A3B8" />
      <Pressable style={styles.teal}>
        <Text style={styles.tealTxt}>SUBIR ARCHIVO DATA LOG</Text>
      </Pressable>

      <Text style={[styles.section, { marginTop: 22 }]}>Respaldo fotográfico</Text>
      <Pressable style={styles.teal}>
        <Text style={styles.tealTxt}>TOMAR FOTO</Text>
      </Pressable>

      <Pressable style={[styles.teal, { marginTop: 22 }]} onPress={onConfirm}>
        <Text style={styles.tealTxt}>CONFIRMAR INICIO DE PTI</Text>
      </Pressable>
    </ScrollView>
  );
}

type RegistroProps = NativeStackScreenProps<RootStackParamList, 'PtiRegistroDetalle'>;

export function PtiRegistroDetalleScreen({ route }: RegistroProps) {
  const { containerCode, shippingLine } = route.params;
  const [missingQty, setMissingQty] = useState('');
  const [operativoChoice, setOperativoChoice] = useState<'op' | 'dm' | null>(null);

  const branchText = useMemo(() => {
    if (operativoChoice === 'op')
      return 'Operativo · siguiente paso → Seteo de temperatura → despacho (demo)';
    if (operativoChoice === 'dm')
      return 'DM · siguiente paso → Registro de estimación (demo)';
    return '';
  }, [operativoChoice]);

  return (
    <ScrollView style={styles.form} contentContainerStyle={styles.formContent}>
      <Text style={styles.section}>Información del contenedor</Text>
      <KV k="Código de contenedor" v={containerCode} muted />
      <KV k="Naviera" v={shippingLine} muted />
      <Field label="Torre" placeholder="TORRE …" editable />
      <Field label="Fecha de inicio" placeholder="" value="06/05/2026 00:00" editable />
      <KV k="Tipo" v={`40' REEFER HC CONTAINER`} muted />

      <Field label="Modelo de máquina" placeholder="Carrier" editable />
      <Field label="Serie de la unidad" placeholder="Serie …" editable />
      <Field label="Tecnología" placeholder="Estándar" editable />
      <Field label="Mes de fabricación" placeholder="Mes" editable />
      <Field label="Año de fabricación" placeholder="Ingrese el año …" editable />
      <Field label="Tipo de PTI" placeholder="Seleccione el tipo …" editable />
      <Field label="Estado de PTI" placeholder="Seleccione el estado …" editable />

      <Text style={[styles.section, { marginTop: 16 }]}>Análisis y componentes</Text>
      <Field label="Análisis de daños" placeholder="" editable />
      <Field label="Nivel" placeholder="" editable />
      <Field label="Comentarios" placeholder="" editable multiline />
      <Field label="Componente missing" placeholder="" editable />
      <View style={styles.rowGap}>
        <TextInput style={[styles.miniIn, { flex: 0.35 }]} keyboardType="number-pad" value={missingQty} onChangeText={setMissingQty} placeholder="Cant." placeholderTextColor="#94A3B8" />
        <Pressable style={styles.smallBlue}>
          <Text style={styles.smallBlueTxt}>Agregar componentes</Text>
        </Pressable>
      </View>

      <Text style={[styles.section, { marginTop: 14 }]}>Cargar data log</Text>
      <TextInput style={styles.under} editable={false} placeholder="Archivo seleccionado" placeholderTextColor="#94A3B8" />
      <Pressable style={styles.teal}>
        <Text style={styles.tealTxt}>SUBIR ARCHIVO DATA LOG</Text>
      </Pressable>

      <Text style={[styles.section, { marginTop: 18 }]}>Respaldo fotográfico</Text>
      <Pressable style={styles.teal}>
        <Text style={styles.tealTxt}>TOMAR FOTO</Text>
      </Pressable>

      <Text style={[styles.section, { marginTop: 18 }]}>Destino después del registro</Text>
      <View style={styles.rowGap}>
        <Pressable style={[styles.chip, operativoChoice === 'op' && styles.chipOn]} onPress={() => setOperativoChoice('op')}>
          <Text style={styles.chipTxt}>Operativo</Text>
        </Pressable>
        <Pressable style={[styles.chip, operativoChoice === 'dm' && styles.chipOn]} onPress={() => setOperativoChoice('dm')}>
          <Text style={styles.chipTxt}>DM</Text>
        </Pressable>
      </View>
      {branchText ? <Text style={styles.hint}>{branchText}</Text> : null}

      <Pressable
        style={[styles.teal, { marginTop: 22 }]}
        onPress={() => Alert.alert('Registro', 'Confirmado (demo)')}
      >
        <Text style={styles.tealTxt}>CONFIRMAR REGISTRO DE PTI</Text>
      </Pressable>
    </ScrollView>
  );
}

type StubRoute = 'PtiEstimacion' | 'PtiSeteoTemperatura' | 'PtiEstanqueidad' | 'PtiPostRepair';

type StubProps =
  | NativeStackScreenProps<RootStackParamList, 'PtiEstimacion'>
  | NativeStackScreenProps<RootStackParamList, 'PtiSeteoTemperatura'>
  | NativeStackScreenProps<RootStackParamList, 'PtiEstanqueidad'>
  | NativeStackScreenProps<RootStackParamList, 'PtiPostRepair'>;

const STUB_TITLE: Record<StubRoute, string> = {
  PtiEstimacion: 'Registro de Estimación',
  PtiSeteoTemperatura: 'Registro de Seteo de temperatura',
  PtiEstanqueidad: 'Registro de Estanqueidad',
  PtiPostRepair: 'Registro de PTI de Post Repair',
};

export function PtiPlaceholderScreen(props: StubProps) {
  const name = props.route.name as StubRoute;
  const title = STUB_TITLE[name] ?? 'PTI';
  return (
    <View style={[styles.screen, styles.centerStub]}>
      <Text style={styles.stubTitle}>{title}</Text>
      <Text style={styles.stubSub}>Flujo próximo paso después de decisión DM / Operativo (demo).</Text>
    </View>
  );
}

function KV({ k, v, muted }: { k: string; v: string; muted?: boolean }) {
  return (
    <View style={styles.kvRow}>
      <Text style={styles.k}>{k}</Text>
      <Text style={[styles.v, muted && styles.vmuted]}>{v}</Text>
    </View>
  );
}

function Field({
  label,
  placeholder,
  value,
  editable,
  multiline,
}: {
  label: string;
  placeholder?: string;
  value?: string;
  editable?: boolean;
  multiline?: boolean;
}) {
  return (
    <View style={{ marginBottom: 10 }}>
      <Text style={styles.lab}>{label}</Text>
      <TextInput style={[styles.underIn, multiline && { minHeight: 72, textAlignVertical: 'top', paddingTop: 8 }]} placeholder={placeholder} defaultValue={value} editable={editable !== false} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F4F6F8', paddingHorizontal: 16, paddingTop: 12 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F4F6F8' },
  centerStub: { justifyContent: 'center', alignItems: 'center', padding: 24 },
  loadingText: { marginTop: 10, color: '#64748B' },
  colaTitle: { fontSize: 17, fontWeight: '800', color: '#0f172a', marginBottom: 6 },
  colaSub: { fontSize: 13, color: '#64748B', marginBottom: 12 },
  error: { color: '#b91c1c', marginBottom: 8 },
  card: {
    position: 'relative',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    paddingRight: 44,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#E2E8F0',
  },
  cardCode: { fontSize: 16, fontWeight: '700', color: '#0f172a' },
  cardLine: { marginTop: 4, fontSize: 13, color: '#64748B' },
  chevr: { position: 'absolute', right: 12, top: '50%', marginTop: -10 },

  form: { flex: 1, backgroundColor: '#fff' },
  formContent: { padding: 18, paddingBottom: 44 },
  section: { fontSize: 17, fontWeight: '700', color: '#0f766e', marginBottom: 10 },
  lab: { fontSize: 12, fontWeight: '600', color: '#475569', marginBottom: 4 },
  ph: { fontSize: 14, color: '#64748B' },
  under: {
    borderBottomWidth: 1,
    borderColor: '#CBD5E1',
    paddingVertical: 8,
    fontSize: 14,
    color: '#94A3B8',
  },
  underIn: {
    borderBottomWidth: 1,
    borderColor: '#CBD5E1',
    paddingVertical: 6,
    fontSize: 14,
    color: '#111',
    paddingHorizontal: 0,
  },
  kvRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 10, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: '#E2E8F0' },
  k: { fontSize: 14, color: '#475569', fontWeight: '500', flexShrink: 0 },
  v: { fontSize: 14, color: '#111', flex: 1, textAlign: 'right', fontWeight: '600' },
  vmuted: { color: '#94A3B8', fontWeight: '600' },

  teal: { backgroundColor: '#0f766e', borderRadius: 4, paddingVertical: 14, alignItems: 'center', marginTop: 10 },
  tealTxt: { color: '#fff', fontWeight: '800', fontSize: 12 },
  stubTitle: { fontSize: 19, fontWeight: '800', color: BLUE, marginBottom: 12 },
  stubSub: { fontSize: 14, color: '#64748B', textAlign: 'center' },

  rowGap: { flexDirection: 'row', gap: 10, alignItems: 'center', marginVertical: 6, flexWrap: 'wrap' },
  miniIn: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    paddingHorizontal: 10,
    minHeight: 40,
    fontSize: 14,
    color: '#111',
    backgroundColor: '#F9FAFB',
  },
  smallBlue: { backgroundColor: BLUE, paddingVertical: 10, paddingHorizontal: 14, borderRadius: 8 },
  smallBlueTxt: { color: '#fff', fontWeight: '700', fontSize: 12 },
  chip: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 10, borderWidth: 2, borderColor: '#CBD5E1', backgroundColor: '#f8fafc' },
  chipOn: { borderColor: '#0f766e', backgroundColor: '#ecfdf5' },
  chipTxt: { fontWeight: '700', color: '#0f172a', fontSize: 13 },
  hint: { fontSize: 12, color: '#475569', marginTop: 8, lineHeight: 17 },
});
