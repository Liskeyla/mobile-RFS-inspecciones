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
import { GPS_FLOW_STEPS } from '../../data/gpsFlow';
import type { RootStackParamList } from '../../navigation/AppNavigator';

type Props = NativeStackScreenProps<RootStackParamList, 'GpsVerificacionFisica'>;

const BLUE = '#1B3F6B';
const SCREEN_BG = '#F4F6F8';
const REF_GPS_INSTALADO = require('../../../assets/gps/gps-instalado-ejemplo.png');

const ESTADOS_GPS = [
  {
    id: 'requiere_reparacion',
    label: 'Requiere reparación',
    description: 'El GPS está presente pero falla. Continúa a Reparación.',
    next: 'reparacion' as const,
  },
  {
    id: 'requiere_nuevo',
    label: 'Requiere instalación de nuevo GPS',
    description: 'El dispositivo debe reemplazarse. Continúa a Instalación.',
    next: 'instalacion' as const,
  },
  {
    id: 'sin_gps',
    label: 'No hay GPS en el contenedor',
    description: 'No se encontró dispositivo. Continúa a Instalación de un GPS nuevo.',
    next: 'instalacion' as const,
  },
] as const;

type EstadoGpsId = (typeof ESTADOS_GPS)[number]['id'];

/**
 * Verificación física: el técnico define el estado del GPS
 * y según eso se abre Reparación o Instalación.
 */
export function GpsVerificacionFisicaScreen({ navigation, route }: Props) {
  const data = route.params;

  const [estadoGps, setEstadoGps] = useState<EstadoGpsId | ''>('');
  const [gpsPhotos, setGpsPhotos] = useState<CapturedPhoto[]>([]);
  const [hallazgos, setHallazgos] = useState('');

  const selected = useMemo(
    () => ESTADOS_GPS.find((e) => e.id === estadoGps) ?? null,
    [estadoGps]
  );

  const photoRequired = estadoGps !== 'sin_gps';
  const requiredOk = useMemo(() => {
    if (!estadoGps) return false;
    if (photoRequired && gpsPhotos.length === 0) return false;
    return true;
  }, [estadoGps, photoRequired, gpsPhotos.length]);

  const onContinue = () => {
    if (!estadoGps || !selected) {
      Alert.alert('Estado requerido', 'Seleccione el estado del dispositivo GPS.');
      return;
    }
    if (photoRequired && gpsPhotos.length === 0) {
      Alert.alert('Foto requerida', 'Tome la evidencia fotográfica del GPS verificado.');
      return;
    }

    const hallazgosFull = [
      `Estado: ${selected.label}`,
      hallazgos.trim() ? `Detalle: ${hallazgos.trim()}` : null,
    ]
      .filter(Boolean)
      .join('\n');

    if (selected.next === 'reparacion') {
      navigation.navigate('GpsReparacionGlobeTracker', {
        ...data,
        hallazgosVerificacion: hallazgosFull,
      });
      return;
    }

    Alert.alert(
      'Continuar a Instalación',
      estadoGps === 'sin_gps'
        ? `No hay GPS en ${data.containerNumber}. Se realizará la instalación de un nuevo dispositivo.`
        : `El GPS de ${data.containerNumber} requiere instalación de un nuevo equipo.`,
      [
        {
          text: 'Ir a Instalación GPS',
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
        currentKey="revision"
        hint="Verifique el estado del GPS. Según el resultado: Reparación o Instalación de un GPS nuevo."
      />

      <View style={styles.card}>
        <Text style={styles.section}>Datos provenientes de la revisión</Text>
        <InfoRow label="Contenedor" value={data.containerNumber} />
        <InfoRow label="Línea" value={data.linea} />
        <InfoRow label="Técnico" value={data.tecnico} />
        <InfoRow label="Torre" value={data.torre} />
        <InfoRow label="Máquina" value={data.maquina} />
        <InfoRow label="Marca GPS" value={data.marcaGps || '—'} />
        <InfoRow label="Modelo GPS" value={data.modeloGps || '—'} />
        <InfoRow label="P/N telemático" value={data.pnDispositivo || '—'} />
      </View>

      <View style={styles.card}>
        <Text style={styles.section}>Estado del dispositivo GPS</Text>
        <Text style={styles.lead}>
          Indique qué encontró en la verificación física. Esto define el siguiente módulo.
        </Text>

        {ESTADOS_GPS.map((estado) => {
          const active = estadoGps === estado.id;
          return (
            <Pressable
              key={estado.id}
              style={[styles.estadoRow, active && styles.estadoRowOn]}
              onPress={() => setEstadoGps(estado.id)}
            >
              <View style={[styles.radio, active && styles.radioOn]}>
                {active ? <View style={styles.radioDot} /> : null}
              </View>
              <View style={styles.estadoBody}>
                <Text style={[styles.estadoLabel, active && styles.estadoLabelOn]}>
                  {estado.label}
                </Text>
                <Text style={styles.estadoDesc}>{estado.description}</Text>
              </View>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.card}>
        <Text style={styles.section}>Evidencia de verificación</Text>
        <Text style={styles.lead}>
          {estadoGps === 'sin_gps'
            ? 'Opcional: tome una foto del panel / zona donde debería estar el GPS.'
            : 'La fotografía debe mostrar de forma clara el GPS verificado (o el daño encontrado).'}
        </Text>

        <CameraEvidenceField
          title={
            estadoGps === 'sin_gps'
              ? 'Foto de la zona sin GPS'
              : 'Foto del GPS instalado'
          }
          description={
            estadoGps === 'sin_gps'
              ? 'Evidencia de que no hay dispositivo GPS en el contenedor.'
              : 'Muestre claramente el dispositivo GPS y su estado.'
          }
          exampleLabel={estadoGps === 'sin_gps' ? undefined : 'Ejemplo de la fotografía requerida'}
          exampleSource={estadoGps === 'sin_gps' ? undefined : REF_GPS_INSTALADO}
          exampleVariant="landscape"
          photos={gpsPhotos}
          onChange={setGpsPhotos}
          required={photoRequired}
        />

        <Text style={styles.label}>Hallazgos de verificación</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          value={hallazgos}
          onChangeText={setHallazgos}
          placeholder="Detalle estado físico, conexiones, antena, fallas, etc."
          placeholderTextColor="#94A3B8"
          multiline
          textAlignVertical="top"
        />
      </View>

      {selected ? (
        <View
          style={selected.next === 'reparacion' ? styles.noticeWarn : styles.noticeOk}
        >
          <Text
            style={
              selected.next === 'reparacion' ? styles.noticeWarnTxt : styles.noticeOkTxt
            }
          >
            {selected.next === 'reparacion'
              ? 'Estado: requiere reparación. Al continuar se abrirá Reparación GPS.'
              : estadoGps === 'sin_gps'
                ? 'Estado: no hay GPS. Al continuar se realizará la Instalación de un GPS nuevo.'
                : 'Estado: requiere GPS nuevo. Al continuar se abrirá Instalación GPS.'}
          </Text>
        </View>
      ) : (
        <View style={styles.noticeNeutral}>
          <Text style={styles.noticeNeutralTxt}>
            Seleccione el estado del dispositivo para definir si sigue Reparación o Instalación.
          </Text>
        </View>
      )}

      <Pressable
        style={[styles.submitBtn, !requiredOk && styles.submitBtnDisabled]}
        onPress={onContinue}
      >
        <Text style={styles.submitBtnTxt}>
          {!selected
            ? 'Seleccione el estado del GPS'
            : selected.next === 'reparacion'
              ? 'Continuar a Reparación GPS'
              : 'Continuar a Instalación GPS'}
        </Text>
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
  infoLabel: { fontSize: 12, color: '#94A3B8', fontWeight: '600', width: 120 },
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
    marginTop: 8,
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
    marginBottom: 4,
  },
  textArea: { minHeight: 96, paddingTop: 12 },
  estadoRow: {
    flexDirection: 'row',
    gap: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    backgroundColor: '#F8FAFC',
  },
  estadoRowOn: {
    borderColor: '#93C5FD',
    backgroundColor: '#EFF6FF',
  },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#94A3B8',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  radioOn: { borderColor: BLUE },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: BLUE,
  },
  estadoBody: { flex: 1 },
  estadoLabel: { fontSize: 13, fontWeight: '700', color: '#334155' },
  estadoLabelOn: { color: BLUE, fontWeight: '800' },
  estadoDesc: { fontSize: 12, color: '#64748B', marginTop: 3, lineHeight: 16 },
  noticeWarn: {
    backgroundColor: '#FFFBEB',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FCD34D',
    padding: 12,
    marginBottom: 12,
  },
  noticeWarnTxt: { fontSize: 13, color: '#92400E', lineHeight: 18, fontWeight: '600' },
  noticeOk: {
    backgroundColor: '#ECFDF5',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#6EE7B7',
    padding: 12,
    marginBottom: 12,
  },
  noticeOkTxt: { fontSize: 13, color: '#065F46', lineHeight: 18, fontWeight: '600' },
  noticeNeutral: {
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    padding: 12,
    marginBottom: 12,
  },
  noticeNeutralTxt: { fontSize: 13, color: '#475569', lineHeight: 18, fontWeight: '600' },
  submitBtn: {
    backgroundColor: BLUE,
    borderRadius: 12,
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitBtnDisabled: { opacity: 0.45 },
  submitBtnTxt: { color: '#fff', fontSize: 15, fontWeight: '800', textAlign: 'center' },
});
