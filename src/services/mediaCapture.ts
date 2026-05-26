import * as ImagePicker from 'expo-image-picker';
import { Alert } from 'react-native';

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

export type VideoRule =
  | { kind: 'optional' }
  | { kind: 'machine'; minMs: number; maxMs: number };

export async function captureVideo(
  rule: VideoRule = { kind: 'optional' },
): Promise<{ uri: string; durationMs: number } | null> {
  const ok = await ensureCameraPermission();
  if (!ok) return null;
  const result = await ImagePicker.launchCameraAsync({
    mediaTypes: ImagePicker.MediaTypeOptions.Videos,
    videoMaxDuration: 60,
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
  return { uri: asset.uri, durationMs };
}
