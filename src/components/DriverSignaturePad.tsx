import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import type { StrokePath } from './DrawingPad';
import { DrawingPad } from './DrawingPad';

type Props = {
  paths: StrokePath[];
  onChangePaths: (next: StrokePath[]) => void;
};

export function DriverSignaturePad({ paths, onChangePaths }: Props) {
  const { width } = useWindowDimensions();
  const w = Math.min(width - 32, 400);
  const h = 160;
  const hasInk = paths.length > 0;

  return (
    <View style={styles.wrap}>
      <DrawingPad width={w} height={h} paths={paths} onChangePaths={onChangePaths} strokeColor="#0f172a" />
      {!hasInk ? <Text style={styles.hint}>Firme dentro del cuadro con el dedo</Text> : null}
      <Pressable style={styles.clear} hitSlop={8} onPress={() => onChangePaths([])}>
        <Text style={styles.clearTxt}>Limpiar firma</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginTop: 8,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    backgroundColor: '#fff',
    paddingBottom: 8,
    overflow: 'hidden',
  },
  hint: {
    position: 'absolute',
    alignSelf: 'center',
    top: '42%',
    color: '#94A3B8',
    fontSize: 13,
    fontWeight: '600',
    pointerEvents: 'none',
    zIndex: 1,
  },
  clear: { alignSelf: 'flex-end', marginRight: 10, marginTop: 4 },
  clearTxt: { color: '#1B3F6B', fontWeight: '700', fontSize: 13 },
});
