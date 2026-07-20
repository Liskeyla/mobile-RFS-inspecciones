import Ionicons from '@expo/vector-icons/Ionicons';
import { ResizeMode, Video } from 'expo-av';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { PRUEBA_VIDEO_MAX_SECONDS } from '../../services/mediaCapture';
import type { CapturedPruebaVideo } from '../../types/pruebaVideo';
import { VideoRecorderModal } from './VideoRecorderModal';

const TEAL = '#0f766e';

function formatDuration(ms: number): string {
  if (!ms) return '—';
  const totalSec = Math.round(ms / 1000);
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

type Props = {
  video: CapturedPruebaVideo | null;
  onVideoChange: (video: CapturedPruebaVideo | null) => void;
  comentarios: string;
  onComentariosChange: (text: string) => void;
  comentariosLabel?: string;
  recordButtonLabel?: string;
};

export function VideoCaptureBlock({
  video,
  onVideoChange,
  comentarios,
  onComentariosChange,
  comentariosLabel = 'Comentarios del inspector (opcional)',
  recordButtonLabel = 'REALIZAR VÍDEO',
}: Props) {
  const [recorderOpen, setRecorderOpen] = useState(false);

  const onEliminar = () => {
    Alert.alert('Eliminar video', '¿Desea eliminar el video grabado?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: () => onVideoChange(null),
      },
    ]);
  };

  return (
    <View style={styles.block}>
      {!video ? (
        <>
          <Text style={styles.hint}>
            Grabe un video con flash y audio (máx. {PRUEBA_VIDEO_MAX_SECONDS / 60} min).
          </Text>
          <Pressable style={styles.primaryBtn} onPress={() => setRecorderOpen(true)}>
            <Ionicons name="videocam-outline" size={20} color="#fff" />
            <Text style={styles.primaryBtnTxt}>{recordButtonLabel}</Text>
          </Pressable>
        </>
      ) : (
        <>
          <View style={styles.playerWrap}>
            <Video
              source={{ uri: video.uri }}
              style={styles.player}
              useNativeControls
              resizeMode={ResizeMode.CONTAIN}
              shouldPlay={false}
            />
          </View>
          <Text style={styles.duration}>Duración: {formatDuration(video.durationMs)}</Text>

          <View style={styles.actionRow}>
            <Pressable style={styles.secondaryBtn} onPress={onEliminar}>
              <Ionicons name="trash-outline" size={18} color="#b91c1c" />
              <Text style={styles.secondaryBtnTxtDanger}>Eliminar</Text>
            </Pressable>
            <Pressable style={styles.secondaryBtn} onPress={() => setRecorderOpen(true)}>
              <Ionicons name="refresh-outline" size={18} color={TEAL} />
              <Text style={styles.secondaryBtnTxt}>Volver a grabar</Text>
            </Pressable>
          </View>
        </>
      )}

      <Text style={styles.fieldLabel}>{comentariosLabel}</Text>
      <TextInput
        value={comentarios}
        onChangeText={onComentariosChange}
        placeholder="Observaciones del inspector..."
        placeholderTextColor="#94A3B8"
        multiline
        numberOfLines={3}
        style={styles.textArea}
        textAlignVertical="top"
      />

      <VideoRecorderModal
        visible={recorderOpen}
        onClose={() => setRecorderOpen(false)}
        onCaptured={(captured) => onVideoChange(captured)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: 10 },
  hint: { fontSize: 13, color: '#64748B', lineHeight: 18 },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: TEAL,
    borderRadius: 4,
    paddingVertical: 14,
  },
  primaryBtnTxt: { color: '#fff', fontWeight: '800', fontSize: 13 },
  playerWrap: {
    backgroundColor: '#000',
    borderRadius: 10,
    overflow: 'hidden',
    minHeight: 200,
  },
  player: { width: '100%', height: 220 },
  duration: { fontSize: 12, color: '#64748B', fontWeight: '600' },
  actionRow: { flexDirection: 'row', gap: 10 },
  secondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#fff',
    borderRadius: 8,
    paddingVertical: 10,
  },
  secondaryBtnTxt: { fontSize: 12, fontWeight: '700', color: TEAL },
  secondaryBtnTxtDanger: { fontSize: 12, fontWeight: '700', color: '#b91c1c' },
  fieldLabel: { fontSize: 13, fontWeight: '700', color: '#334155', marginTop: 4 },
  textArea: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    backgroundColor: '#fff',
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#0f172a',
    minHeight: 80,
  },
});
