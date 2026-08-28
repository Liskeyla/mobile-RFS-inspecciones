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
import { FormDropdown } from '../../components/FormDropdown';
import { GpsFlowSteps } from '../../components/GpsFlowSteps';
import { TechnicianSelect } from '../../components/TechnicianSelect';
import { TorreSelect } from '../../components/TorreSelect';
import { GPS_FLOW_STEPS } from '../../data/gpsFlow';
import { getGpsRevisionItem, GPS_BRANDS } from '../../data/gpsMock';
import type { RootStackParamList } from '../../navigation/AppNavigator';

type Props = NativeStackScreenProps<RootStackParamList, 'GpsRevisionDetalle'>;

const BLUE = '#1B3F6B';
const SCREEN_BG = '#F4F6F8';

const REF_FOTO_FRONTAL = require('../../../assets/gps/foto-frontal-contenedor-ejemplo.png');

const MACHINES = ['THERMOKING', 'STARCOOL', 'DAIKIN', 'CARRIER'] as const;
type MachineBrand = (typeof MACHINES)[number];

function mapMachine(value: string): MachineBrand {
  const u = value.toUpperCase();
  if (u.includes('THERMO')) return 'THERMOKING';
  if (u.includes('STAR')) return 'STARCOOL';
  if (u.includes('DAIKIN')) return 'DAIKIN';
  return 'CARRIER';
}

/**
 * Módulo Revisión GPS (Operaciones).
 * Captura marca/modelo y datos; continúa a la fase de verificación física
 * dentro del mismo módulo Revisión.
 */
export function GpsRevisionDetalleScreen({ navigation, route }: Props) {
  const item = getGpsRevisionItem(route.params.revisionId);

  const [tecnico, setTecnico] = useState('');
  const [torre, setTorre] = useState('');
  const [maquina, setMaquina] = useState<MachineBrand>(() =>
    item ? mapMachine(item.maquina) : 'CARRIER'
  );
  const [marcaGps, setMarcaGps] = useState(item?.marcaGps ?? '');
  const [modeloGps, setModeloGps] = useState('');
  const [modeloContenedor, setModeloContenedor] = useState('');
  const [softwareControlador, setSoftwareControlador] = useState('');
  const [pnDispositivo, setPnDispositivo] = useState('');
  const [observaciones, setObservaciones] = useState('');
  const [frontalPhotos, setFrontalPhotos] = useState<CapturedPhoto[]>([]);

  const requiredOk = useMemo(
    () =>
      tecnico.trim().length > 0 &&
      torre.trim().length > 0 &&
      marcaGps.trim().length > 0 &&
      modeloGps.trim().length > 0 &&
      modeloContenedor.trim().length > 0 &&
      softwareControlador.trim().length > 0 &&
      pnDispositivo.trim().length > 0 &&
      frontalPhotos.length > 0,
    [
      tecnico,
      torre,
      marcaGps,
      modeloGps,
      modeloContenedor,
      softwareControlador,
      pnDispositivo,
      frontalPhotos.length,
    ]
  );

  if (!item) {
    return (
      <View style={styles.center}>
        <Text style={styles.missing}>Contenedor no encontrado en la cola de revisión.</Text>
      </View>
    );
  }

  const onContinue = () => {
    if (!requiredOk) {
      Alert.alert(
        'Campos incompletos',
        'Complete técnico, torre, marca/modelo GPS, datos técnicos y tome la foto frontal.'
      );
      return;
    }

    navigation.navigate('GpsVerificacionFisica', {
      revisionId: item.id,
      containerNumber: item.containerNumber,
      linea: item.linea,
      tecnico,
      torre,
      maquina,
      marcaGps,
      modeloGps: modeloGps.trim(),
      modeloContenedor: modeloContenedor.trim(),
      softwareControlador: softwareControlador.trim(),
      pnDispositivo: pnDispositivo.trim(),
      observaciones: observaciones.trim(),
      modemSerial: item.modemSerial,
    });
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <GpsFlowSteps
        steps={[...GPS_FLOW_STEPS]}
        currentKey="revision"
        hint="Paso 1 · Revisión: registre marca, modelo y datos del GPS. Luego continúa la verificación física. Después: Reparación (si aplica) e Instalación."
      />

      <View style={styles.card}>
        <Text style={styles.section}>Información del contenedor</Text>
        <InfoRow label="Número de contenedor" value={item.containerNumber} />
        <InfoRow label="Línea" value={item.linea} />
        <InfoRow label="Estado" value={item.estado} />
        <InfoRow label="Fecha de asignación" value={item.fechaAsignacion} />
        <InfoRow label="Patio" value={item.patio} />
        <InfoRow label="Serie módem" value={item.modemSerial ?? '—'} />
      </View>

      <View style={styles.card}>
        <Text style={styles.section}>Datos de revisión GPS</Text>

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

        <FieldLabel text="Marca GPS" required />
        <FormDropdown
          value={marcaGps}
          options={GPS_BRANDS}
          onChange={setMarcaGps}
          placeholder="Seleccione la marca GPS"
          accessibilityLabel="Seleccionar marca GPS"
        />

        <FieldLabel text="Modelo GPS" required />
        <TextInput
          style={styles.input}
          value={modeloGps}
          onChangeText={setModeloGps}
          placeholder="Ejemplo: GT2 / LT-200 / GT 1100"
          placeholderTextColor="#94A3B8"
          autoCapitalize="characters"
        />

        <FieldLabel text="Modelo de contenedor" required />
        <TextInput
          style={styles.input}
          value={modeloContenedor}
          onChangeText={setModeloContenedor}
          placeholder='Ejemplo: "541-004"'
          placeholderTextColor="#94A3B8"
          autoCapitalize="characters"
        />

        <FieldLabel text="Software del controlador" required />
        <TextInput
          style={styles.input}
          value={softwareControlador}
          onChangeText={setSoftwareControlador}
          placeholder="Ejemplo: 541-004"
          placeholderTextColor="#94A3B8"
          autoCapitalize="characters"
        />

        <FieldLabel text="P/N dispositivo telemático" required />
        <TextInput
          style={styles.input}
          value={pnDispositivo}
          onChangeText={setPnDispositivo}
          placeholder="Ejemplo: 12-00452-03 CT3600"
          placeholderTextColor="#94A3B8"
          autoCapitalize="characters"
        />
      </View>

      <View style={styles.card}>
        <CameraEvidenceField
          title="Foto frontal del contenedor"
          description="La fotografía debe mostrar de forma clara y evidente el número del contenedor. Tómela ahora con la cámara."
          exampleLabel="Ejemplo de la fotografía requerida"
          exampleSource={REF_FOTO_FRONTAL}
          exampleVariant="portrait"
          photos={frontalPhotos}
          onChange={setFrontalPhotos}
          required
        />
      </View>

      <View style={styles.card}>
        <FieldLabel text="Observaciones" />
        <TextInput
          style={[styles.input, styles.textArea]}
          value={observaciones}
          onChangeText={setObservaciones}
          placeholder="Detalle hallazgos de la revisión"
          placeholderTextColor="#94A3B8"
          multiline
          textAlignVertical="top"
        />
      </View>

      {marcaGps === 'GLOBE TRACKER' ? (
        <View style={styles.notice}>
          <Text style={styles.noticeTxt}>
            Marca GLOBE TRACKER: después de la verificación física se abrirá Reparación y luego
            Instalación.
          </Text>
        </View>
      ) : null}

      <Pressable
        style={[styles.submitBtn, !requiredOk && styles.submitBtnDisabled]}
        onPress={onContinue}
      >
        <Text style={styles.submitBtnTxt}>Continuar a verificación física</Text>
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
  notice: {
    backgroundColor: '#FFFBEB',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FCD34D',
    padding: 12,
    marginBottom: 12,
  },
  noticeTxt: { fontSize: 13, color: '#92400E', lineHeight: 18, fontWeight: '600' },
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
