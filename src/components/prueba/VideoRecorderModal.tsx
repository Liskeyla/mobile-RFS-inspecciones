import Ionicons from '@expo/vector-icons/Ionicons';
import {
  CameraView,
  FlashMode,
  useCameraPermissions,
  useMicrophonePermissions,
} from 'expo-camera';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { captureVideo, PRUEBA_VIDEO_MAX_SECONDS } from '../../services/mediaCapture';
import type { CapturedPruebaVideo } from '../../types/pruebaVideo';

const FLASH_CYCLE: FlashMode[] = ['off', 'on', 'auto'];

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

type Props = {
  visible: boolean;
  onClose: () => void;
  onCaptured: (video: CapturedPruebaVideo) => void;
};

export function VideoRecorderModal({ visible, onClose, onCaptured }: Props) {
  const cameraRef = useRef<CameraView>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const elapsedRef = useRef(0);
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const [micPermission, requestMicPermission] = useMicrophonePermissions();
  const [flash, setFlash] = useState<FlashMode>('off');
  const [cameraReady, setCameraReady] = useState(false);
  const [recording, setRecording] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!visible) {
      setRecording(false);
      setElapsedSec(0);
      elapsedRef.current = 0;
      setCameraReady(false);
      setFlash('off');
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }
  }, [visible]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const ensurePermissions = useCallback(async (): Promise<boolean> => {
    if (!cameraPermission?.granted) {
      const cam = await requestCameraPermission();
      if (!cam.granted) return false;
    }
    if (!micPermission?.granted) {
      const mic = await requestMicPermission();
      if (!mic.granted) return false;
    }
    return true;
  }, [cameraPermission?.granted, micPermission?.granted, requestCameraPermission, requestMicPermission]);

  const finishCapture = useCallback(
    (uri: string, durationMs: number) => {
      onCaptured({ uri, durationMs });
      onClose();
    },
    [onCaptured, onClose],
  );

  const startWebFallback = useCallback(async () => {
    setBusy(true);
    try {
      const vid = await captureVideo({ kind: 'prueba' });
      if (vid?.uri) finishCapture(vid.uri, vid.durationMs || 0);
    } finally {
      setBusy(false);
    }
  }, [finishCapture]);

  const stopRecording = useCallback(async () => {
    if (!cameraRef.current || !recording) return;
    cameraRef.current.stopRecording();
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setRecording(false);
  }, [recording]);

  const startRecording = async () => {
    if (Platform.OS === 'web') {
      await startWebFallback();
      return;
    }

    const ok = await ensurePermissions();
    if (!ok || !cameraRef.current || !cameraReady) return;

    setRecording(true);
    setElapsedSec(0);
    elapsedRef.current = 0;
    timerRef.current = setInterval(() => {
      elapsedRef.current += 1;
      setElapsedSec(elapsedRef.current);
      if (elapsedRef.current >= PRUEBA_VIDEO_MAX_SECONDS) {
        void stopRecording();
      }
    }, 1000);

    try {
      const result = await cameraRef.current.recordAsync({ maxDuration: PRUEBA_VIDEO_MAX_SECONDS });
      if (result?.uri) {
        finishCapture(result.uri, elapsedRef.current * 1000);
      }
    } catch {
      // grabación cancelada
    } finally {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      setRecording(false);
    }
  };

  const cycleFlash = () => {
    setFlash((current) => {
      const idx = FLASH_CYCLE.indexOf(current);
      return FLASH_CYCLE[(idx + 1) % FLASH_CYCLE.length];
    });
  };

  const flashLabel = flash === 'on' ? 'Flash ON' : flash === 'auto' ? 'Flash AUTO' : 'Flash OFF';

  if (!visible) return null;

  if (Platform.OS === 'web') {
    return (
      <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
        <View style={styles.webFallback}>
          <Text style={styles.webTitle}>Grabar video (máx. 2 min)</Text>
          <Text style={styles.webHint}>
            En web se abrirá la cámara del navegador con audio. Duración máxima: 2 minutos.
          </Text>
          <Pressable style={styles.recordBtn} onPress={() => void startWebFallback()} disabled={busy}>
            {busy ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Ionicons name="videocam" size={22} color="#fff" />
                <Text style={styles.recordBtnTxt}>Abrir cámara</Text>
              </>
            )}
          </Pressable>
          <Pressable style={styles.cancelBtn} onPress={onClose}>
            <Text style={styles.cancelBtnTxt}>Cancelar</Text>
          </Pressable>
        </View>
      </Modal>
    );
  }

  if (!cameraPermission?.granted || !micPermission?.granted) {
    return (
      <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
        <View style={styles.webFallback}>
          <Text style={styles.webTitle}>Permisos requeridos</Text>
          <Text style={styles.webHint}>
            Se necesita acceso a la cámara y al micrófono para grabar el video con audio.
          </Text>
          <Pressable style={styles.recordBtn} onPress={() => void ensurePermissions()}>
            <Text style={styles.recordBtnTxt}>Conceder permisos</Text>
          </Pressable>
          <Pressable style={styles.cancelBtn} onPress={onClose}>
            <Text style={styles.cancelBtnTxt}>Cancelar</Text>
          </Pressable>
        </View>
      </Modal>
    );
  }

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.recorder}>
        <CameraView
          ref={cameraRef}
          style={styles.camera}
          facing="back"
          mode="video"
          flash={flash}
          mute={false}
          onCameraReady={() => setCameraReady(true)}
        />

        <View style={styles.topBar}>
          <Pressable style={styles.topBtn} onPress={onClose}>
            <Ionicons name="close" size={26} color="#fff" />
          </Pressable>
          <Pressable style={styles.topBtn} onPress={cycleFlash}>
            <Ionicons name={flash === 'off' ? 'flash-off' : 'flash'} size={22} color="#fff" />
            <Text style={styles.flashTxt}>{flashLabel}</Text>
          </Pressable>
        </View>

        <View style={styles.bottomBar}>
          <Text style={styles.timer}>
            {formatTimer(elapsedSec)} / {formatTimer(PRUEBA_VIDEO_MAX_SECONDS)}
          </Text>
          <Text style={styles.audioHint}>Audio activado · máx. 2 min</Text>

          <Pressable
            style={[styles.shutterOuter, recording && styles.shutterOuterActive]}
            onPress={() => (recording ? void stopRecording() : void startRecording())}
            disabled={!cameraReady || busy}
          >
            <View style={[styles.shutterInner, recording && styles.shutterInnerActive]} />
          </Pressable>

          <Text style={styles.shutterHint}>
            {recording ? 'Toque para detener' : 'Toque para grabar'}
          </Text>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  recorder: { flex: 1, backgroundColor: '#000' },
  camera: { flex: 1 },
  topBar: {
    position: 'absolute',
    top: 48,
    left: 16,
    right: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  topBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(0,0,0,0.45)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
  },
  flashTxt: { color: '#fff', fontSize: 11, fontWeight: '700' },
  bottomBar: {
    position: 'absolute',
    bottom: 40,
    left: 0,
    right: 0,
    alignItems: 'center',
    gap: 8,
  },
  timer: { color: '#fff', fontSize: 16, fontWeight: '800' },
  audioHint: { color: 'rgba(255,255,255,0.75)', fontSize: 11 },
  shutterOuter: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 4,
    borderColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  shutterOuterActive: { borderColor: '#ef4444' },
  shutterInner: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#ef4444',
  },
  shutterInnerActive: {
    width: 28,
    height: 28,
    borderRadius: 6,
    backgroundColor: '#ef4444',
  },
  shutterHint: { color: '#fff', fontSize: 12, fontWeight: '600' },
  webFallback: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#111',
  },
  webTitle: { color: '#fff', fontSize: 20, fontWeight: '800', marginBottom: 12 },
  webHint: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  recordBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#0f766e',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 8,
    minWidth: 200,
    justifyContent: 'center',
  },
  recordBtnTxt: { color: '#fff', fontWeight: '800', fontSize: 14 },
  cancelBtn: { marginTop: 16, padding: 12 },
  cancelBtnTxt: { color: 'rgba(255,255,255,0.7)', fontSize: 14, fontWeight: '600' },
});
