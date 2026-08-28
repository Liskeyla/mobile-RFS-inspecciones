import Ionicons from '@expo/vector-icons/Ionicons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { addGpsContainer, GPS_CONTAINERS, type GpsContainer } from '../../data/gpsMock';
import type { RootStackParamList } from '../../navigation/AppNavigator';

type Props = NativeStackScreenProps<RootStackParamList, 'GpsContenedores'>;

const BLUE = '#1B3F6B';
const SCREEN_BG = '#F4F6F8';
const LINEAS = ['SEABOARD MARINE LINE', 'MAERSK LINE', 'MSC'];
const PATIOS = ['RFS 1', 'RFS 2', 'RFS 3', 'RFS SUR'];

export function GpsContainersScreen({}: Props) {
  const [q, setQ] = useState('');
  const [items, setItems] = useState<GpsContainer[]>([...GPS_CONTAINERS]);
  const [modal, setModal] = useState(false);
  const [containerNumber, setContainerNumber] = useState('');
  const [linea, setLinea] = useState(LINEAS[0]);
  const [patio, setPatio] = useState(PATIOS[0]);

  const filtered = useMemo(() => {
    const term = q.trim().toUpperCase();
    if (!term) return items;
    return items.filter(
      (c) =>
        c.containerNumber.includes(term) ||
        c.linea.toUpperCase().includes(term) ||
        c.patio.toUpperCase().includes(term)
    );
  }, [items, q]);

  const onCreate = () => {
    const code = containerNumber.trim().toUpperCase();
    if (!/^[A-Z]{4}\d{7}$/.test(code)) {
      Alert.alert('Formato inválido', 'Use formato ISO: 4 letras + 7 dígitos (ej. BMOU9897916).');
      return;
    }
    if (items.some((c) => c.containerNumber === code)) {
      Alert.alert('Duplicado', `El contenedor ${code} ya existe.`);
      return;
    }
    const row = addGpsContainer({ containerNumber: code, linea, patio });
    setItems((prev) => [row, ...prev]);
    setContainerNumber('');
    setModal(false);
    Alert.alert('Registrado', `${code} creado correctamente.`);
  };

  return (
    <View style={styles.screen}>
      <View style={styles.searchWrap}>
        <Ionicons name="search" size={18} color="#94A3B8" />
        <TextInput
          style={styles.searchInput}
          placeholder="Buscar contenedor..."
          placeholderTextColor="#94A3B8"
          value={q}
          onChangeText={setQ}
          autoCapitalize="characters"
        />
      </View>

      <Pressable style={styles.primaryBtn} onPress={() => setModal(true)}>
        <Ionicons name="add" size={20} color="#fff" />
        <Text style={styles.primaryBtnTxt}>Crear Contenedor</Text>
      </Pressable>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listPad}
        ListEmptyComponent={<Text style={styles.empty}>Sin registros</Text>}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.cardTop}>
              <Text style={styles.code}>{item.containerNumber}</Text>
              <View style={styles.badge}>
                <Text style={styles.badgeTxt}>{item.status}</Text>
              </View>
            </View>
            <Text style={styles.meta}>{item.linea}</Text>
            <Text style={styles.meta}>
              {item.patio} · {item.technology}
            </Text>
            <Text style={styles.metaMuted}>
              Creado {item.createdAt} · {item.userRegistro}
            </Text>
            {item.modemSerial ? (
              <Text style={styles.metaMuted}>Serie: {item.modemSerial}</Text>
            ) : null}
          </View>
        )}
      />

      <Modal visible={modal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>CREAR CONTENEDOR - GPS</Text>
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
            <Text style={styles.label}>Contenedor</Text>
            <TextInput
              style={styles.input}
              value={containerNumber}
              onChangeText={setContainerNumber}
              autoCapitalize="characters"
              maxLength={11}
              placeholder="BMOU9897916"
            />
            <View style={styles.modalActions}>
              <Pressable style={styles.darkBtn} onPress={() => setModal(false)}>
                <Text style={styles.darkBtnTxt}>Regresar</Text>
              </Pressable>
              <Pressable style={[styles.primaryBtn, styles.modalPrimary]} onPress={onCreate}>
                <Text style={styles.primaryBtnTxt}>Registrar</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: SCREEN_BG },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    margin: 16,
    marginBottom: 8,
    backgroundColor: '#fff',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 12,
    minHeight: 46,
  },
  searchInput: { flex: 1, fontSize: 15, color: '#0f172a' },
  primaryBtn: {
    marginHorizontal: 16,
    marginBottom: 10,
    backgroundColor: BLUE,
    borderRadius: 10,
    minHeight: 44,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  primaryBtnTxt: { color: '#fff', fontWeight: '800', fontSize: 13 },
  listPad: { paddingHorizontal: 16, paddingBottom: 28 },
  empty: { textAlign: 'center', color: '#94A3B8', marginTop: 40 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  code: { fontSize: 16, fontWeight: '800', color: BLUE, fontVariant: ['tabular-nums'] },
  badge: {
    backgroundColor: '#E0F2FE',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  badgeTxt: { fontSize: 10, fontWeight: '700', color: '#0369A1' },
  meta: { fontSize: 13, color: '#334155', marginTop: 4 },
  metaMuted: { fontSize: 12, color: '#94A3B8', marginTop: 3 },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    padding: 20,
    paddingBottom: 32,
  },
  modalTitle: { fontSize: 16, fontWeight: '800', color: BLUE, marginBottom: 14 },
  label: { fontSize: 11, fontWeight: '700', color: '#64748B', marginBottom: 6, marginTop: 8 },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    minHeight: 44,
    fontSize: 15,
    color: '#0f172a',
  },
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
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 18 },
  darkBtn: {
    flex: 1,
    backgroundColor: '#222',
    borderRadius: 10,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  darkBtnTxt: { color: '#fff', fontWeight: '700' },
  modalPrimary: { flex: 1, marginHorizontal: 0, marginBottom: 0 },
});
