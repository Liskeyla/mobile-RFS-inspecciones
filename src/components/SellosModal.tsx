import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  Image,
} from 'react-native';

import { TIPO_SELLO_OPTS } from '../screens/picklists';
import { capturePhoto } from '../services/mediaCapture';
import type { CapturedMedia } from '../types/media';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';
import { SelectModal } from './SelectModal';

const BLUE = '#1B3F6B';

type SealRowState = {
  id: string;
  tipoSello: string;
  codigo: string;
};

function randomSealCode(): string {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const a = letters[Math.floor(Math.random() * letters.length)] ?? 'A';
  const n = String(Math.floor(10000 + Math.random() * 90000));
  return `${a}${n}`;
}

function newSealRow(index: number): SealRowState {
  return {
    id: `seal-${Date.now()}-${index}`,
    tipoSello: TIPO_SELLO_OPTS[0] ?? '',
    codigo: randomSealCode(),
  };
}

type Props = {
  visible: boolean;
  photos: CapturedMedia[];
  onChangePhotos: (next: CapturedMedia[]) => void;
  onClose: () => void;
  onConfirm: () => void;
};

export function SellosModal({ visible, photos, onChangePhotos, onClose, onConfirm }: Props) {
  const [rows, setRows] = useState<SealRowState[]>(() => [
    newSealRow(0),
    newSealRow(1),
  ]);
  const [tipoPickRowId, setTipoPickRowId] = useState<string | null>(null);
  const [pendingPhotoId, setPendingPhotoId] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    setRows((prev) =>
      prev.map((row) => ({
        ...row,
        codigo: randomSealCode(),
      })),
    );
  }, [visible]);

  const onAddPhoto = async () => {
    const shot = await capturePhoto();
    if (!shot?.uri) return;
    const id = `p-${Date.now()}`;
    onChangePhotos([...photos, { id, uri: shot.uri, kind: 'photo' }]);
  };

  const requestRemovePhoto = (id: string) => setPendingPhotoId(id);
  const removePhoto = () => {
    if (!pendingPhotoId) return;
    onChangePhotos(photos.filter((p) => p.id !== pendingPhotoId));
    setPendingPhotoId(null);
  };

  const handleConfirm = () => {
    if (photos.length < 2) {
      Alert.alert('Fotos requeridas', 'Debe registrar al menos 2 fotos de sellos.');
      return;
    }
    onConfirm();
  };

  return (
    <>
      <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
        <View style={styles.screen}>
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Sellos</Text>
            <Pressable hitSlop={12} style={styles.closeCircle} onPress={onClose}>
              <Ionicons name="close" size={22} color="#fff" />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.body}>
            {rows.map((row, idx) => (
              <View key={row.id} style={styles.rowBlock}>
                <View style={styles.inputsRow}>
                  <View style={[styles.cell, { flex: 1 }]}>
                    <Text style={styles.lab}>Tipo de Sello</Text>
                    <Pressable style={styles.fakeInput} onPress={() => setTipoPickRowId(row.id)}>
                      <Text style={row.tipoSello ? styles.fakeVal : styles.fakePh}>{row.tipoSello || 'Tipo'}</Text>
                    </Pressable>
                  </View>
                  <View style={[styles.cell, { flex: 1 }]}>
                    <Text style={styles.lab}>Código Sello</Text>
                    <TextInput
                      value={row.codigo}
                      placeholder="Código"
                      placeholderTextColor="#94A3B8"
                      onChangeText={(t) =>
                        setRows((r) =>
                          r.map((x) => (x.id === row.id ? { ...x, codigo: t.toUpperCase() } : x)),
                        )
                      }
                      autoCapitalize="characters"
                      style={styles.codigoInput}
                    />
                  </View>
                  <Pressable style={styles.camBtn} onPress={onAddPhoto}>
                    <Ionicons name="camera" size={22} color="#fff" />
                  </Pressable>
                </View>
                {idx === 0 ? <Text style={styles.rowHint}>Fila {idx + 1} • sellos registrados</Text> : null}
              </View>
            ))}

            <Text style={styles.fotoTitle}>Fotos</Text>
            <Text style={styles.fotoHint}>Mínimo 2 fotos. Actualmente: {photos.length}</Text>
            <View style={styles.gallery}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={styles.thumbRow}>
                  {photos.map((p) => (
                    <View key={p.id} style={styles.thumbWrap}>
                      <Image source={{ uri: p.uri }} style={styles.thumb} />
                      <Pressable style={styles.trash} hitSlop={8} onPress={() => requestRemovePhoto(p.id)}>
                        <Ionicons name="trash" size={14} color="#fff" />
                      </Pressable>
                    </View>
                  ))}
                  {photos.length === 0 ? <Text style={styles.emptyGal}>Sin fotos aún</Text> : null}
                </View>
              </ScrollView>
            </View>

            <Pressable style={styles.confirm} onPress={handleConfirm}>
              <Text style={styles.confirmTxt}>Confirmar</Text>
            </Pressable>
          </ScrollView>
        </View>
      </Modal>

      <SelectModal
        visible={tipoPickRowId !== null}
        title="Tipo de sello"
        placeholderHint="Seleccione tipo"
        options={[...TIPO_SELLO_OPTS]}
        onClose={() => setTipoPickRowId(null)}
        onSelect={(value) => {
          if (!tipoPickRowId) return;
          setRows((r) => r.map((x) => (x.id === tipoPickRowId ? { ...x, tipoSello: value } : x)));
          setTipoPickRowId(null);
        }}
      />

      <ConfirmDeleteModal
        visible={pendingPhotoId !== null}
        onEliminar={() => removePhoto()}
        onCancelar={() => setPendingPhotoId(null)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#fff' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 16,
    paddingBottom: 12,
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E2E8F0',
  },
  headerTitle: { fontSize: 18, fontWeight: '800', color: '#111' },
  closeCircle: {
    position: 'absolute',
    right: 16,
    top: 14,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#334155',
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: { padding: 16, paddingBottom: 32 },
  rowBlock: { marginBottom: 14 },
  inputsRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  cell: { marginBottom: 0 },
  lab: { fontSize: 12, fontWeight: '600', color: '#475569', marginBottom: 6 },
  fakeInput: {
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    minHeight: 44,
    paddingHorizontal: 10,
    justifyContent: 'center',
    backgroundColor: '#F9FAFB',
  },
  fakeVal: { fontSize: 14, color: '#111', fontWeight: '600' },
  fakePh: { fontSize: 14, color: '#94A3B8' },
  codigoInput: {
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    minHeight: 44,
    paddingHorizontal: 10,
    fontSize: 14,
    color: '#111',
    backgroundColor: '#F9FAFB',
  },
  camBtn: {
    width: 48,
    height: 46,
    borderRadius: 8,
    backgroundColor: BLUE,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  rowHint: { fontSize: 11, color: '#94A3B8', marginTop: 6 },
  fotoTitle: { fontSize: 16, fontWeight: '800', marginTop: 16, marginBottom: 6, color: '#111' },
  fotoHint: { fontSize: 12, color: '#64748B', marginBottom: 10 },
  gallery: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    padding: 10,
    minHeight: 120,
    backgroundColor: '#FAFAFA',
  },
  thumbRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  thumbWrap: { position: 'relative' },
  thumb: { width: 96, height: 96, borderRadius: 8, backgroundColor: '#E5E7EB' },
  trash: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#DC2626',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyGal: { color: '#94A3B8', fontWeight: '600', paddingVertical: 20 },
  confirm: {
    marginTop: 22,
    backgroundColor: BLUE,
    borderRadius: 12,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmTxt: { color: '#fff', fontWeight: '800', fontSize: 16 },
});
