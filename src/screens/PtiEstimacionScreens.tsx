import Ionicons from '@expo/vector-icons/Ionicons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useCallback, useMemo, useState, type ReactNode } from 'react';
import {
  Alert,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';

import { SearchableSelectModal } from '../components/SearchableSelectModal';
import { SelectModal } from '../components/SelectModal';
import type { RootStackParamList } from '../navigation/AppNavigator';
import { capturePhoto, captureVideo, pickDocument } from '../services/mediaCapture';
import type { EstimacionColaTipo, PtiEstimacionDano } from '../utils/ptiDraftStore';
import {
  addEstimacionDano,
  getEstimacionDraft,
  getOrCreateEstimacionDraft,
  getPtiRegistroDraft,
  groupColaByTorre,
  isEstimacionConfirmada,
  listEstimacionCola,
  markEstimacionConfirmada,
  saveEstimacionDraft,
} from '../utils/ptiDraftStore';
import {
  ESTIMACION_APLICA_OPTS,
  ESTIMACION_COMPONENTES_OPTS,
  ESTIMACION_METODO_REPARACION_OPTS,
  ESTIMACION_MOTIVO_DANO_OPTS,
} from './estimacionPicklists';
import { PTI_NIVEL_OPTS } from './ptiPicklists';

const BLUE = '#1B3F6B';
const TEAL = '#0f766e';

type ColaProps = NativeStackScreenProps<RootStackParamList, 'PtiEstimacion'>;
type DetalleProps = NativeStackScreenProps<RootStackParamList, 'PtiEstimacionDetalle'>;
type DanoProps = NativeStackScreenProps<RootStackParamList, 'PtiEstimacionAgregarDano'>;
type VerDanosProps = NativeStackScreenProps<RootStackParamList, 'PtiEstimacionVerDanos'>;
type VerFotosProps = NativeStackScreenProps<RootStackParamList, 'PtiEstimacionVerFotos'>;

type DanoSelectKey = 'aplica' | 'componentes' | 'metodo' | 'motivo' | null;

const COLA_TITLES: Record<EstimacionColaTipo, string> = {
  'pti-inicial': 'PTI inicial',
  'pti-post-repair': 'PTI post-Repair',
};

function ColaSegment({
  colaTipo,
  onSelect,
}: {
  colaTipo: EstimacionColaTipo;
  onSelect: (containerCode: string, shippingLine: string) => void;
}) {
  const entries = listEstimacionCola(colaTipo);
  const byTorre = groupColaByTorre(entries);

  if (!entries.length) {
    return (
      <Text style={styles.emptyCola}>Sin contenedores en esta cola.</Text>
    );
  }

  return (
    <>
      {Array.from(byTorre.entries()).map(([torre, items]) => (
        <View key={`${colaTipo}-${torre}`} style={styles.torreBlock}>
          <Text style={styles.torreTitle}>Torre {torre}</Text>
          {items.map((item) => {
            const registrado = isEstimacionConfirmada(item.containerCode, colaTipo);
            return (
              <Pressable
                key={`${colaTipo}-${item.containerCode}`}
                style={[styles.card, registrado && styles.cardRegistrado]}
                disabled={registrado}
                onPress={() => onSelect(item.containerCode, item.shippingLine)}
              >
                <Text style={[styles.cardCode, registrado && styles.cardTextMuted]}>
                  {item.containerCode}
                </Text>
                <Text style={[styles.cardLine, registrado && styles.cardTextMuted]}>
                  {item.shippingLine}
                </Text>
                {registrado ? (
                  <Text style={styles.registradoBadge}>Registrado</Text>
                ) : (
                  <Ionicons name="chevron-forward" size={20} color="#94A3B8" style={styles.chevr} />
                )}
              </Pressable>
            );
          })}
        </View>
      ))}
    </>
  );
}

/** Pantalla principal: dos colas segmentadas por torre */
export function PtiEstimacionColaScreen({ navigation }: ColaProps) {
  const goDetalle = (containerCode: string, shippingLine: string, colaTipo: EstimacionColaTipo) => {
    navigation.navigate('PtiEstimacionDetalle', { containerCode, shippingLine, colaTipo });
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.colaContent}>
      <Text style={styles.colaHeading}>Colas de estimación</Text>
      <Text style={styles.colaSub}>
        Seleccione un contenedor. Cada cola está segmentada por torre según el registro PTI previo.
      </Text>

      <Text style={styles.queueTitle}>{COLA_TITLES['pti-inicial']}</Text>
      <ColaSegment
        colaTipo="pti-inicial"
        onSelect={(code, line) => goDetalle(code, line, 'pti-inicial')}
      />

      <Text style={[styles.queueTitle, { marginTop: 24 }]}>{COLA_TITLES['pti-post-repair']}</Text>
      <ColaSegment
        colaTipo="pti-post-repair"
        onSelect={(code, line) => goDetalle(code, line, 'pti-post-repair')}
      />
    </ScrollView>
  );
}

export function PtiEstimacionDetalleScreen({ route, navigation }: DetalleProps) {
  const { containerCode, shippingLine, colaTipo } = route.params;
  const registro = getPtiRegistroDraft(containerCode);
  const draft = getOrCreateEstimacionDraft(containerCode, colaTipo);

  const [nivel, setNivel] = useState(draft.nivel);
  const [ajusteElectrico, setAjusteElectrico] = useState(draft.ajusteElectrico);
  const [dataLogName, setDataLogName] = useState(draft.dataLogName ?? registro?.dataLogName ?? '');
  const [nivelOpen, setNivelOpen] = useState(false);

  const danosCount = useMemo(
    () => getEstimacionDraft(containerCode)?.danos.length ?? draft.danos.length,
    [containerCode, draft.danos.length],
  );

  const onPickDataLog = async () => {
    const file = await pickDocument();
    if (file) setDataLogName(file.name);
  };

  const persistDraft = () => {
    saveEstimacionDraft({
      ...draft,
      nivel,
      ajusteElectrico,
      dataLogName: dataLogName || undefined,
    });
  };

  const onConfirm = () => {
    if (!nivel) {
      Alert.alert('Nivel requerido', 'Seleccione el nivel para la estimación.');
      return;
    }
    persistDraft();
    markEstimacionConfirmada(containerCode, colaTipo);
    Alert.alert('Estimación confirmada', `${containerCode} — registro guardado (demo).`, [
      { text: 'OK', onPress: () => navigation.goBack() },
    ]);
  };

  return (
    <ScrollView style={styles.form} contentContainerStyle={styles.formContent}>
      <Text style={styles.section}>Información del contenedor</Text>

      <View style={styles.highlightRow}>
        <Text style={styles.k}>Análisis de Daño</Text>
        <Text style={styles.highlightVal}>{registro?.analisisDanos || '—'}</Text>
      </View>
      <KV k="Código de contenedor" v={containerCode} muted />
      <KV k="Naviera" v={shippingLine} muted />
      <KV k="Tipo Contenedor" v={registro?.containerType ?? "40' REEFER HC CONTAINER"} muted />
      <KV k="Tipo PTI" v={registro?.tipoPti || '—'} muted />
      <KV k="Estado" v={registro?.estadoPti || '—'} muted />

      <SelectField
        label="Nivel"
        value={nivel}
        placeholder="Seleccione Nivel"
        onPress={() => setNivelOpen(true)}
      />

      <View style={styles.toggleRow}>
        <Text style={styles.lab}>Ajuste eléctrico</Text>
        <View style={styles.toggleInner}>
          <Text style={styles.toggleLabel}>No</Text>
          <Switch
            value={ajusteElectrico}
            onValueChange={setAjusteElectrico}
            trackColor={{ false: '#CBD5E1', true: TEAL }}
            thumbColor="#fff"
          />
          <Text style={styles.toggleLabel}>Si</Text>
        </View>
      </View>

      <Text style={[styles.section, { marginTop: 18 }]}>Fotos tomadas en el registro del PTI</Text>
      <Pressable
        style={styles.blueBtn}
        onPress={() => navigation.navigate('PtiEstimacionVerFotos', { containerCode })}
      >
        <Text style={styles.blueBtnTxt}>VER FOTOS</Text>
      </Pressable>

      <Text style={[styles.section, { marginTop: 18 }]}>Cargar Data Log</Text>
      <Text style={styles.lab}>Nombre del Archivo Data Log Seleccionado</Text>
      <Text style={styles.fileName}>{dataLogName || '—'}</Text>
      <Pressable style={styles.tealBtn} onPress={onPickDataLog}>
        <Text style={styles.tealBtnTxt}>SUBIR ARCHIVO DATA LOG</Text>
      </Pressable>

      <Text style={[styles.section, { marginTop: 18 }]}>Descripción de daños</Text>
      <Text style={styles.danosCount}>Daños registrados: {danosCount}</Text>
      <Pressable
        style={styles.tealBtn}
        onPress={() => {
          persistDraft();
          navigation.navigate('PtiEstimacionAgregarDano', { containerCode });
        }}
      >
        <Text style={styles.tealBtnTxt}>AGREGAR DAÑO</Text>
      </Pressable>
      <Pressable
        style={styles.orangeBtn}
        onPress={() => navigation.navigate('PtiEstimacionVerDanos', { containerCode })}
      >
        <Text style={styles.orangeBtnTxt}>VER DAÑOS REGISTRADOS</Text>
      </Pressable>

      <Pressable style={[styles.tealBtn, { marginTop: 28 }]} onPress={onConfirm}>
        <Text style={styles.tealBtnTxt}>CONFIRMAR ESTIMACIÓN</Text>
      </Pressable>

      <SelectModal
        visible={nivelOpen}
        title="Nivel"
        options={[...PTI_NIVEL_OPTS]}
        onClose={() => setNivelOpen(false)}
        onSelect={(v) => {
          setNivel(v);
          setNivelOpen(false);
        }}
      />
    </ScrollView>
  );
}

export function PtiEstimacionAgregarDanoScreen({ route, navigation }: DanoProps) {
  const { containerCode } = route.params;

  const [aplica, setAplica] = useState('');
  const [componentes, setComponentes] = useState('');
  const [metodo, setMetodo] = useState('');
  const [motivo, setMotivo] = useState('');
  const [ubicacion, setUbicacion] = useState('');
  const [cantidad, setCantidad] = useState('1');
  const [serialOld, setSerialOld] = useState<'Sí' | 'No'>('No');
  const [serialOldValue, setSerialOldValue] = useState('N/A');
  const [analisis, setAnalisis] = useState('');
  const [photoUris, setPhotoUris] = useState<string[]>([]);
  const [videoUri, setVideoUri] = useState<string | undefined>();
  const [activeSelect, setActiveSelect] = useState<DanoSelectKey>(null);

  const selectConfig: Record<
    Exclude<DanoSelectKey, null>,
    { title: string; options: readonly string[]; onSelect: (v: string) => void; searchable?: boolean }
  > = {
    aplica: { title: 'Aplica', options: ESTIMACION_APLICA_OPTS, onSelect: setAplica },
    componentes: {
      title: 'Componentes/Partes',
      options: ESTIMACION_COMPONENTES_OPTS,
      onSelect: setComponentes,
      searchable: true,
    },
    metodo: {
      title: 'Método reparación',
      options: ESTIMACION_METODO_REPARACION_OPTS,
      onSelect: setMetodo,
      searchable: true,
    },
    motivo: {
      title: 'Motivo de daño',
      options: ESTIMACION_MOTIVO_DANO_OPTS,
      onSelect: setMotivo,
      searchable: true,
    },
  };

  const onTakePhoto = useCallback(async () => {
    const shot = await capturePhoto();
    if (shot?.uri) setPhotoUris((prev) => [...prev, shot.uri]);
  }, []);

  const onGrabarVideo = useCallback(async () => {
    const vid = await captureVideo();
    if (vid?.uri) setVideoUri(vid.uri);
  }, []);

  const onConfirmDano = () => {
    if (!aplica || !componentes || !metodo || !motivo || !ubicacion.trim()) {
      Alert.alert('Campos requeridos', 'Complete Aplica, Componentes, Método, Motivo y Ubicación.');
      return;
    }
    const dano: PtiEstimacionDano = {
      id: `dano-${Date.now()}`,
      aplica,
      componentesPartes: componentes,
      metodoReparacion: metodo,
      motivoDano: motivo,
      ubicacion: ubicacion.trim(),
      cantidad: cantidad || '1',
      serialOld,
      serialOldValue: serialOld === 'Sí' ? serialOldValue : 'N/A',
      analisisObservacion: analisis,
      photoUris,
      videoUri,
    };
    addEstimacionDano(containerCode, dano);
    Alert.alert('Daño registrado', 'El daño fue agregado a la estimación.', [
      { text: 'OK', onPress: () => navigation.goBack() },
    ]);
  };

  const current = activeSelect ? selectConfig[activeSelect] : null;

  return (
    <ScrollView style={styles.form} contentContainerStyle={styles.formContent}>
      <Text style={styles.section}>Información de Estimación</Text>

      <MaterialRow label="Aplica">
        <Pressable style={styles.rowRight} onPress={() => setActiveSelect('aplica')}>
          <Text style={aplica ? styles.rowValue : styles.rowPh}>{aplica || 'Seleccione'}</Text>
          <Ionicons name="chevron-down" size={18} color="#64748B" />
        </Pressable>
      </MaterialRow>

      <MaterialRow label="Componentes/Partes">
        <Pressable style={styles.rowRight} onPress={() => setActiveSelect('componentes')}>
          <Text style={componentes ? styles.rowValue : styles.rowPh}>
            {componentes || 'Componentes/Partes'}
          </Text>
          <Ionicons name="information-circle-outline" size={18} color="#94A3B8" />
        </Pressable>
      </MaterialRow>

      <MaterialRow label="Metodo Reparacion">
        <Pressable style={styles.rowRight} onPress={() => setActiveSelect('metodo')}>
          <Text style={metodo ? styles.rowValue : styles.rowPh}>{metodo || 'Metodo/Reparacion'}</Text>
          <Ionicons name="information-circle-outline" size={18} color="#94A3B8" />
        </Pressable>
      </MaterialRow>

      <MaterialRow label="Motivo de Daño">
        <Pressable style={styles.rowRight} onPress={() => setActiveSelect('motivo')}>
          <Text style={motivo ? styles.rowValue : styles.rowPh}>{motivo || 'Motivo de Daño'}</Text>
          <Ionicons name="information-circle-outline" size={18} color="#94A3B8" />
        </Pressable>
      </MaterialRow>

      <MaterialRow label="Ubicación">
        <TextInput
          style={styles.inlineInput}
          placeholder="Ingrese una ubicación"
          placeholderTextColor="#94A3B8"
          value={ubicacion}
          onChangeText={setUbicacion}
        />
      </MaterialRow>

      <MaterialRow label="Cantidad">
        <TextInput
          style={styles.inlineInput}
          keyboardType="number-pad"
          value={cantidad}
          onChangeText={setCantidad}
        />
      </MaterialRow>

      <MaterialRow label="Serial Old">
        <View style={styles.serialRow}>
          <Pressable style={styles.radioOpt} onPress={() => setSerialOld('Sí')}>
            <View style={[styles.radio, serialOld === 'Sí' && styles.radioOn]} />
            <Text style={styles.radioTxt}>Sí</Text>
          </Pressable>
          <Pressable style={styles.radioOpt} onPress={() => setSerialOld('No')}>
            <View style={[styles.radio, serialOld === 'No' && styles.radioOn]} />
            <Text style={styles.radioTxt}>No</Text>
          </Pressable>
          <TextInput
            style={[styles.serialInput, serialOld === 'No' && styles.serialDisabled]}
            value={serialOld === 'Sí' ? serialOldValue : 'N/A'}
            editable={serialOld === 'Sí'}
            onChangeText={setSerialOldValue}
          />
        </View>
      </MaterialRow>

      <MaterialRow label="Análisis de observación">
        <TextInput
          style={styles.inlineInput}
          placeholder="Ingrese una observación"
          placeholderTextColor="#94A3B8"
          value={analisis}
          onChangeText={setAnalisis}
        />
      </MaterialRow>

      <Text style={[styles.section, { marginTop: 16 }]}>Respaldo fotográfico</Text>
      {photoUris.length > 0 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 8 }}>
          {photoUris.map((uri) => (
            <Image key={uri} source={{ uri }} style={styles.photoThumb} />
          ))}
        </ScrollView>
      ) : null}
      <Pressable style={styles.tealBtn} onPress={onTakePhoto}>
        <Text style={styles.tealBtnTxt}>FOTOS DE REVISION</Text>
      </Pressable>

      <View style={styles.bottomRow}>
        <Pressable style={[styles.tealBtn, styles.halfBtn]} onPress={onGrabarVideo}>
          <Text style={styles.tealBtnTxt}>GRABAR VIDEO</Text>
        </Pressable>
        <Pressable style={[styles.tealBtn, styles.halfBtn]} onPress={onConfirmDano}>
          <Text style={styles.tealBtnTxt}>CONFIRMAR DAÑO</Text>
        </Pressable>
      </View>

      {current?.searchable ? (
        <SearchableSelectModal
          visible={!!activeSelect}
          title={current.title}
          options={current.options}
          onClose={() => setActiveSelect(null)}
          onSelect={(v) => {
            current.onSelect(v);
            setActiveSelect(null);
          }}
        />
      ) : current ? (
        <SelectModal
          visible={!!activeSelect}
          title={current.title}
          options={[...current.options]}
          onClose={() => setActiveSelect(null)}
          onSelect={(v) => {
            current.onSelect(v);
            setActiveSelect(null);
          }}
        />
      ) : null}
    </ScrollView>
  );
}

export function PtiEstimacionVerDanosScreen({ route }: VerDanosProps) {
  const { containerCode } = route.params;
  const danos = getEstimacionDraft(containerCode)?.danos ?? [];

  return (
    <ScrollView style={styles.form} contentContainerStyle={styles.formContent}>
      <Text style={styles.section}>Daños registrados</Text>
      {danos.length === 0 ? (
        <Text style={styles.emptyCola}>No hay daños registrados.</Text>
      ) : (
        danos.map((d, i) => (
          <View key={d.id} style={styles.danoCard}>
            <Text style={styles.danoTitle}>Daño {i + 1}</Text>
            <Text style={styles.danoLine}>{d.componentesPartes} · {d.motivoDano}</Text>
            <Text style={styles.danoSub}>{d.metodoReparacion} · Ubicación: {d.ubicacion}</Text>
            <Text style={styles.danoSub}>Cantidad: {d.cantidad} · Aplica: {d.aplica}</Text>
            {d.analisisObservacion ? (
              <Text style={styles.danoSub}>Obs: {d.analisisObservacion}</Text>
            ) : null}
          </View>
        ))
      )}
    </ScrollView>
  );
}

export function PtiEstimacionVerFotosScreen({ route }: VerFotosProps) {
  const { containerCode } = route.params;
  const registro = getPtiRegistroDraft(containerCode);
  const photos = registro?.backupPhotoUris ?? [];

  return (
    <ScrollView style={styles.form} contentContainerStyle={styles.formContent}>
      <Text style={styles.section}>Fotos del registro PTI</Text>
      {photos.length === 0 ? (
        <Text style={styles.emptyCola}>No hay fotos del registro PTI.</Text>
      ) : (
        <View style={styles.photoGrid}>
          {photos.map((uri) => (
            <Image key={uri} source={{ uri }} style={styles.photoLarge} />
          ))}
        </View>
      )}
    </ScrollView>
  );
}

function KV({ k, v, muted }: { k: string; v: string; muted?: boolean }) {
  return (
    <View style={styles.kvRow}>
      <Text style={styles.k}>{k}</Text>
      <Text style={[styles.v, muted && styles.vmuted]}>{v}</Text>
    </View>
  );
}

function SelectField({
  label,
  value,
  placeholder,
  onPress,
}: {
  label: string;
  value: string;
  placeholder: string;
  onPress: () => void;
}) {
  return (
    <View style={{ marginBottom: 10 }}>
      <Text style={styles.lab}>{label}</Text>
      <Pressable style={styles.selectRow} onPress={onPress}>
        <Text style={value ? styles.selectValue : styles.selectPh}>{value || placeholder}</Text>
        <Ionicons name="chevron-down" size={18} color="#64748B" />
      </Pressable>
    </View>
  );
}

function MaterialRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={styles.materialRow}>
      <Text style={styles.materialLabel}>{label}</Text>
      <View style={styles.materialRight}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F4F6F8' },
  colaContent: { padding: 16, paddingBottom: 36 },
  colaHeading: { fontSize: 17, fontWeight: '800', color: '#0f172a', marginBottom: 6 },
  colaSub: { fontSize: 13, color: '#64748B', marginBottom: 16, lineHeight: 19 },
  queueTitle: { fontSize: 16, fontWeight: '800', color: TEAL, marginBottom: 10 },
  torreBlock: { marginBottom: 14 },
  torreTitle: { fontSize: 13, fontWeight: '700', color: BLUE, marginBottom: 6, letterSpacing: 0.3 },
  emptyCola: { fontSize: 13, color: '#64748B', fontStyle: 'italic', marginBottom: 8 },
  card: {
    position: 'relative',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
    paddingRight: 44,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#E2E8F0',
  },
  cardCode: { fontSize: 16, fontWeight: '700', color: '#0f172a' },
  cardLine: { marginTop: 4, fontSize: 13, color: '#64748B' },
  cardRegistrado: { backgroundColor: '#E2E8F0', borderColor: '#CBD5E1', opacity: 0.95 },
  cardTextMuted: { color: '#94A3B8' },
  registradoBadge: {
    position: 'absolute',
    right: 12,
    top: '50%',
    marginTop: -9,
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  chevr: { position: 'absolute', right: 12, top: '50%', marginTop: -10 },

  form: { flex: 1, backgroundColor: '#fff' },
  formContent: { padding: 18, paddingBottom: 44 },
  section: { fontSize: 17, fontWeight: '700', color: TEAL, marginBottom: 10 },
  lab: { fontSize: 12, fontWeight: '600', color: '#475569', marginBottom: 4 },
  fileName: {
    fontSize: 14,
    color: '#111',
    borderBottomWidth: 1,
    borderColor: '#CBD5E1',
    paddingVertical: 8,
    marginBottom: 6,
  },
  kvRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: '#E2E8F0',
  },
  k: { fontSize: 14, color: '#475569', fontWeight: '500', flexShrink: 0 },
  v: { fontSize: 14, color: '#111', flex: 1, textAlign: 'right', fontWeight: '600' },
  vmuted: { color: '#64748B' },
  highlightRow: {
    backgroundColor: '#FEF08A',
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: 6,
    marginBottom: 4,
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  highlightVal: { fontSize: 14, fontWeight: '700', color: '#111', flex: 1, textAlign: 'right' },
  selectRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderColor: '#CBD5E1',
    paddingVertical: 10,
  },
  selectValue: { fontSize: 14, color: '#111', flex: 1 },
  selectPh: { fontSize: 14, color: '#94A3B8', flex: 1 },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: '#E2E8F0',
  },
  toggleInner: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  toggleLabel: { fontSize: 13, color: '#475569', fontWeight: '600' },
  danosCount: { fontSize: 14, color: '#475569', marginBottom: 10 },

  blueBtn: { backgroundColor: BLUE, borderRadius: 4, paddingVertical: 14, alignItems: 'center' },
  blueBtnTxt: { color: '#fff', fontWeight: '800', fontSize: 12 },
  tealBtn: { backgroundColor: TEAL, borderRadius: 4, paddingVertical: 14, alignItems: 'center', marginTop: 8 },
  tealBtnTxt: { color: '#fff', fontWeight: '800', fontSize: 12 },
  orangeBtn: { backgroundColor: '#ea580c', borderRadius: 4, paddingVertical: 14, alignItems: 'center', marginTop: 8 },
  orangeBtnTxt: { color: '#fff', fontWeight: '800', fontSize: 12 },

  materialRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: '#E2E8F0',
    gap: 10,
  },
  materialLabel: { width: 130, fontSize: 13, color: '#334155', fontWeight: '500' },
  materialRight: { flex: 1 },
  rowRight: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 6 },
  rowValue: { fontSize: 14, color: '#111', textAlign: 'right', flex: 1 },
  rowPh: { fontSize: 14, color: '#94A3B8', textAlign: 'right', flex: 1 },
  inlineInput: {
    fontSize: 14,
    color: '#111',
    textAlign: 'right',
    borderBottomWidth: 1,
    borderColor: '#CBD5E1',
    paddingVertical: 4,
    flex: 1,
  },
  serialRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 10, flex: 1 },
  radioOpt: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  radio: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: '#CBD5E1',
  },
  radioOn: { borderColor: TEAL, backgroundColor: TEAL },
  radioTxt: { fontSize: 13, color: '#334155' },
  serialInput: {
    fontSize: 13,
    color: '#111',
    borderBottomWidth: 1,
    borderColor: '#CBD5E1',
    minWidth: 48,
    textAlign: 'center',
    paddingVertical: 2,
  },
  serialDisabled: { color: '#94A3B8' },
  photoThumb: { width: 72, height: 72, borderRadius: 8, marginRight: 8, backgroundColor: '#E2E8F0' },
  photoLarge: { width: '100%', height: 200, borderRadius: 10, marginBottom: 12, backgroundColor: '#E2E8F0' },
  photoGrid: { gap: 8 },
  bottomRow: { flexDirection: 'row', gap: 10, marginTop: 12 },
  halfBtn: { flex: 1 },

  danoCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    padding: 14,
    marginBottom: 10,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#E2E8F0',
  },
  danoTitle: { fontSize: 15, fontWeight: '700', color: '#0f172a', marginBottom: 4 },
  danoLine: { fontSize: 14, color: '#334155', fontWeight: '600' },
  danoSub: { fontSize: 12, color: '#64748B', marginTop: 4 },
});
