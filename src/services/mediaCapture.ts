import * as ImagePicker from 'expo-image-picker';
import { Alert, Platform } from 'react-native';

export async function ensureCameraPermission(): Promise<boolean> {
  const { status } = await ImagePicker.requestCameraPermissionsAsync();
  if (status !== ImagePicker.PermissionStatus.GRANTED) {
    Alert.alert('Permiso de cámara', 'Active el permiso de cámara en ajustes para capturar evidencias.');
    return false;
  }
  return true;
}

export async function capturePhoto(): Promise<{ uri: string } | null> {
  const ok = await ensureCameraPermission();
  if (!ok) return null;
  const result = await ImagePicker.launchCameraAsync({
    mediaTypes: ImagePicker.MediaTypeOptions.Images,
    quality: 0.85,
  });
  if (result.canceled || !result.assets?.[0]?.uri) return null;
  return { uri: result.assets[0].uri };
}

export const PRUEBA_VIDEO_MAX_SECONDS = 120;

export type VideoRule =
  | { kind: 'optional' }
  | { kind: 'machine'; minMs: number; maxMs: number }
  | { kind: 'prueba' };

export async function captureVideo(
  rule: VideoRule = { kind: 'optional' },
): Promise<{ uri: string; durationMs: number } | null> {
  const ok = await ensureCameraPermission();
  if (!ok) return null;
  const maxDuration =
    rule.kind === 'prueba'
      ? PRUEBA_VIDEO_MAX_SECONDS
      : rule.kind === 'machine'
        ? Math.ceil(rule.maxMs / 1000)
        : 60;

  const result = await ImagePicker.launchCameraAsync({
    mediaTypes: ImagePicker.MediaTypeOptions.Videos,
    videoMaxDuration: maxDuration,
    quality: 1,
  });
  if (result.canceled || !result.assets?.[0]?.uri) return null;
  const asset = result.assets[0];
  // Expo ImagePicker: en algunas plataformas duration viene en segundos.
  const rawDur = asset.duration ?? 0;
  const durationMs = rawDur && rawDur < 1000 ? Math.round(rawDur * 1000) : rawDur;
  if (rule.kind === 'machine') {
    if (!durationMs || durationMs < rule.minMs || durationMs > rule.maxMs) {
      Alert.alert(
        'Duración del video',
        durationMs
          ? `El video de máquina debe durar entre ${Math.round(rule.minMs / 1000)} s y ${Math.round(
              rule.maxMs / 1000,
            )} s. Duración detectada: ${Math.round(durationMs / 1000)} s.`
          : `No se pudo validar la duración. Grabe entre ${Math.round(rule.minMs / 1000)} s y ${Math.round(
              rule.maxMs / 1000,
            )} s.`,
      );
      return null;
    }
  }

  if (rule.kind === 'prueba') {
    const maxMs = PRUEBA_VIDEO_MAX_SECONDS * 1000;
    if (durationMs && durationMs > maxMs) {
      Alert.alert(
        'Duración del video',
        `El video no puede superar ${PRUEBA_VIDEO_MAX_SECONDS} segundos (2 minutos).`,
      );
      return null;
    }
  }
  return { uri: asset.uri, durationMs };
}

/** Permite seleccionar cualquier archivo (web: input file; móvil: biblioteca). */
export async function pickDocument(): Promise<{ uri: string; name: string } | null> {
  if (Platform.OS === 'web') {
    return new Promise((resolve) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '*/*';
      input.onchange = () => {
        const file = input.files?.[0];
        if (!file) {
          resolve(null);
          return;
        }
        resolve({ uri: URL.createObjectURL(file), name: file.name });
      };
      input.click();
    });
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ImagePicker.MediaTypeOptions.All,
    allowsMultipleSelection: false,
  });
  if (result.canceled || !result.assets?.[0]?.uri) return null;
  const asset = result.assets[0];
  const name = asset.fileName ?? asset.uri.split('/').pop() ?? 'archivo';
  return { uri: asset.uri, name };
}
