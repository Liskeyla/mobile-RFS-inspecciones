import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

type Props = {
  visible: boolean;
  message?: string;
  /** Texto del botón de acción (p. ej. «Eliminar» o «Confirmar»). */
  confirmLabel?: string;
  cancelLabel?: string;
  onEliminar: () => void;
  onCancelar: () => void;
};

const BLUE = '#1B3F6B';
const RED_CANCEL = '#9B1C1C';

export function ConfirmDeleteModal({
  visible,
  message = '¿Desea eliminar el siguiente archivo?',
  confirmLabel = 'Eliminar',
  cancelLabel = 'Cancelar',
  onEliminar,
  onCancelar,
}: Props) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancelar}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <Text style={styles.title}>{message}</Text>
          <View style={styles.row}>
            <Pressable style={[styles.btn, styles.eliminar]} onPress={onEliminar}>
              <Text style={styles.btnTextLight}>{confirmLabel}</Text>
            </Pressable>
            <Pressable style={[styles.btn, styles.cancelar]} onPress={onCancelar}>
              <Text style={styles.btnTextLight}>{cancelLabel}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingVertical: 20,
    paddingHorizontal: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#CBD5E1',
  },
  title: {
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '700',
    color: '#111',
    marginBottom: 20,
    lineHeight: 22,
  },
  row: { flexDirection: 'row', gap: 12 },
  btn: {
    flex: 1,
    borderRadius: 10,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  eliminar: { backgroundColor: BLUE },
  cancelar: { backgroundColor: RED_CANCEL },
  btnTextLight: { color: '#fff', fontWeight: '700', fontSize: 15 },
});
