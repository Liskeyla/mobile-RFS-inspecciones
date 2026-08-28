import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useMemo, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';

import {
  CameraEvidenceField,
  type CapturedPhoto,
} from '../../components/CameraEvidenceField';
import { GpsFlowSteps } from '../../components/GpsFlowSteps';
import { GPS_FLOW_STEPS } from '../../data/gpsFlow';
import type { RootStackParamList } from '../../navigation/AppNavigator';

type Props = NativeStackScreenProps<RootStackParamList, 'GpsReparacionGlobeTracker'>;

const BLUE = '#1B3F6B';
const SCREEN_BG = '#F4F6F8';

const FALLAS = [
  'SIN SEÑAL',
  'ANTENA DAÑADA',
  'CABLEADO DEFECTUOSO',
  'EQUIPO NO ENCIENDE',
  'FALLA DE SINCRONIZACIÓN',
  'OTRO',
] as const;

const REPUESTOS = ['MODEM', 'ANTENA', 'CABLE CONEXIÓN', 'BASE MODEM'] as const;

/**
 * Módulo Reparación GPS (Operaciones), abierto desde Revisión cuando la marca es GLOBE TRACKER.
 */
export function GpsReparacionGlobeTrackerScreen({ navigation, route }: Props) {
  const data = route.params;

  const [falla, setFalla] = useState<(typeof FALLAS)[number]>('SIN SEÑAL');
  const [repuesto, setRepuesto] = useState<(typeof REPUESTOS)[number]>('MODEM');
  const [serieModem, setSerieModem] = useState(data.modemSerial ?? '');
  const [garantia, setGarantia] = useState(false);
  const [detalleReparacion, setDetalleReparacion] = useState('');
  const [evidence, setEvidence] = useState<CapturedPhoto[]>([]);

  const requiredOk = useMemo(
    () => detalleReparacion.trim().length > 0 && evidence.length > 0,
    [detalleReparacion, evidence.length]
  );

  const onSave = () => {
    if (!requiredOk) {
      Alert.alert(
        'Campos incompletos',
        'Detalle la reparación y tome al menos una evidencia fotográfica.'
      );
      return;
    }

    Alert.alert(
      'Reparación completada',
      `Contenedor ${data.containerNumber}\nSiguiente módulo: Instalación GPS.`,
      [
        {
          text: 'Ir a Instalación',
          onPress: () => navigation.navigate('GpsInstalacion'),
        },
      ]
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
        currentKey="reparacion"
        hint="Paso 2 · Reparación GPS (según marca). Al guardar, continúe con Instalación GPS."
      />

      <View style={styles.card}>
        <Text style={styles.section}>Contexto del flujo</Text>
        <InfoRow label="Contenedor" value={data.containerNumber} />
        <InfoRow label="Técnico" value={data.tecnico} />
        <InfoRow label="Torre" value={data.torre} />
        <InfoRow label="Marca" value={data.marcaGps} />
        <InfoRow label="Modelo GPS" value={data.modeloGps} />
        <InfoRow label="Máquina" value={data.maquina} />
        <InfoRow label="P/N" value={data.pnDispositivo} />
        {data.hallazgosVerificacion ? (
          <InfoRow label="Hallazgos verificación" value={data.hallazgosVerificacion} />
        ) : null}
      </View>

      <View style={styles.card}>
        <Text style={styles.section}>Reparación GPS</Text>

        <Text style={styles.label}>Tipo de falla *</Text>
        <View style={styles.chips}>
          {FALLAS.map((f) => (
            <Pressable
              key={f}
              style={[styles.chip, falla === f && styles.chipOn]}
              onPress={() => setFalla(f)}
            >
              <Text style={[styles.chipTxt, falla === f && styles.chipTxtOn]}>{f}</Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.label}>Repuesto utilizado *</Text>
        <View style={styles.chips}>
          {REPUESTOS.map((r) => (
            <Pressable
              key={r}
              style={[styles.chip, repuesto === r && styles.chipOn]}
              onPress={() => setRepuesto(r)}
            >
              <Text style={[styles.chipTxt, repuesto === r && styles.chipTxtOn]}>{r}</Text>
            </Pressable>
          ))}
        </View>

        {repuesto === 'MODEM' ? (
          <>
            <Text style={styles.label}>Serie del módem</Text>
            <TextInput
              style={styles.input}
              value={serieModem}
              onChangeText={setSerieModem}
              placeholder="Número de serie"
              placeholderTextColor="#94A3B8"
              autoCapitalize="characters"
            />
          </>
        ) : null}

        <View style={styles.switchRow}>
          <Text style={styles.switchLabel}>Aplica garantía</Text>
          <Switch value={garantia} onValueChange={setGarantia} />
        </View>

        <Text style={styles.label}>Detalle de la reparación *</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          value={detalleReparacion}
          onChangeText={setDetalleReparacion}
          placeholder="Describa el trabajo realizado en el dispositivo GLOBE TRACKER"
          placeholderTextColor="#94A3B8"
          multiline
          textAlignVertical="top"
        />
      </View>

      <View style={styles.card}>
        <CameraEvidenceField
          title="Evidencia de reparación"
          description="Tome fotos del dispositivo reparado / repuesto instalado."
          photos={evidence}
          onChange={setEvidence}
          required
        />
      </View>

      <Pressable
        style={[styles.submitBtn, !requiredOk && styles.submitBtnDisabled]}
        onPress={onSave}
      >
        <Text style={styles.submitBtnTxt}>Guardar reparación y cerrar flujo</Text>
      </Pressable>
    </ScrollView>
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
  textArea: { minHeight: 100, paddingTop: 12 },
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
  chipTxt: { fontSize: 11, fontWeight: '700', color: '#475569' },
  chipTxtOn: { color: '#fff' },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  switchLabel: { fontSize: 13, fontWeight: '700', color: '#334155' },
  submitBtn: {
    backgroundColor: BLUE,
    borderRadius: 12,
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitBtnDisabled: { opacity: 0.45 },
  submitBtnTxt: { color: '#fff', fontSize: 15, fontWeight: '800' },
});
