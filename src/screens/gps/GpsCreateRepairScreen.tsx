import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useState } from 'react';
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

import { createGpsRepair } from '../../data/gpsMock';
import { TechnicianSelect } from '../../components/TechnicianSelect';
import { TorreSelect } from '../../components/TorreSelect';
import type { RootStackParamList } from '../../navigation/AppNavigator';

type Props = NativeStackScreenProps<RootStackParamList, 'GpsCrearReparacion'>;

const BLUE = '#1B3F6B';
const SCREEN_BG = '#F4F6F8';
const LINEAS = ['SEABOARD MARINE LINE', 'ONE'];
const PATIOS = ['RFS 1', 'RFS 2', 'RFS 3', 'RFS SUR'];

export function GpsCreateRepairScreen({ navigation }: Props) {
  const [containerNumber, setContainerNumber] = useState('');
  const [technicianName, setTechnicianName] = useState('');
  const [torre, setTorre] = useState('');
  const [linea, setLinea] = useState(LINEAS[0]);
  const [patio, setPatio] = useState(PATIOS[0]);
  const [garantia, setGarantia] = useState(false);

  const onSave = () => {
    const code = containerNumber.trim().toUpperCase();
    if (!/^[A-Z]{4}\d{7}$/.test(code)) {
      Alert.alert('Formato inválido', 'Contenedor ISO: 4 letras + 7 dígitos.');
      return;
    }
    if (!technicianName.trim()) {
      Alert.alert('Falta técnico', 'Seleccione el nombre del técnico.');
      return;
    }
    if (!torre.trim()) {
      Alert.alert('Falta torre', 'Seleccione la torre de instalación / reparación GPS.');
      return;
    }
    const repair = createGpsRepair({
      containerNumber: code,
      technicianName: technicianName.trim(),
      linea,
      patio,
      garantia,
    });
    navigation.replace('GpsReparacionDetalle', { repairId: repair.id });
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Crear Reparación GPS</Text>

      <Text style={styles.label}>Contenedor</Text>
      <TextInput
        style={styles.input}
        value={containerNumber}
        onChangeText={setContainerNumber}
        autoCapitalize="characters"
        maxLength={11}
        placeholder="SZLU5002797"
      />

      <Text style={styles.label}>Técnico *</Text>
      <TechnicianSelect value={technicianName} onChange={setTechnicianName} />

      <Text style={styles.label}>Torre instalación / reparación de GPS *</Text>
      <TorreSelect value={torre} onChange={setTorre} />

      <Text style={styles.label}>Línea</Text>
      <View style={styles.chips}>
        {LINEAS.map((l) => (
          <Pressable
            key={l}
            style={[styles.chip, linea === l && styles.chipOn]}
            onPress={() => setLinea(l)}
          >
            <Text style={[styles.chipTxt, linea === l && styles.chipTxtOn]}>{l}</Text>
          </Pressable>
        ))}
      </View>

      <Text style={styles.label}>Patio</Text>
      <View style={styles.chips}>
        {PATIOS.map((p) => (
          <Pressable
            key={p}
            style={[styles.chip, patio === p && styles.chipOn]}
            onPress={() => setPatio(p)}
          >
            <Text style={[styles.chipTxt, patio === p && styles.chipTxtOn]}>{p}</Text>
          </Pressable>
        ))}
      </View>

      <View style={styles.switchRow}>
        <Text style={styles.switchLabel}>Aplica garantía (repuestos a $0)</Text>
        <Switch value={garantia} onValueChange={setGarantia} />
      </View>

      <View style={styles.actions}>
        <Pressable style={styles.darkBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.darkBtnTxt}>Regresar</Text>
        </Pressable>
        <Pressable style={styles.primaryBtn} onPress={onSave}>
          <Text style={styles.primaryBtnTxt}>Registrar</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: SCREEN_BG },
  content: { padding: 18, paddingBottom: 40 },
  title: { fontSize: 18, fontWeight: '800', color: BLUE, marginBottom: 14 },
  label: { fontSize: 11, fontWeight: '700', color: '#64748B', marginBottom: 6, marginTop: 10 },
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
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: '#fff',
  },
  chipOn: { backgroundColor: BLUE, borderColor: BLUE },
  chipTxt: { fontSize: 11, color: '#334155', fontWeight: '600' },
  chipTxtOn: { color: '#fff' },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 18,
    backgroundColor: '#fff',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  switchLabel: { flex: 1, fontSize: 13, fontWeight: '600', color: '#334155', paddingRight: 10 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 22 },
  darkBtn: {
    flex: 1,
    backgroundColor: '#222',
    borderRadius: 10,
    minHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
  },
  darkBtnTxt: { color: '#fff', fontWeight: '700' },
  primaryBtn: {
    flex: 1,
    backgroundColor: BLUE,
    borderRadius: 10,
    minHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnTxt: { color: '#fff', fontWeight: '800' },
});
