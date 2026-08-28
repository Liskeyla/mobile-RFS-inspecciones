import Ionicons from '@expo/vector-icons/Ionicons';
import * as ImagePicker from 'expo-image-picker';
import { Alert, Image, Pressable, StyleSheet, Text, View } from 'react-native';

const BLUE = '#1B3F6B';
const MAX_PHOTOS = 5;
const MAX_FILE_MB = 100;

export type CapturedPhoto = {
  id: string;
  uri: string;
  name: string;
  takenAt: string;
};

type Props = {
  title: string;
  description?: string;
  exampleLabel?: string;
  exampleSource?: number;
  exampleVariant?: 'portrait' | 'landscape';
  photos: CapturedPhoto[];
  onChange: (photos: CapturedPhoto[]) => void;
  required?: boolean;
};

/**
 * Evidencia fotográfica por captura en el momento (cámara).
 * No usa galería: el técnico toma la foto al instante.
 */
export function CameraEvidenceField({
  title,
  description,
  exampleLabel,
  exampleSource,
  exampleVariant = 'landscape',
  photos,
  onChange,
  required,
}: Props) {
  const remaining = MAX_PHOTOS - photos.length;
  const canCapture = remaining > 0;

  const takePhoto = async () => {
    if (!canCapture) {
      Alert.alert('Límite', `Solo se permiten hasta ${MAX_PHOTOS} fotos.`);
      return;
    }

    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        'Permiso de cámara',
        'Active el acceso a la cámara para tomar la evidencia en el momento.'
      );
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      quality: 0.85,
      allowsEditing: false,
      exif: false,
    });

    if (result.canceled || !result.assets?.[0]) return;

    const asset = result.assets[0];
    const sizeMb = (asset.fileSize ?? 0) / (1024 * 1024);
    if (asset.fileSize && sizeMb > MAX_FILE_MB) {
      Alert.alert('Archivo muy grande', `La foto supera ${MAX_FILE_MB} MB. Intente de nuevo.`);
      return;
    }

    const now = new Date();
    const stamp = now.toLocaleString('es-EC', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    const photo: CapturedPhoto = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      uri: asset.uri,
      name: asset.fileName ?? `captura-${photos.length + 1}.jpg`,
      takenAt: stamp,
    };

    onChange([...photos, photo].slice(0, MAX_PHOTOS));
  };

  const removePhoto = (id: string) => {
    onChange(photos.filter((p) => p.id !== id));
  };

  return (
    <View>
      <Text style={styles.label}>
        {title}
        {required ? <Text style={styles.req}> *</Text> : null}
      </Text>

      {description ? <Text style={styles.hint}>{description}</Text> : null}

      {exampleSource ? (
        <>
          {exampleLabel ? <Text style={styles.exampleLabel}>{exampleLabel}</Text> : null}
          <View
            style={[
              styles.exampleFrame,
              exampleVariant === 'portrait'
                ? styles.exampleFramePortrait
                : styles.exampleFrameLandscape,
            ]}
          >
            <Image source={exampleSource} style={styles.exampleImage} resizeMode="contain" />
          </View>
        </>
      ) : null}

      <View style={styles.metaRow}>
        <View style={styles.metaPill}>
          <Ionicons name="camera-outline" size={14} color={BLUE} />
          <Text style={styles.metaTxt}>Captura en el momento</Text>
        </View>
        <Text style={styles.countTxt}>
          {photos.length}/{MAX_PHOTOS}
        </Text>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={photos.length === 0 ? 'Tomar foto' : 'Tomar otra foto'}
        style={({ pressed }) => [
          styles.captureBtn,
          !canCapture && styles.captureBtnDisabled,
          pressed && canCapture && styles.captureBtnPressed,
        ]}
        onPress={takePhoto}
        disabled={!canCapture}
      >
        <View style={styles.captureIcon}>
          <Ionicons name="camera" size={22} color="#fff" />
        </View>
        <View style={styles.captureBody}>
          <Text style={styles.captureTitle}>
            {photos.length === 0 ? 'Tomar foto ahora' : 'Tomar otra foto'}
          </Text>
          <Text style={styles.captureSub}>
            {canCapture
              ? `Use la cámara del dispositivo. Quedan ${remaining} captura${remaining === 1 ? '' : 's'}.`
              : 'Límite de capturas alcanzado.'}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={BLUE} />
      </Pressable>

      {photos.length > 0 ? (
        <View style={styles.grid}>
          {photos.map((photo, index) => (
            <View key={photo.id} style={styles.shotCard}>
              <Image source={{ uri: photo.uri }} style={styles.shotImage} />
              <View style={styles.shotInfo}>
                <Text style={styles.shotName} numberOfLines={1}>
                  Foto {index + 1}
                </Text>
                <Text style={styles.shotTime} numberOfLines={1}>
                  {photo.takenAt}
                </Text>
              </View>
              <Pressable
                accessibilityLabel={`Eliminar foto ${index + 1}`}
                style={styles.deleteBtn}
                onPress={() => removePhoto(photo.id)}
                hitSlop={8}
              >
                <Ionicons name="trash-outline" size={18} color="#B91C1C" />
              </Pressable>
            </View>
          ))}
        </View>
      ) : (
        <View style={styles.emptyHint}>
          <Ionicons name="image-outline" size={18} color="#94A3B8" />
          <Text style={styles.emptyHintTxt}>Aún no hay capturas en este campo.</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
    marginBottom: 6,
    marginTop: 4,
  },
  req: { color: '#DC2626' },
  hint: {
    fontSize: 12,
    color: '#64748B',
    lineHeight: 17,
    marginBottom: 12,
  },
  exampleLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#94A3B8',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  exampleFrame: {
    width: '100%',
    borderRadius: 12,
    backgroundColor: '#0F172A',
    overflow: 'hidden',
    marginBottom: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  exampleFramePortrait: { height: 420 },
  exampleFrameLandscape: { height: 240 },
  exampleImage: { width: '100%', height: '100%' },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  metaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#EFF6FF',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  metaTxt: { fontSize: 11, fontWeight: '700', color: BLUE },
  countTxt: { fontSize: 12, fontWeight: '800', color: '#64748B' },
  captureBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: '#93C5FD',
    borderRadius: 14,
    padding: 12,
    backgroundColor: '#F8FBFF',
    marginBottom: 12,
  },
  captureBtnPressed: { opacity: 0.92, transform: [{ scale: 0.99 }] },
  captureBtnDisabled: { opacity: 0.45 },
  captureIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: BLUE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  captureBody: { flex: 1 },
  captureTitle: { fontSize: 14, fontWeight: '800', color: BLUE },
  captureSub: { fontSize: 12, color: '#64748B', marginTop: 2, lineHeight: 16 },
  grid: { gap: 8 },
  shotCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    padding: 8,
    backgroundColor: '#fff',
  },
  shotImage: {
    width: 56,
    height: 56,
    borderRadius: 10,
    backgroundColor: '#E2E8F0',
  },
  shotInfo: { flex: 1 },
  shotName: { fontSize: 13, fontWeight: '700', color: '#0f172a' },
  shotTime: { fontSize: 11, color: '#94A3B8', marginTop: 2 },
  deleteBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FEF2F2',
  },
  emptyHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 4,
  },
  emptyHintTxt: { fontSize: 12, color: '#94A3B8' },
});
