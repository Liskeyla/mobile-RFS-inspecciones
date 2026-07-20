import Ionicons from '@expo/vector-icons/Ionicons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { SelectModal } from '../components/SelectModal';
import type { RootStackParamList } from '../navigation/AppNavigator';
import { capturePhoto, pickDocument } from '../services/mediaCapture';
import { listReeferInspectionContainers } from '../services/inspectionService';
import {
  addToEstimacionCola,
  buildDefaultPostRepairInicioDraft,
  ensureDemoPostRepairInicioForTesting,
  ensurePtiRegistroPrevioForPostRepair,
  getPostRepairInicioDraft,
  groupByTorre,
  hasPostRepairRegistroDraft,
  listPostRepairInicioCandidates,
  savePostRepairInicioDraft,
  savePostRepairRegistroDraft,
} from '../utils/ptiDraftStore';
import {
  PTI_CONTAINER_TYPE_DEFAULT,
  PTI_ESTADO_OPTS,
  PTI_MISSING_COMPONENT_OPTS,
  PTI_NIVEL_OPTS,
  PTI_TORRE_OPTS,
} from './ptiPicklists';

const BLUE = '#1B3F6B';

type MissingComponentRow = { id: string; component: string; photoUri?: string };

type InicioColaProps = NativeStackScreenProps<RootStackParamList, 'PtiPostRepairInicioCola'>;
type InicioDetProps = NativeStackScreenProps<RootStackParamList, 'PtiPostRepairInicioDetalle'>;
type RegColaProps = NativeStackScreenProps<RootStackParamList, 'PtiPostRepair'>;
type RegDetProps = NativeStackScreenProps<RootStackParamList, 'PtiPostRepairRegistroDetalle'>;

function formatFecha(iso: string) {
  return new Date(iso).toLocaleString('es-EC', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/** Cola inicio Post Repair — segmentada por torre de patio */
export function PtiPostRepairInicioColaScreen({ navigation }: InicioColaProps) {
  const [refreshing, setRefreshing] = useState(false);

  const pending = useMemo(() => {
    return listPostRepairInicioCandidates()
      .filter((c) => !getPostRepairInicioDraft(c.containerCode))
      .map((c) => ({ ...c, tower: c.yardTower }));
  }, [refreshing]);

  const byTorre = useMemo(() => groupByTorre(pending), [pending]);

  return (
    <View style={styles.screen}>
      <Text style={styles.colaTitle}>Cola · Inicio PTI Post Repair</Text>
      <Text style={styles.colaSub}>
        Contenedores post-reparación agrupados por torre de patio. Seleccione uno para iniciar PTI.
      </Text>
      <ScrollView
        style={{ flex: 1 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => setRefreshing((v) => !v)} />
        }
        contentContainerStyle={styles.colaScrollContent}
      >
        {pending.length === 0 ? (
          <Text style={styles.emptyList}>No hay contenedores pendientes de inicio Post Repair.</Text>
        ) : (
          Array.from(byTorre.entries()).map(([torre, items]) => (
            <View key={`pr-inicio-${torre}`} style={styles.torreBlock}>
              <Text style={styles.torreTitle}>Torre {torre}</Text>
              {items.map((item) => (
                <Pressable
                  key={item.id}
                  style={({ pressed }) => [styles.card, pressed && { opacity: 0.92 }]}
                  onPress={() =>
                    navigation.navigate('PtiPostRepairInicioDetalle', {
                      containerCode: item.containerCode,
                      shippingLine: item.shippingLine,
                    })
                  }
                >
                  <Text style={styles.cardCode}>{item.containerCode}</Text>
                  <Text style={styles.cardLine}>{item.shippingLine}</Text>
                  <Ionicons name="chevron-forward" size={20} color="#94A3B8" style={styles.chevr} />
                </Pressable>
              ))}
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}

export function PtiPostRepairInicioDetalleScreen({ route, navigation }: InicioDetProps) {
  const { containerCode, shippingLine } = route.params;
  const [torre, setTorre] = useState('');
  const [dataLogName, setDataLogName] = useState('');
  const [dataLogUri, setDataLogUri] = useState<string | undefined>();
  const [backupPhotos, setBackupPhotos] = useState<string[]>([]);
  const [torreOpen, setTorreOpen] = useState(false);

  const onConfirm = () => {
    if (!torre) {
      Alert.alert('Torre requerida', 'Seleccione la torre donde se encuentra el contenedor.');
      return;
    }
    savePostRepairInicioDraft({
      containerCode,
      shippingLine,
      containerType: PTI_CONTAINER_TYPE_DEFAULT,
      tower: torre,
      startDateIso: new Date().toISOString(),
      dataLogName: dataLogName || undefined,
      dataLogUri,
      backupPhotoUris: backupPhotos,
    });
    Alert.alert('Inicio Post Repair confirmado', `${containerCode} pasó a la cola de Registro Post Repair.`, [
      { text: 'OK', onPress: () => navigation.navigate('PtiPostRepair') },
    ]);
  };

  return (
    <ScrollView style={styles.form} contentContainerStyle={styles.formContent}>
      <Text style={styles.section}>Inicio PTI Post Repair</Text>
      <KV k="Código de contenedor" v={containerCode} muted />
      <KV k="Naviera" v={shippingLine} muted />
      <KV k="Tipo" v={PTI_CONTAINER_TYPE_DEFAULT} muted />
      <SelectField label="Torre" value={torre} placeholder="Seleccione una torre" onPress={() => setTorreOpen(true)} />
      <Text style={[styles.section, { marginTop: 22 }]}>Cargar Data Log</Text>
      <Text style={styles.lab}>Nombre del archivo Data Log seleccionado</Text>
      <Text style={styles.fileName}>{dataLogName || '—'}</Text>
      <Pressable
        style={styles.teal}
        onPress={async () => {
          const file = await pickDocument();
          if (file) {
            setDataLogName(file.name);
            setDataLogUri(file.uri);
          }
        }}
      >
        <Text style={styles.tealTxt}>SUBIR ARCHIVO DATA LOG</Text>
      </Pressable>
      <Text style={[styles.section, { marginTop: 22 }]}>Respaldo fotográfico</Text>
      <PhotoStrip uris={backupPhotos} />
      <Pressable
        style={styles.teal}
        onPress={async () => {
          const shot = await capturePhoto();
          if (shot?.uri) setBackupPhotos((p) => [...p, shot.uri]);
        }}
      >
        <Text style={styles.tealTxt}>TOMAR FOTO</Text>
      </Pressable>
      <Pressable style={[styles.teal, { marginTop: 22 }]} onPress={onConfirm}>
        <Text style={styles.tealTxt}>CONFIRMAR INICIO POST REPAIR</Text>
      </Pressable>
      <SelectModal
        visible={torreOpen}
        title="Torre"
        options={[...PTI_TORRE_OPTS]}
        onClose={() => setTorreOpen(false)}
        onSelect={(v) => {
          setTorre(v);
          setTorreOpen(false);
        }}
      />
    </ScrollView>
  );
}

/** Cola registro Post Repair — segmentada por torre del inicio */
export function PtiPostRepairRegistroColaScreen({ navigation }: RegColaProps) {
  const [items, setItems] = useState<Awaited<ReturnType<typeof listReeferInspectionContainers>>>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await listReeferInspectionContainers();
      setItems(data);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const itemsConInicio = useMemo(() => {
    ensureDemoPostRepairInicioForTesting();
    const candidates = listPostRepairInicioCandidates();
    return candidates
      .filter((c) => !!getPostRepairInicioDraft(c.containerCode))
      .map((c) => {
        const inicio = getPostRepairInicioDraft(c.containerCode)!;
        return {
          ...c,
          tower: inicio.tower || 'Sin torre',
          registrado: hasPostRepairRegistroDraft(c.containerCode),
        };
      });
  }, [items, refreshing]);

  const byTorre = useMemo(() => groupByTorre(itemsConInicio), [itemsConInicio]);

  if (loading && !refreshing) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={BLUE} />
        <Text style={styles.loadingText}>Cargando cola…</Text>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <Text style={styles.colaTitle}>Cola · Registro PTI Post Repair</Text>
      <Text style={styles.colaSub}>
        Contenedores con inicio Post Repair confirmado, agrupados por torre.
      </Text>
      <ScrollView
        style={{ flex: 1 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
        contentContainerStyle={styles.colaScrollContent}
      >
        {itemsConInicio.length === 0 ? (
          <Text style={styles.emptyList}>No hay contenedores con inicio Post Repair confirmado.</Text>
        ) : (
          Array.from(byTorre.entries()).map(([torre, torreItems]) => (
            <View key={`pr-reg-${torre}`} style={styles.torreBlock}>
              <Text style={styles.torreTitle}>Torre {torre}</Text>
              {torreItems.map((item) => (
                <Pressable
                  key={item.id}
                  style={[styles.card, item.registrado && styles.cardRegistrado]}
                  disabled={item.registrado}
                  onPress={() =>
                    navigation.navigate('PtiPostRepairRegistroDetalle', {
                      containerCode: item.containerCode,
                      shippingLine: item.shippingLine,
                    })
                  }
                >
                  <Text style={[styles.cardCode, item.registrado && styles.cardTextMuted]}>
                    {item.containerCode}
                  </Text>
                  <Text style={[styles.cardLine, item.registrado && styles.cardTextMuted]}>
                    {item.shippingLine}
                  </Text>
                  {item.registrado ? (
                    <Text style={styles.registradoBadge}>Registrado</Text>
                  ) : (
                    <Ionicons name="chevron-forward" size={20} color="#94A3B8" style={styles.chevr} />
                  )}
                </Pressable>
              ))}
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}

export function PtiPostRepairRegistroDetalleScreen({ route, navigation }: RegDetProps) {
  const { containerCode, shippingLine } = route.params;
  const inicio =
    getPostRepairInicioDraft(containerCode) ??
    buildDefaultPostRepairInicioDraft(containerCode, shippingLine);
  const previo = ensurePtiRegistroPrevioForPostRepair(containerCode);

  const [estadoPti, setEstadoPti] = useState('');
  const [analisis, setAnalisis] = useState('');
  const [nivel, setNivel] = useState(previo?.nivel ?? '');
  const [comentarios, setComentarios] = useState('');
  const [missingRows, setMissingRows] = useState<MissingComponentRow[]>([]);
  const [dataLogName, setDataLogName] = useState(inicio.dataLogName ?? previo?.dataLogName ?? '');
  const [backupPhotos, setBackupPhotos] = useState<string[]>(inicio.backupPhotoUris ?? []);
  const [selectOpen, setSelectOpen] = useState<'estadoPti' | 'nivel' | 'missingComponent' | null>(null);

  const onMissingComponentSelected = async (component: string) => {
    const shot = await capturePhoto();
    if (!shot?.uri) {
      Alert.alert('Foto requerida', 'Debe tomar una foto para cada componente missing agregado.');
      return;
    }
    setMissingRows((rows) => [...rows, { id: `mc-${Date.now()}`, component, photoUri: shot.uri }]);
  };

  const selectConfig: Record<
    'estadoPti' | 'nivel' | 'missingComponent',
    { title: string; options: string[]; onSelect: (v: string) => void }
  > = {
    estadoPti: { title: 'Estado de PTI Post Repair', options: [...PTI_ESTADO_OPTS], onSelect: setEstadoPti },
    nivel: { title: 'Nivel', options: [...PTI_NIVEL_OPTS], onSelect: setNivel },
    missingComponent: {
      title: 'Componente missing',
      options: [...PTI_MISSING_COMPONENT_OPTS],
      onSelect: onMissingComponentSelected,
    },
  };

  const activeSelect = selectOpen ? selectConfig[selectOpen] : null;

  return (
    <ScrollView style={styles.form} contentContainerStyle={styles.formContent}>
      <Text style={styles.section}>Registro PTI Post Repair</Text>
      <Text style={styles.subSection}>Información del contenedor (inicio Post Repair)</Text>
      <KV k="Código de contenedor" v={containerCode} muted />
      <KV k="Naviera" v={shippingLine} muted />
      <KV k="Torre" v={inicio.tower || '—'} muted />
      <KV k="Fecha de inicio" v={formatFecha(inicio.startDateIso)} muted />
      <KV k="Tipo" v={inicio.containerType} muted />

      <Text style={[styles.subSection, { marginTop: 16 }]}>
        Información del PTI anterior (solo lectura)
      </Text>
      <KV k="Modelo de máquina" v={previo?.modeloMaquina || '—'} muted />
      <KV k="Serie de la unidad" v={previo?.serieUnidad || '—'} muted />
      <KV k="Tecnología" v={previo?.tecnologia || '—'} muted />
      <KV k="Mes de fabricación" v={previo?.mesFabricacion || '—'} muted />
      <KV k="Año de fabricación" v={previo?.anioFabricacion || '—'} muted />
      <KV k="Tipo de PTI" v={previo?.tipoPti || '—'} muted />
      <KV k="Estado PTI anterior" v={previo?.estadoPti || '—'} muted />
      <KV k="Análisis anterior" v={previo?.analisisDanos || '—'} muted />

      <Text style={[styles.section, { marginTop: 16 }]}>Registro Post Repair</Text>
      <SelectField
        label="Estado de PTI"
        value={estadoPti}
        placeholder="Seleccione estado"
        onPress={() => setSelectOpen('estadoPti')}
      />
      <TextField
        label="Análisis de daños"
        value={analisis}
        onChangeText={setAnalisis}
        placeholder="Describa el análisis post-reparación"
        multiline
      />
      <SelectField label="Nivel" value={nivel} placeholder="Seleccione nivel" onPress={() => setSelectOpen('nivel')} />
      <TextField
        label="Comentarios"
        value={comentarios}
        onChangeText={setComentarios}
        placeholder="Ingrese comentarios"
        multiline
      />

      <Text style={styles.lab}>Componentes missing</Text>
      {missingRows.map((row) => (
        <View key={row.id} style={styles.missingRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.missingName}>{row.component}</Text>
            {row.photoUri ? <Image source={{ uri: row.photoUri }} style={styles.missingThumb} /> : null}
          </View>
        </View>
      ))}
      <Pressable style={styles.smallBlue} onPress={() => setSelectOpen('missingComponent')}>
        <Text style={styles.smallBlueTxt}>Agregar componentes</Text>
      </Pressable>

      <Text style={[styles.section, { marginTop: 14 }]}>Cargar data log</Text>
      <Text style={styles.fileName}>{dataLogName || '—'}</Text>
      <Pressable
        style={styles.teal}
        onPress={async () => {
          const file = await pickDocument();
          if (file) setDataLogName(file.name);
        }}
      >
        <Text style={styles.tealTxt}>SUBIR ARCHIVO DATA LOG</Text>
      </Pressable>

      <Text style={[styles.section, { marginTop: 18 }]}>Respaldo fotográfico</Text>
      <PhotoStrip uris={backupPhotos} />
      <Pressable
        style={styles.teal}
        onPress={async () => {
          const shot = await capturePhoto();
          if (shot?.uri) setBackupPhotos((p) => [...p, shot.uri]);
        }}
      >
        <Text style={styles.tealTxt}>TOMAR FOTO</Text>
      </Pressable>

      <Pressable
        style={[styles.teal, { marginTop: 22 }]}
        onPress={() => {
          if (!estadoPti) {
            Alert.alert('Campos requeridos', 'Seleccione el estado de PTI Post Repair.');
            return;
          }
          if (!previo) {
            Alert.alert('Sin PTI anterior', 'No se encontró el registro PTI previo de este contenedor.');
            return;
          }
          savePostRepairRegistroDraft({
            containerCode,
            shippingLine,
            containerType: inicio.containerType,
            tower: inicio.tower,
            modeloMaquina: previo.modeloMaquina,
            serieUnidad: previo.serieUnidad,
            tecnologia: previo.tecnologia,
            mesFabricacion: previo.mesFabricacion,
            anioFabricacion: previo.anioFabricacion,
            analisisDanos: analisis || previo.analisisDanos,
            tipoPti: previo.tipoPti,
            estadoPti,
            nivel,
            comentarios,
            backupPhotoUris: backupPhotos,
            dataLogName: dataLogName || undefined,
            registroConfirmedAt: new Date().toISOString(),
          });
          if (estadoPti === 'DM') {
            addToEstimacionCola({
              containerCode,
              shippingLine,
              tower: inicio.tower,
              colaTipo: 'pti-post-repair',
            });
          }
          Alert.alert(
            'Registro Post Repair confirmado',
            estadoPti === 'DM'
              ? `${containerCode} pasó a estimación Post Repair.`
              : 'Registro guardado (demo).',
            [{ text: 'OK', onPress: () => navigation.navigate('PtiPostRepair') }],
          );
        }}
      >
        <Text style={styles.tealTxt}>CONFIRMAR REGISTRO POST REPAIR</Text>
      </Pressable>

      {activeSelect ? (
        <SelectModal
          visible={!!selectOpen}
          title={activeSelect.title}
          options={activeSelect.options}
          onClose={() => setSelectOpen(null)}
          onSelect={(v) => {
            activeSelect.onSelect(v);
            setSelectOpen(null);
          }}
        />
      ) : null}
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

function TextField({
  label,
  value,
  onChangeText,
  placeholder,
  multiline,
}: {
  label: string;
  value: string;
  onChangeText: (t: string) => void;
  placeholder?: string;
  multiline?: boolean;
}) {
  return (
    <View style={{ marginBottom: 10 }}>
      <Text style={styles.lab}>{label}</Text>
      <TextInput
        style={[styles.underIn, multiline && { minHeight: 72, textAlignVertical: 'top', paddingTop: 8 }]}
        placeholder={placeholder}
        placeholderTextColor="#94A3B8"
        value={value}
        onChangeText={onChangeText}
        multiline={multiline}
      />
    </View>
  );
}

function PhotoStrip({ uris }: { uris: string[] }) {
  if (!uris.length) return <Text style={styles.hint}>Sin fotos registradas.</Text>;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 8 }}>
      {uris.map((uri) => (
        <Image key={uri} source={{ uri }} style={styles.photoThumb} />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F4F6F8', paddingHorizontal: 16, paddingTop: 12 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F4F6F8' },
  loadingText: { marginTop: 10, color: '#64748B' },
  colaTitle: { fontSize: 17, fontWeight: '800', color: '#0f172a', marginBottom: 6 },
  colaSub: { fontSize: 13, color: '#64748B', marginBottom: 12 },
  colaScrollContent: { paddingBottom: 24 },
  torreBlock: { marginBottom: 14 },
  torreTitle: { fontSize: 13, fontWeight: '700', color: BLUE, marginBottom: 6, letterSpacing: 0.3 },
  emptyList: { textAlign: 'center', color: '#64748B', marginTop: 24, fontSize: 14 },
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
  cardRegistrado: { backgroundColor: '#E2E8F0', borderColor: '#CBD5E1' },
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
  },
  cardCode: { fontSize: 16, fontWeight: '700', color: '#0f172a' },
  cardLine: { marginTop: 4, fontSize: 13, color: '#64748B' },
  chevr: { position: 'absolute', right: 12, top: '50%', marginTop: -10 },
  form: { flex: 1, backgroundColor: '#fff' },
  formContent: { padding: 18, paddingBottom: 44 },
  section: { fontSize: 17, fontWeight: '700', color: '#0f766e', marginBottom: 10 },
  subSection: { fontSize: 14, fontWeight: '700', color: '#475569', marginBottom: 8 },
  lab: { fontSize: 12, fontWeight: '600', color: '#475569', marginBottom: 4 },
  fileName: { fontSize: 14, color: '#111', borderBottomWidth: 1, borderColor: '#CBD5E1', paddingVertical: 8, marginBottom: 6 },
  underIn: { borderBottomWidth: 1, borderColor: '#CBD5E1', paddingVertical: 6, fontSize: 14, color: '#111' },
  selectRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderColor: '#CBD5E1', paddingVertical: 10 },
  selectValue: { fontSize: 14, color: '#111', flex: 1 },
  selectPh: { fontSize: 14, color: '#94A3B8', flex: 1 },
  kvRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 10, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: '#E2E8F0' },
  k: { fontSize: 14, color: '#475569', fontWeight: '500' },
  v: { fontSize: 14, color: '#111', flex: 1, textAlign: 'right', fontWeight: '600' },
  vmuted: { color: '#94A3B8' },
  teal: { backgroundColor: '#0f766e', borderRadius: 4, paddingVertical: 14, alignItems: 'center', marginTop: 10 },
  tealTxt: { color: '#fff', fontWeight: '800', fontSize: 12 },
  smallBlue: { backgroundColor: BLUE, paddingVertical: 10, paddingHorizontal: 14, borderRadius: 8, alignSelf: 'flex-start', marginTop: 8 },
  smallBlueTxt: { color: '#fff', fontWeight: '700', fontSize: 12 },
  hint: { fontSize: 12, color: '#475569', marginTop: 4 },
  photoThumb: { width: 88, height: 88, borderRadius: 8, marginRight: 8, backgroundColor: '#E2E8F0' },
  missingRow: { flexDirection: 'row', paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: '#E2E8F0' },
  missingName: { fontSize: 14, fontWeight: '600', color: '#0f172a', marginBottom: 6 },
  missingThumb: { width: 72, height: 72, borderRadius: 8, backgroundColor: '#E2E8F0' },
});
