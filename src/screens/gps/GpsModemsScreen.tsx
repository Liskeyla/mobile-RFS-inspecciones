import Ionicons from '@expo/vector-icons/Ionicons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useMemo, useState } from 'react';
import { FlatList, StyleSheet, Text, TextInput, View } from 'react-native';

import { GPS_MODEMS } from '../../data/gpsMock';
import type { RootStackParamList } from '../../navigation/AppNavigator';

type Props = NativeStackScreenProps<RootStackParamList, 'GpsModems'>;

const BLUE = '#1B3F6B';
const SCREEN_BG = '#F4F6F8';

export function GpsModemsScreen({}: Props) {
  const [q, setQ] = useState('');
  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return GPS_MODEMS;
    return GPS_MODEMS.filter(
      (m) =>
        m.serialNumber.toLowerCase().includes(term) ||
        (m.containerNumber ?? '').toLowerCase().includes(term)
    );
  }, [q]);

  return (
    <View style={styles.screen}>
      <View style={styles.searchWrap}>
        <Ionicons name="search" size={18} color="#94A3B8" />
        <TextInput
          style={styles.searchInput}
          placeholder="Buscar código módem..."
          placeholderTextColor="#94A3B8"
          value={q}
          onChangeText={setQ}
        />
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listPad}
        ListEmptyComponent={<Text style={styles.empty}>Sin módems</Text>}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.cardTop}>
              <Text style={styles.code}>{item.serialNumber}</Text>
              <View
                style={[
                  styles.badge,
                  item.tipo === 'GARANTIA' ? styles.badgeWarn : styles.badgeOk,
                ]}
              >
                <Text
                  style={[
                    styles.badgeTxt,
                    item.tipo === 'GARANTIA' ? styles.badgeTxtWarn : styles.badgeTxtOk,
                  ]}
                >
                  {item.tipo}
                </Text>
              </View>
            </View>
            <Text style={styles.meta}>{item.linea}</Text>
            <Text style={styles.meta}>{item.patio}</Text>
            <Text style={styles.metaMuted}>
              Contenedor: {item.containerNumber ?? '—'} · Reg. {item.createdAt}
            </Text>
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
  cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  code: { flex: 1, fontSize: 14, fontWeight: '800', color: BLUE },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  badgeWarn: { backgroundColor: '#FEF3C7' },
  badgeOk: { backgroundColor: '#D1FAE5' },
  badgeTxt: { fontSize: 10, fontWeight: '800' },
  badgeTxtWarn: { color: '#92400E' },
  badgeTxtOk: { color: '#065F46' },
  meta: { fontSize: 13, color: '#334155', marginTop: 4 },
  metaMuted: { fontSize: 12, color: '#94A3B8', marginTop: 3 },
});
