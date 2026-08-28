import Ionicons from '@expo/vector-icons/Ionicons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useMemo, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';

import { addGpsSpare, getGpsRepair, type GpsRepair, type GpsSpare } from '../../data/gpsMock';
import { TorreSelect } from '../../components/TorreSelect';
import type { RootStackParamList } from '../../navigation/AppNavigator';

type Props = NativeStackScreenProps<RootStackParamList, 'GpsReparacionDetalle'>;

const BLUE = '#1B3F6B';
const SCREEN_BG = '#F4F6F8';
const SPARES = ['MODEM', 'ANTENA', 'CABLE CONEXIÓN', 'BASE MODEM'] as const;

export function GpsRepairDetailScreen({ navigation, route }: Props) {
  const { repairId } = route.params;
  const [repair, setRepair] = useState<GpsRepair | undefined>(() => getGpsRepair(repairId));
  const [torre, setTorre] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [sparePartName, setSparePartName] = useState<(typeof SPARES)[number]>('MODEM');
  const [serialNumber, setSerialNumber] = useState('');
  const [responsible, setResponsible] = useState<'Linea' | 'RFS'>('Linea');
  const [appliesWarranty, setAppliesWarranty] = useState(false);
  const [cost, setCost] = useState('0');

  const details = useMemo(() => repair?.details ?? [], [repair]);

  if (!repair) {
    return (
      <View style={styles.center}>
        <Text style={styles.empty}>Reparación no encontrada</Text>
        <Pressable style={styles.primaryBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.primaryBtnTxt}>Salir</Text>
        </Pressable>
      </View>
    );
  }

  const onAddSpare = () => {
    const payload: Omit<GpsSpare, 'id'> = {
      sparePartName,
      serialNumber: sparePartName === 'MODEM' ? serialNumber.trim() || null : null,
      responsible,
      appliesWarranty,
      cost: Number(cost) || 0,
    };
    const updated = addGpsSpare(repair.id, payload);
    if (!updated) {
      Alert.alert('Error', 'No se pudo agregar el repuesto.');
      return;
    }
    setRepair({ ...updated, details: [...updated.details] });
    setShowAdd(false);
    setSerialNumber('');
    setCost('0');
    setAppliesWarranty(false);
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Pressable style={styles.exitBtn} onPress={() => navigation.goBack()}>
        <Ionicons name="arrow-back" size={18} color="#fff" />
        <Text style={styles.exitBtnTxt}>SALIR</Text>
      </Pressable>

      <View style={styles.hero}>
        <Text style={styles.heroCode}>{repair.code}</Text>
        <Text style={styles.heroMeta}>
          {repair.containerNumber} · {repair.technicianName}
        </Text>
        <Text style={styles.heroMeta}>
          {repair.linea} · {repair.patio}
        </Text>
        <Text style={styles.heroTotal}>Total: ${repair.totalGeneral.toFixed(2)}</Text>
      </View>

      <View style={styles.torreCard}>
        <Text style={styles.label}>Torre instalación / reparación de GPS *</Text>
        <TorreSelect value={torre} onChange={setTorre} />
      </View>

      <Pressable style={styles.addBar} onPress={() => setShowAdd((v) => !v)}>
        <Ionicons name="clipboard-outline" size={18} color={BLUE} />
        <Text style={styles.addBarTxt}>AGREGAR REPUESTOS</Text>
        <Ionicons name={showAdd ? 'chevron-up' : 'add'} size={18} color={BLUE} />
      </Pressable>

      {showAdd && (
        <View style={styles.addCard}>
          <Text style={styles.label}>Repuesto</Text>
          <View style={styles.chips}>
            {SPARES.map((s) => (
              <Pressable
                key={s}
                style={[styles.chip, sparePartName === s && styles.chipOn]}
                onPress={() => setSparePartName(s)}
              >
                <Text style={[styles.chipTxt, sparePartName === s && styles.chipTxtOn]}>{s}</Text>
              </Pressable>
            ))}
          </View>

          {sparePartName === 'MODEM' && (
            <>
              <Text style={styles.label}>Serie Módem</Text>
              <TextInput
                style={styles.input}
                value={serialNumber}
                onChangeText={setSerialNumber}
                placeholder="Número de serie"
              />
            </>
          )}

          <Text style={styles.label}>Responsable</Text>
          <View style={styles.chips}>
            {(['Linea', 'RFS'] as const).map((r) => (
              <Pressable
                key={r}
                style={[styles.chip, responsible === r && styles.chipOn]}
                onPress={() => setResponsible(r)}
              >
                <Text style={[styles.chipTxt, responsible === r && styles.chipTxtOn]}>{r}</Text>
              </Pressable>
            ))}
          </View>

          <View style={styles.switchRow}>
            <Text style={styles.switchLabel}>Aplica Garantía ($0.00)</Text>
            <Switch
              value={appliesWarranty}
              onValueChange={(v) => {
                setAppliesWarranty(v);
                if (v) setCost('0');
              }}
            />
          </View>

          <Text style={styles.label}>Costo</Text>
          <TextInput
            style={[styles.input, appliesWarranty && styles.inputDisabled]}
            value={appliesWarranty ? '0' : cost}
            onChangeText={setCost}
            keyboardType="decimal-pad"
            editable={!appliesWarranty}
          />

          <Pressable style={styles.primaryBtn} onPress={onAddSpare}>
            <Text style={styles.primaryBtnTxt}>Guardar repuesto</Text>
          </Pressable>
        </View>
      )}

      <Text style={styles.section}>LISTADO REPUESTOS</Text>
      {details.length === 0 ? (
        <Text style={styles.empty}>Sin repuestos registrados</Text>
      ) : (
        details.map((d) => (
          <View key={d.id} style={styles.spareCard}>
            <Text style={styles.spareName}>{d.sparePartName}</Text>
            <Text style={styles.meta}>Serie: {d.serialNumber ?? '—'}</Text>
            <Text style={styles.meta}>
              {d.responsible} · Garantía: {d.appliesWarranty ? 'Si' : 'No'} · ${d.cost.toFixed(2)}
            </Text>
          </View>
        ))
      )}

      <Text style={styles.section}>ANEXO FOTOGRÁFICO</Text>
      <View style={styles.photoGrid}>
        {Array.from({ length: Math.max(repair.evidenceCount, 1) }).map((_, i) => (
          <View key={i} style={styles.photoSlot}>
            <Ionicons name="image-outline" size={28} color="#94A3B8" />
            <Text style={styles.photoTxt}>Foto {i + 1}</Text>
          </View>
        ))}
        <Pressable
          style={styles.photoAdd}
          onPress={() => Alert.alert('Cámara', 'Captura de evidencia (integración pendiente).')}
        >
          <Ionicons name="camera-outline" size={28} color={BLUE} />
          <Text style={styles.photoAddTxt}>Agregar</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: SCREEN_BG },
  content: { padding: 16, paddingBottom: 40 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: SCREEN_BG },
  empty: { textAlign: 'center', color: '#94A3B8', marginVertical: 12 },
  exitBtn: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: BLUE,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 12,
  },
  exitBtnTxt: { color: '#fff', fontWeight: '800', fontSize: 12 },
  hero: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 12,
  },
  heroCode: { fontSize: 16, fontWeight: '800', color: BLUE },
  heroMeta: { fontSize: 13, color: '#475569', marginTop: 4 },
  heroTotal: { fontSize: 15, fontWeight: '800', color: '#0f172a', marginTop: 8 },
  torreCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
    marginBottom: 12,
  },
  addBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#fff',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 14,
    paddingVertical: 14,
    marginBottom: 10,
  },
  addBarTxt: { flex: 1, fontSize: 13, fontWeight: '800', color: BLUE },
  addCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
    marginBottom: 12,
  },
  label: { fontSize: 11, fontWeight: '700', color: '#64748B', marginBottom: 6, marginTop: 8 },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    minHeight: 44,
    fontSize: 15,
    color: '#0f172a',
    backgroundColor: '#fff',
  },
  inputDisabled: { backgroundColor: '#F1F5F9', color: '#94A3B8' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: '#F8FAFC',
  },
  chipOn: { backgroundColor: BLUE, borderColor: BLUE },
  chipTxt: { fontSize: 11, color: '#334155', fontWeight: '600' },
  chipTxtOn: { color: '#fff' },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    marginBottom: 4,
  },
  switchLabel: { fontSize: 13, fontWeight: '600', color: '#334155' },
  primaryBtn: {
    marginTop: 14,
    backgroundColor: BLUE,
    borderRadius: 10,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  primaryBtnTxt: { color: '#fff', fontWeight: '800', fontSize: 13 },
  section: {
    marginTop: 8,
    marginBottom: 8,
    fontSize: 12,
    fontWeight: '800',
    color: BLUE,
    letterSpacing: 0.4,
  },
  spareCard: {
    backgroundColor: '#fff',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 12,
    marginBottom: 8,
  },
  spareName: { fontSize: 14, fontWeight: '800', color: '#0f172a' },
  meta: { fontSize: 12, color: '#64748B', marginTop: 3 },
  photoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  photoSlot: {
    width: '31%',
    aspectRatio: 1,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  photoTxt: { fontSize: 10, color: '#94A3B8' },
  photoAdd: {
    width: '31%',
    aspectRatio: 1,
    borderRadius: 10,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#93C5FD',
    backgroundColor: '#F8FBFF',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  photoAddTxt: { fontSize: 11, fontWeight: '700', color: BLUE },
});
