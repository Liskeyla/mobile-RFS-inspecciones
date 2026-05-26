import Ionicons from '@expo/vector-icons/Ionicons';
import { useMemo } from 'react';
import { useWindowDimensions } from 'react-native';
import { Image, Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { getScratchAspectRatio, getScratchImage } from '../assets/scratchImages';
import type { StrokePath } from './DrawingPad';
import { DrawingPad } from './DrawingPad';

export type ScratchSideKey = 'izq' | 'der' | 'puerta';

const TITLES: Record<ScratchSideKey, string> = {
  izq: 'LADO IZQUIERDO — Rayado de daños',
  der: 'LADO DERECHO — Rayado de daños',
  puerta: 'PUERTA — Rayado de daños',
};

const NOMENCLATURA = 'H Hueco · C Corte · D Hendidura · B Doblado · F Fisura · S Manchado · M Faltante';

type Props = {
  visible: boolean;
  side: ScratchSideKey;
  pathsBySide: Record<ScratchSideKey, StrokePath[]>;
  onChangePathsForSide: (side: ScratchSideKey, paths: StrokePath[]) => void;
  onClose: () => void;
};

export function ScratchInspectionModal({
  visible,
  side,
  pathsBySide,
  onChangePathsForSide,
  onClose,
}: Props) {
  const { width, height } = useWindowDimensions();
  const paths = pathsBySide[side] ?? [];
  const source = getScratchImage(side);
  /**
   * Calcula el rectángulo manteniendo el aspect ratio real de cada imagen,
   * para que la silueta del contenedor se vea completa SIN bandas vacías
   * (el SVG del DrawingPad cubre todo el área activa).
   */
  const { areaW, areaH } = useMemo(() => {
    const ratio = getScratchAspectRatio(side);
    const maxW = Math.min(width - 32, 400);
    const maxH = Math.max(180, height - 320);
    let w = maxW;
    let h = w / ratio;
    if (h > maxH) {
      h = maxH;
      w = h * ratio;
    }
    return { areaW: Math.round(w), areaH: Math.round(h) };
  }, [side, width, height]);

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.screen}>
        <View style={styles.head}>
          <Text style={styles.title}>{TITLES[side]}</Text>
          <Pressable hitSlop={12} style={styles.closeBtn} onPress={onClose}>
            <Ionicons name="close-circle" size={30} color="#334155" />
          </Pressable>
        </View>

        <Text style={styles.hint}>
          Dibuje sobre el contenedor la ubicación del daño usando la nomenclatura.
        </Text>
        <Text style={styles.legend}>{NOMENCLATURA}</Text>

        <View style={[styles.padArea, { width: areaW, height: areaH }]}>
          <View pointerEvents="none" style={StyleSheet.absoluteFill}>
            <Image
              source={source}
              style={{ width: areaW, height: areaH, resizeMode: 'contain' }}
            />
          </View>
          <DrawingPad
            width={areaW}
            height={areaH}
            paths={paths}
            onChangePaths={(next) => onChangePathsForSide(side, next)}
          />
        </View>

        <View style={styles.actions}>
          <Pressable style={styles.clear} onPress={() => onChangePathsForSide(side, [])}>
            <Text style={styles.clearText}>Limpiar trazo</Text>
          </Pressable>
          <Pressable style={styles.done} onPress={onClose}>
            <Text style={styles.doneText}>Listo</Text>
          </Pressable>
        </View>

        <View style={{ flex: 1 }} />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#fff',
    paddingTop: 16,
    paddingHorizontal: 16,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 8,
  },
  title: { flex: 1, fontSize: 17, fontWeight: '700', color: '#0f172a' },
  closeBtn: { marginTop: -4 },
  hint: { fontSize: 13, color: '#64748B', marginBottom: 4 },
  legend: {
    fontSize: 12,
    color: '#0f172a',
    fontWeight: '600',
    marginBottom: 10,
    backgroundColor: '#F1F5F9',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
    overflow: 'hidden',
  },
  padArea: {
    alignSelf: 'center',
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
  },
  actions: { flexDirection: 'row', gap: 12, marginTop: 16 },
  clear: {
    flex: 1,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    backgroundColor: '#F8FAFC',
  },
  clearText: { fontWeight: '700', color: '#334155' },
  done: {
    flex: 1,
    borderRadius: 10,
    backgroundColor: '#2C537A',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
  },
  doneText: { color: '#fff', fontWeight: '800' },
});
