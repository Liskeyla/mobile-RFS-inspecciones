import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useMemo, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import {
  CameraEvidenceField,
  type CapturedPhoto,
} from '../../components/CameraEvidenceField';
import { GpsFlowSteps } from '../../components/GpsFlowSteps';
import { TechnicianSelect } from '../../components/TechnicianSelect';
import { TorreSelect } from '../../components/TorreSelect';
import { GPS_FLOW_STEPS } from '../../data/gpsFlow';
import { getGpsInstallItem } from '../../data/gpsMock';
import type { RootStackParamList } from '../../navigation/AppNavigator';

type Props = NativeStackScreenProps<RootStackParamList, 'GpsInstalacionAsistente'>;

const BLUE = '#1B3F6B';
const SCREEN_BG = '#F4F6F8';

const MACHINES = ['THERMOKING', 'STARCOOL', 'DAIKIN', 'CARRIER'] as const;
type MachineBrand = (typeof MACHINES)[number];

type PhotoGroupKey =
  | 'placaGps'
  | 'placaContenedor'
  | 'luzVerde'
  | 'stickers';

const PHOTO_GROUPS: {
  key: PhotoGroupKey;
  title: string;
  description: string;
}[] = [
  {
    key: 'placaGps',
    title: 'Foto de la placa del GPS',
    description: 'Capture ahora la placa / identificación del dispositivo GPS.',
  },
  {
    key: 'placaContenedor',
    title: 'Foto de la placa del contenedor',
    description: 'Capture ahora la placa del contenedor con el número visible.',
  },
  {
    key: 'luzVerde',
    title: 'Foto de la luz verde de sincronización',
    description: 'Capture ahora la luz verde indicando sincronización correcta.',
  },
  {
    key: 'stickers',
    title: 'Fotos de los stickers colocados',
    description: 'Capture ahora los stickers instalados en el equipo.',
  },
];

function mapMachine(value: string): MachineBrand {
  const u = value.toUpperCase();
  if (u.includes('THERMO')) return 'THERMOKING';
  if (u.includes('STAR')) return 'STARCOOL';
  if (u.includes('DAIKIN')) return 'DAIKIN';
  return 'CARRIER';
}

/**
 * Formulario de Instalación GPS.
 * Evidencias fotográficas por captura en el momento (cámara).
 */
export function GpsInstalacionAsistenteScreen({ navigation, route }: Props) {
  const item = getGpsInstallItem(route.params.installId);

  const [tecnico, setTecnico] = useState('');
  const [torre, setTorre] = useState('');
  const [maquina, setMaquina] = useState<MachineBrand>(() =>
    item ? mapMachine(item.maquina) : 'CARRIER'
  );
  const [serialGps, setSerialGps] = useState('');
  const [observaciones, setObservaciones] = useState('');
  const [photos, setPhotos] = useState<Record<PhotoGroupKey, CapturedPhoto[]>>({
    placaGps: [],
    placaContenedor: [],
    luzVerde: [],
    stickers: [],
  });

  const requiredOk = useMemo(
    () =>
      tecnico.trim().length > 0 &&
      torre.trim().length > 0 &&
      serialGps.trim().length > 0 &&
      photos.placaGps.length > 0 &&
      photos.placaContenedor.length > 0 &&
      photos.luzVerde.length > 0 &&
      photos.stickers.length > 0,
    [tecnico, torre, serialGps, photos]
  );

  if (!item) {
    return (
      <View style={styles.center}>
        <Text style={styles.missing}>Contenedor no encontrado en la cola de instalación.</Text>
      </View>
    );
  }

  const onSubmit = () => {
    if (!requiredOk) {
      Alert.alert(
        'Campos incompletos',
        'Complete técnico, torre, máquina, serial del GPS y tome al menos una foto en cada evidencia requerida.'
      );
      return;
    }

    Alert.alert(
      'Flujo GPS completado',
      `Contenedor ${item.containerNumber}\nInstalación registrada. Proceso finalizado.`,
      [{ text: 'OK', onPress: () => navigation.navigate('GpsOperaciones') }]
    );
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <GpsFlowSteps
        steps={[...GPS_FLOW_STEPS]}
        currentKey="instalacion"
        hint="Paso 3 · Instalación GPS. Cierra el flujo después de Revisión y, si aplicó, de Reparación."
      />

      <View style={styles.card}>
        <Text style={styles.section}>Información del contenedor</Text>
        <InfoRow label="Número de contenedor" value={item.containerNumber} />
        <InfoRow label="Línea" value={item.linea} />
        <InfoRow label="Modelo GPS" value={item.modelo} />
        <InfoRow label="Marca GPS" value={item.marcaGps} />
        <InfoRow label="Estado" value={item.estado} />
        <InfoRow label="Fecha de asignación" value={item.fechaAsignacion} />
        <InfoRow label="Patio" value={item.patio} />
      </View>

      <View style={styles.card}>
        <Text style={styles.lead}>
          Información requerida para el proceso de instalación del GPS en el contenedor.
        </Text>

        <FieldLabel text="Nombre del Técnico" required />
        <TechnicianSelect value={tecnico} onChange={setTecnico} />

        <FieldLabel text="Torre instalación / reparación de GPS" required />
        <TorreSelect value={torre} onChange={setTorre} />

        <FieldLabel text="Máquina" required />
        <View style={styles.chips}>
          {MACHINES.map((m) => (
            <Pressable
              key={m}
              style={[styles.chip, maquina === m && styles.chipOn]}
              onPress={() => setMaquina(m)}
            >
              <Text style={[styles.chipTxt, maquina === m && styles.chipTxtOn]}>{m}</Text>
            </Pressable>
          ))}
        </View>

        <FieldLabel text="Serial del GPS" required />
        <TextInput
          style={styles.input}
          value={serialGps}
          onChangeText={setSerialGps}
          placeholder="Ejemplo: JUCA625262453"
          placeholderTextColor="#94A3B8"
          autoCapitalize="characters"
        />
      </View>

      {PHOTO_GROUPS.map((group) => (
        <View key={group.key} style={styles.card}>
          <CameraEvidenceField
            title={group.title}
            description={group.description}
            photos={photos[group.key]}
            onChange={(next) =>
              setPhotos((prev) => ({
                ...prev,
                [group.key]: next,
              }))
            }
            required
          />
        </View>
      ))}

      <View style={styles.card}>
        <FieldLabel text="Observaciones" />
        <TextInput
          style={[styles.input, styles.textArea]}
          value={observaciones}
          onChangeText={setObservaciones}
          placeholder="Detalle observaciones de la instalación"
          placeholderTextColor="#94A3B8"
          multiline
          textAlignVertical="top"
        />
      </View>

      <Pressable
        style={[styles.submitBtn, !requiredOk && styles.submitBtnDisabled]}
        onPress={onSubmit}
      >
        <Text style={styles.submitBtnTxt}>Guardar instalación</Text>
      </Pressable>
    </ScrollView>
  );
}

function FieldLabel({ text, required }: { text: string; required?: boolean }) {
  return (
    <Text style={styles.label}>
      {text}
      {required ? <Text style={styles.req}> *</Text> : null}
    </Text>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: SCREEN_BG },
  content: { padding: 16, paddingBottom: 40 },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: SCREEN_BG,
  },
  missing: { color: '#64748B', fontSize: 14 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
    marginBottom: 12,
  },
  section: {
    fontSize: 13,
    fontWeight: '800',
    color: BLUE,
    letterSpacing: 0.2,
    marginBottom: 12,
  },
  lead: {
    fontSize: 13,
    color: '#64748B',
    lineHeight: 18,
    marginBottom: 12,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 8,
  },
  infoLabel: { fontSize: 12, color: '#94A3B8', fontWeight: '600', width: 130 },
  infoValue: {
    flex: 1,
    fontSize: 13,
    color: '#334155',
    fontWeight: '700',
    textAlign: 'right',
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
    marginBottom: 6,
    marginTop: 4,
  },
  req: { color: '#DC2626' },
  input: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 14,
    color: '#0f172a',
    backgroundColor: '#F8FAFC',
    marginBottom: 12,
  },
  textArea: { minHeight: 96, paddingTop: 12 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  chip: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#fff',
  },
  chipOn: { backgroundColor: BLUE, borderColor: BLUE },
  chipTxt: { fontSize: 12, fontWeight: '700', color: '#475569' },
  chipTxtOn: { color: '#fff' },
  submitBtn: {
    backgroundColor: BLUE,
    borderRadius: 12,
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  submitBtnDisabled: { opacity: 0.45 },
  submitBtnTxt: { color: '#fff', fontSize: 15, fontWeight: '800' },
});
