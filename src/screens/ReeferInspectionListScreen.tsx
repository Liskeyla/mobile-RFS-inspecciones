import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useCallback, useEffect, useLayoutEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useAuth } from '../auth/AuthContext';
import { resolveDemoProfile } from '../auth/webProfileStorage';
import { useI18n } from '../i18n/I18nContext';
import type { ReeferBackupMode, RootStackParamList } from '../navigation/AppNavigator';
import { listReeferInspectionContainers } from '../services/inspectionService';
import { ReeferContainerListItem } from '../types/domain';

type Props = NativeStackScreenProps<RootStackParamList, 'InspeccionesDry'>;

export function ReeferInspectionListScreen({ navigation, route }: Props) {
  const { profile } = useAuth();
  const { t, lang } = useI18n();
  const backupMode: ReeferBackupMode = route.params?.backupMode ?? 'inspeccion';
  const resolvedListProfile = resolveDemoProfile(profile);
  const queueLabel = route.params?.queueLabel?.trim();
  /** Sufijo "Reefer" / "Dry" se mantiene sin traducir por requerimiento. */
  const profileSuffix = resolvedListProfile === 'rfs3' ? 'Dry' : 'Reefer';
  const listTitle = queueLabel ? `${queueLabel} ${profileSuffix}` : `Inspecciones ${profileSuffix}`;

  useLayoutEffect(() => {
    navigation.setOptions({ title: listTitle });
  }, [navigation, listTitle, lang]);

  const [items, setItems] = useState<ReeferContainerListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');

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

  const filtered = useMemo(() => {
    const q = query.trim().toUpperCase();
    if (!q) return items;
    return items.filter(
      (row) =>
        row.containerCode.toUpperCase().includes(q) ||
        row.shippingLine.toUpperCase().includes(q),
    );
  }, [items, query]);

  const renderItem = ({ item }: { item: ReeferContainerListItem }) => (
    <Pressable
      style={({ pressed }) => [styles.card, pressed && { opacity: 0.92 }]}
      onPress={() =>
        navigation.navigate('Inspeccion', {
          containerCode: item.containerCode,
          backupMode,
          demoProfile: resolvedListProfile ?? undefined,
        })
      }
    >
      <Ionicons name="time-outline" size={26} color="#475569" style={styles.cardIcon} />
      <View style={styles.cardMid}>
        <Text style={styles.cardCode}>{item.containerCode}</Text>
        <Text style={styles.cardLine}>{item.shippingLine}</Text>
      </View>
      <Ionicons name="chevron-forward" size={22} color="#94A3B8" />
    </Pressable>
  );

  if (loading && !refreshing) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#2563eb" />
        <Text style={styles.loadingText}>{t('list.loading', { title: listTitle })}</Text>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <View style={styles.searchWrap}>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={t('list.searchPlaceholder')}
          placeholderTextColor="#94A3B8"
          style={styles.searchInput}
        />
        <Ionicons name="search-outline" size={22} color="#64748B" style={styles.searchIcon} />
      </View>

      {error ? (
        <Text style={styles.error}>{error}</Text>
      ) : null}

      <FlatList
        data={filtered}
        keyExtractor={(i) => i.id}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              load();
            }}
          />
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F4F6F8' },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#F4F6F8',
  },
  loadingText: { fontSize: 15, color: '#64748B' },
  searchWrap: {
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingLeft: 12,
    paddingRight: 10,
  },
  searchInput: { flex: 1, minHeight: 46, fontSize: 15, color: '#0f172a' },
  searchIcon: { marginLeft: 4 },
  error: { color: '#b91c1c', paddingHorizontal: 16, marginBottom: 8 },
  listContent: { paddingHorizontal: 16, paddingBottom: 24 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 12,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  cardIcon: { marginRight: 12 },
  cardMid: { flex: 1 },
  cardCode: { fontSize: 16, fontWeight: '700', color: '#0f172a' },
  cardLine: { fontSize: 13, color: '#64748B', marginTop: 4 },
});
