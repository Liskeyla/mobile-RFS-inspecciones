import Ionicons from '@expo/vector-icons/Ionicons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useMemo, useState } from 'react';
import { FlatList, StyleSheet, Text, TextInput, View } from 'react-native';

import { GPS_WARRANTY } from '../../data/gpsMock';
import type { RootStackParamList } from '../../navigation/AppNavigator';

type Props = NativeStackScreenProps<RootStackParamList, 'GpsDanadosGarantia'>;

const BLUE = '#1B3F6B';
const SCREEN_BG = '#F4F6F8';

export function GpsWarrantyScreen({}: Props) {
  const [q, setQ] = useState('');
  const filtered = useMemo(() => {
    const term = q.trim().toUpperCase();
    if (!term) return GPS_WARRANTY;
    return GPS_WARRANTY.filter(
      (w) =>
        w.containerNumber.includes(term) ||
        w.linea.toUpperCase().includes(term) ||
        (w.nave ?? '').toUpperCase().includes(term)
    );
  }, [q]);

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

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listPad}
        ListEmptyComponent={<Text style={styles.empty}>Sin registros de garantía</Text>}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.code}>{item.containerNumber}</Text>
            <Text style={styles.meta}>{item.linea}</Text>
            <Text style={styles.meta}>{item.patio}</Text>
            <Text style={styles.metaMuted}>
              {item.nave ?? '—'} / {item.viaje ?? '—'} · {item.registeredAt}
            </Text>
            <Text style={styles.metaMuted}>Usuario: {item.userRegistro}</Text>
          </View>
        )}
      />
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
    backgroundColor: '#fff',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 12,
    minHeight: 46,
  },
  searchInput: { flex: 1, fontSize: 15, color: '#0f172a' },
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
  code: { fontSize: 16, fontWeight: '800', color: BLUE },
  meta: { fontSize: 13, color: '#334155', marginTop: 4 },
  metaMuted: { fontSize: 12, color: '#94A3B8', marginTop: 3 },
});
