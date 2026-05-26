import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';

type Props = {
  visible: boolean;
  title?: string;
  placeholderHint?: string;
  searchPlaceholder?: string;
  options: readonly string[];
  onClose: () => void;
  onSelect: (value: string) => void;
};

/**
 * Lista desplegable en ventana emergente centrada, con buscador.
 * Pensado para listas largas (p. ej. productos en RFS 3).
 */
export function SearchableSelectModal({
  visible,
  title,
  placeholderHint,
  searchPlaceholder = 'Buscar…',
  options,
  onClose,
  onSelect,
}: Props) {
  const { height } = useWindowDimensions();
  const sheetMax = Math.min(height * 0.78, 560);
  const listMaxHeight = Math.min(height * 0.48, 400);
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!visible) setQuery('');
  }, [visible]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((opt) => opt.toLowerCase().includes(q));
  }, [options, query]);

  return (
    <Modal transparent animationType="fade" visible={visible} onRequestClose={onClose}>
      <View style={styles.wrap}>
        <Pressable style={styles.backdrop} onPress={onClose} accessibilityRole="button" />
        <View style={[styles.sheet, { maxHeight: sheetMax }]}>
          {title ? <Text style={styles.sheetTitle}>{title}</Text> : null}
          {placeholderHint ? <Text style={styles.hint}>{placeholderHint}</Text> : null}

          <View style={styles.searchWrap}>
            <Ionicons name="search-outline" size={16} color="#94A3B8" />
            <TextInput
              autoCorrect={false}
              autoCapitalize="characters"
              placeholder={searchPlaceholder}
              placeholderTextColor="#94A3B8"
              style={styles.searchInput}
              value={query}
              onChangeText={setQuery}
            />
            {query ? (
              <Pressable onPress={() => setQuery('')} hitSlop={10} accessibilityLabel="Limpiar búsqueda">
                <Ionicons name="close-circle" size={16} color="#94A3B8" />
              </Pressable>
            ) : null}
          </View>

          <FlatList
            style={{ maxHeight: listMaxHeight }}
            data={filtered}
            keyExtractor={(item, i) => `${item}-${i}`}
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={() => (
              <Text style={styles.emptyText}>Sin coincidencias para “{query}”.</Text>
            )}
            renderItem={({ item }) => (
              <Pressable
                style={({ pressed }) => [styles.optionRow, pressed && styles.optionPressed]}
                onPress={() => {
                  onSelect(item);
                  onClose();
                }}
              >
                <Text style={styles.optionText}>{item}</Text>
              </Pressable>
            )}
          />

          <Pressable style={styles.cancelBtn} onPress={onClose}>
            <Text style={styles.cancelBtnText}>Cerrar</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(15,23,42,0.45)' },
  sheet: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: '#fff',
    borderRadius: 14,
    paddingBottom: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 12,
    zIndex: 1,
  },
  sheetTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E2E8F0',
  },
  hint: {
    fontSize: 13,
    color: '#64748B',
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 4,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 16,
    marginVertical: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    backgroundColor: '#F8FAFC',
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#111',
    paddingVertical: 0,
  },
  emptyText: {
    paddingHorizontal: 18,
    paddingVertical: 16,
    color: '#64748B',
    fontSize: 13,
  },
  optionRow: {
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#F1F5F9',
  },
  optionPressed: { backgroundColor: '#F8FAFC' },
  optionText: { fontSize: 15, color: '#0f172a' },
  cancelBtn: {
    marginTop: 8,
    marginHorizontal: 16,
    paddingVertical: 14,
    alignItems: 'center',
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
  },
  cancelBtnText: { fontWeight: '600', color: '#334155', fontSize: 15 },
});
