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

import type { ReeferContainerListItem } from '../types/domain';

import {

  buildDefaultPtiInicioDraft,

  getPtiInicioDraft,

  savePtiInicioDraft,

  savePtiRegistroDraft,

  addToEstimacionCola,

  ensureDemoPtiInicioForTesting,

  getContainerYardTower,

  groupByTorre,

} from '../utils/ptiDraftStore';

import {

  PTI_ANIO_FAB_OPTS,

  PTI_CONTAINER_TYPE_DEFAULT,

  PTI_ESTADO_OPTS,

  PTI_MESES_OPTS,

  PTI_MISSING_COMPONENT_OPTS,

  PTI_MODELO_MAQUINA_OPTS,

  PTI_NIVEL_OPTS,

  PTI_TECNOLOGIA_OPTS,

  PTI_TIPO_OPTS,

  PTI_TORRE_OPTS,

} from './ptiPicklists';



const BLUE = '#1B3F6B';



type SelectKey =

  | 'torre'

  | 'modelo'

  | 'tecnologia'

  | 'mesFab'

  | 'anioFab'

  | 'tipoPti'

  | 'estadoPti'

  | 'nivel'

  | 'missingComponent';



type MissingComponentRow = {

  id: string;

  component: string;

  photoUri?: string;

};



type ColaProps = NativeStackScreenProps<RootStackParamList, 'PtiInicioCola'>;

type ColaRegProps = NativeStackScreenProps<RootStackParamList, 'PtiRegistroCola'>;



function useContainerQueue() {

  const [items, setItems] = useState<ReeferContainerListItem[]>([]);

  const [loading, setLoading] = useState(true);

  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState<string | null>(null);



  const load = useCallback(async () => {

    try {

      setError(null);

      const data = await listReeferInspectionContainers();

      setItems(data);

    } catch (e) {

      setError(e instanceof Error ? e.message : 'Error');

    } finally {

      setLoading(false);

      setRefreshing(false);

    }

  }, []);



  useEffect(() => {

    setLoading(true);

    load();

  }, [load]);



  return { items, loading, refreshing, error, load, setRefreshing };

}



function formatFecha(iso: string) {

  const d = new Date(iso);

  return d.toLocaleString('es-EC', {

    day: '2-digit',

    month: '2-digit',

    year: 'numeric',

    hour: '2-digit',

    minute: '2-digit',

  });

}



/** Cola antes de iniciar registro técnico */

export function PtiInicioColaScreen({ navigation }: ColaProps) {

  const { items, loading, refreshing, error, load, setRefreshing } = useContainerQueue();



  const pendingByTorre = useMemo(() => {

    ensureDemoPtiInicioForTesting();

    const pending = items

      .filter((i) => !getPtiInicioDraft(i.containerCode))

      .map((i) => ({

        ...i,

        tower: getContainerYardTower(i.containerCode),

      }));

    return groupByTorre(pending);

  }, [items]);



  const pendingCount = useMemo(

    () => Array.from(pendingByTorre.values()).reduce((n, arr) => n + arr.length, 0),

    [pendingByTorre],

  );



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

      <Text style={styles.colaTitle}>Cola · Inicio de PTI</Text>

      <Text style={styles.colaSub}>

        Contenedores pendientes de inicio, agrupados por torre de patio.

      </Text>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <ScrollView

        style={{ flex: 1 }}

        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}

        contentContainerStyle={styles.colaScrollContent}

      >

        {pendingCount === 0 ? (

          <Text style={styles.emptyList}>No hay contenedores pendientes de inicio de PTI.</Text>

        ) : (

          Array.from(pendingByTorre.entries()).map(([torre, torreItems]) => (

            <View key={`inicio-torre-${torre}`} style={styles.torreBlock}>

              <Text style={styles.torreTitle}>Torre {torre}</Text>

              {torreItems.map((item) => (

                <Pressable

                  key={`inicio-${item.id}`}

                  style={({ pressed }) => [styles.card, pressed && { opacity: 0.92 }]}

                  onPress={() =>

                    navigation.navigate('PtiInicioDetalle', {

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



export function PtiRegistroColaScreen({ navigation }: ColaRegProps) {

  const { items, loading, refreshing, error, load, setRefreshing } = useContainerQueue();



  const itemsConInicio = useMemo(

    () => {

      ensureDemoPtiInicioForTesting();

      return items

        .filter((i) => !!getPtiInicioDraft(i.containerCode))

        .map((i) => {

          const inicio = getPtiInicioDraft(i.containerCode)!;

          return {

            ...i,

            tower: inicio.tower || 'Sin torre',

          };

        });

    },

    [items],

  );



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

      <Text style={styles.colaTitle}>Cola · Registro de PTI</Text>

      <Text style={styles.colaSub}>Contenedores con inicio confirmado pasan aquí para registro formal.</Text>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <ScrollView

        style={{ flex: 1 }}

        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}

        contentContainerStyle={styles.colaScrollContent}

      >

        {itemsConInicio.length === 0 ? (

          <Text style={styles.emptyList}>No hay contenedores con inicio de PTI confirmado.</Text>

        ) : (

          Array.from(byTorre.entries()).map(([torre, torreItems]) => (

            <View key={`reg-torre-${torre}`} style={styles.torreBlock}>

              <Text style={styles.torreTitle}>Torre {torre}</Text>

              {torreItems.map((item) => (

                <Pressable

                  key={`reg-${item.id}`}

                  style={({ pressed }) => [styles.card, pressed && { opacity: 0.92 }]}

                  onPress={() =>

                    navigation.navigate('PtiRegistroDetalle', {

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



type InicioDetailProps = NativeStackScreenProps<RootStackParamList, 'PtiInicioDetalle'>;



export function PtiInicioDetalleScreen({ route, navigation }: InicioDetailProps) {

  const { containerCode, shippingLine } = route.params;

  const [torre, setTorre] = useState('');

  const [dataLogName, setDataLogName] = useState('');

  const [dataLogUri, setDataLogUri] = useState<string | undefined>();

  const [backupPhotos, setBackupPhotos] = useState<string[]>([]);

  const [selectOpen, setSelectOpen] = useState<SelectKey | null>(null);



  const onPickDataLog = async () => {

    const file = await pickDocument();

    if (file) {
      setDataLogName(file.name);
      setDataLogUri(file.uri);
    }

  };



  const onTakeBackupPhoto = async () => {

    const shot = await capturePhoto();

    if (shot?.uri) setBackupPhotos((prev) => [...prev, shot.uri]);

  };



  const onConfirm = () => {

    if (!torre) {

      Alert.alert('Torre requerida', 'Seleccione la torre donde se encuentra el contenedor.');

      return;

    }

    savePtiInicioDraft({

      containerCode,

      shippingLine,

      containerType: PTI_CONTAINER_TYPE_DEFAULT,

      tower: torre,

      startDateIso: new Date().toISOString(),

      dataLogName: dataLogName || undefined,

      dataLogUri,

      backupPhotoUris: backupPhotos,

    });

    Alert.alert('Inicio confirmado', `${containerCode} pasó a la cola de Registro de PTI.`, [

      { text: 'OK', onPress: () => navigation.navigate('PtiRegistroCola') },

    ]);

  };



  return (

    <ScrollView style={styles.form} contentContainerStyle={styles.formContent}>

      <Text style={styles.section}>Información del contenedor</Text>

      <KV k="Código de contenedor" v={containerCode} muted />

      <KV k="Naviera" v={shippingLine} muted />

      <KV k="Tipo" v={PTI_CONTAINER_TYPE_DEFAULT} muted />



      <SelectField

        label="Torre"

        value={torre}

        placeholder="Seleccione una torre"

        onPress={() => setSelectOpen('torre')}

      />



      <Text style={[styles.section, { marginTop: 22 }]}>Cargar Data Log</Text>

      <Text style={styles.lab}>Nombre del archivo Data Log seleccionado</Text>

      <Text style={styles.fileName}>{dataLogName || '—'}</Text>

      <Pressable style={styles.teal} onPress={onPickDataLog}>

        <Text style={styles.tealTxt}>SUBIR ARCHIVO DATA LOG</Text>

      </Pressable>



      <Text style={[styles.section, { marginTop: 22 }]}>Respaldo fotográfico</Text>

      <PhotoStrip uris={backupPhotos} />

      <Pressable style={styles.teal} onPress={onTakeBackupPhoto}>

        <Text style={styles.tealTxt}>TOMAR FOTO</Text>

      </Pressable>



      <Pressable style={[styles.teal, { marginTop: 22 }]} onPress={onConfirm}>

        <Text style={styles.tealTxt}>CONFIRMAR INICIO DE PTI</Text>

      </Pressable>



      <SelectModal

        visible={selectOpen === 'torre'}

        title="Torre"

        options={[...PTI_TORRE_OPTS]}

        onClose={() => setSelectOpen(null)}

        onSelect={setTorre}

      />

    </ScrollView>

  );

}



type RegistroProps = NativeStackScreenProps<RootStackParamList, 'PtiRegistroDetalle'>;



export function PtiRegistroDetalleScreen({ route, navigation }: RegistroProps) {

  const { containerCode, shippingLine } = route.params;

  const inicio = getPtiInicioDraft(containerCode) ?? buildDefaultPtiInicioDraft(containerCode, shippingLine);



  const [modelo, setModelo] = useState('');

  const [serie, setSerie] = useState('');

  const [tecnologia, setTecnologia] = useState('');

  const [mesFab, setMesFab] = useState('');

  const [anioFab, setAnioFab] = useState('');

  const [tipoPti, setTipoPti] = useState('');

  const [estadoPti, setEstadoPti] = useState('');

  const [analisis, setAnalisis] = useState('');

  const [nivel, setNivel] = useState('');

  const [comentarios, setComentarios] = useState('');

  const [missingRows, setMissingRows] = useState<MissingComponentRow[]>([]);

  const [dataLogName, setDataLogName] = useState(inicio.dataLogName ?? '');

  const [backupPhotos, setBackupPhotos] = useState<string[]>(inicio.backupPhotoUris ?? []);

  const [operativoChoice, setOperativoChoice] = useState<'op' | 'dm' | null>(null);

  const [selectOpen, setSelectOpen] = useState<SelectKey | null>(null);

  const [pendingMissingComponent, setPendingMissingComponent] = useState<string | null>(null);



  const branchText = useMemo(() => {

    if (operativoChoice === 'op') return 'Operativo · siguiente paso → Seteo de temperatura → despacho (demo)';

    if (operativoChoice === 'dm') return 'DM · siguiente paso → Registro de estimación (demo)';

    return '';

  }, [operativoChoice]);



  const onPickDataLog = async () => {

    const file = await pickDocument();

    if (file) {
      setDataLogName(file.name);
    }

  };



  const onTakeBackupPhoto = async () => {

    const shot = await capturePhoto();

    if (shot?.uri) setBackupPhotos((prev) => [...prev, shot.uri]);

  };



  const onMissingComponentSelected = async (component: string) => {

    setPendingMissingComponent(component);

    const shot = await capturePhoto();

    if (!shot?.uri) {

      Alert.alert('Foto requerida', 'Debe tomar una foto para cada componente missing agregado.');

      return;

    }

    setMissingRows((rows) => [

      ...rows,

      { id: `mc-${Date.now()}`, component, photoUri: shot.uri },

    ]);

    setPendingMissingComponent(null);

  };



  const selectConfig: Record<SelectKey, { title: string; options: string[]; onSelect: (v: string) => void }> = {

    torre: { title: 'Torre', options: [], onSelect: () => {} },

    modelo: { title: 'Modelo de máquina', options: [...PTI_MODELO_MAQUINA_OPTS], onSelect: setModelo },

    tecnologia: { title: 'Tecnología', options: [...PTI_TECNOLOGIA_OPTS], onSelect: setTecnologia },

    mesFab: { title: 'Mes de fabricación', options: [...PTI_MESES_OPTS], onSelect: setMesFab },

    anioFab: { title: 'Año de fabricación', options: PTI_ANIO_FAB_OPTS, onSelect: setAnioFab },

    tipoPti: { title: 'Tipo de PTI', options: [...PTI_TIPO_OPTS], onSelect: setTipoPti },

    estadoPti: { title: 'Estado de PTI', options: [...PTI_ESTADO_OPTS], onSelect: setEstadoPti },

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

      <Text style={styles.section}>Información del contenedor (desde inicio PTI)</Text>

      <KV k="Código de contenedor" v={containerCode} muted />

      <KV k="Naviera" v={shippingLine} muted />

      <KV k="Torre" v={inicio.tower || '—'} muted />

      <KV k="Fecha de inicio" v={formatFecha(inicio.startDateIso)} muted />

      <KV k="Tipo" v={inicio.containerType} muted />



      <SelectField label="Modelo de máquina" value={modelo} placeholder="Seleccione modelo" onPress={() => setSelectOpen('modelo')} />

      <TextField label="Serie de la unidad" value={serie} onChangeText={setSerie} placeholder="Ingrese la serie de la unidad" />

      <SelectField label="Tecnología" value={tecnologia} placeholder="Seleccione tecnología" onPress={() => setSelectOpen('tecnologia')} />

      <SelectField label="Mes de fabricación" value={mesFab} placeholder="Seleccione mes" onPress={() => setSelectOpen('mesFab')} />

      <SelectField label="Año de fabricación" value={anioFab} placeholder="Seleccione año" onPress={() => setSelectOpen('anioFab')} />

      <SelectField label="Tipo de PTI" value={tipoPti} placeholder="Seleccione tipo" onPress={() => setSelectOpen('tipoPti')} />

      <SelectField label="Estado de PTI" value={estadoPti} placeholder="Seleccione estado" onPress={() => setSelectOpen('estadoPti')} />



      <Text style={[styles.section, { marginTop: 16 }]}>Análisis y componentes</Text>

      <TextField

        label="Análisis de daños"

        value={analisis}

        onChangeText={setAnalisis}

        placeholder="Describa el análisis"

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

      {missingRows.length === 0 ? (

        <Text style={styles.hint}>Sin componentes registrados.</Text>

      ) : (

        missingRows.map((row) => (

          <View key={row.id} style={styles.missingRow}>

            <View style={{ flex: 1 }}>

              <Text style={styles.missingName}>{row.component}</Text>

              {row.photoUri ? (

                <Image source={{ uri: row.photoUri }} style={styles.missingThumb} />

              ) : (

                <Text style={styles.hint}>Sin foto</Text>

              )}

            </View>

            <Pressable

              onPress={() => setMissingRows((rows) => rows.filter((r) => r.id !== row.id))}

              hitSlop={8}

            >

              <Ionicons name="trash-outline" size={20} color="#b91c1c" />

            </Pressable>

          </View>

        ))

      )}

      <Pressable style={styles.smallBlue} onPress={() => setSelectOpen('missingComponent')}>

        <Text style={styles.smallBlueTxt}>Agregar componentes</Text>

      </Pressable>

      {pendingMissingComponent ? (

        <Text style={styles.hint}>Tomando foto para: {pendingMissingComponent}</Text>

      ) : null}



      <Text style={[styles.section, { marginTop: 14 }]}>Cargar data log</Text>

      <Text style={styles.fileName}>{dataLogName || '—'}</Text>

      <Pressable style={styles.teal} onPress={onPickDataLog}>

        <Text style={styles.tealTxt}>SUBIR ARCHIVO DATA LOG</Text>

      </Pressable>



      <Text style={[styles.section, { marginTop: 18 }]}>Respaldo fotográfico</Text>

      <PhotoStrip uris={backupPhotos} />

      <Pressable style={styles.teal} onPress={onTakeBackupPhoto}>

        <Text style={styles.tealTxt}>TOMAR FOTO</Text>

      </Pressable>



      <Text style={[styles.section, { marginTop: 18 }]}>Destino después del registro</Text>

      <View style={styles.rowGap}>

        <Pressable style={[styles.chip, operativoChoice === 'op' && styles.chipOn]} onPress={() => setOperativoChoice('op')}>

          <Text style={styles.chipTxt}>Operativo</Text>

        </Pressable>

        <Pressable style={[styles.chip, operativoChoice === 'dm' && styles.chipOn]} onPress={() => setOperativoChoice('dm')}>

          <Text style={styles.chipTxt}>DM</Text>

        </Pressable>

      </View>

      {branchText ? <Text style={styles.hint}>{branchText}</Text> : null}



      <Pressable

        style={[styles.teal, { marginTop: 22 }]}

        onPress={() => {

          if (!modelo || !serie.trim() || !tipoPti || !estadoPti) {

            Alert.alert('Campos requeridos', 'Complete modelo, serie, tipo y estado de PTI.');

            return;

          }

          savePtiRegistroDraft({

            containerCode,

            shippingLine,

            containerType: inicio.containerType,

            tower: inicio.tower,

            modeloMaquina: modelo,

            serieUnidad: serie,

            tecnologia,

            mesFabricacion: mesFab,

            anioFabricacion: anioFab,

            analisisDanos: analisis,

            tipoPti,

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

              colaTipo: 'pti-inicial',

            });

          }

          const msg = estadoPti === 'DM'

            ? `${containerCode} pasó a la cola de Estimación PTI.`

            : 'Registro PTI confirmado (demo).';

          const buttons = estadoPti === 'DM'

            ? [

                { text: 'Ir a estimación', onPress: () => navigation.navigate('PtiEstimacion') },

                { text: 'OK' },

              ]

            : [{ text: 'OK' }];

          Alert.alert('Registro confirmado', msg, buttons);

        }}

      >

        <Text style={styles.tealTxt}>CONFIRMAR REGISTRO DE PTI</Text>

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



type StubRoute = 'PtiEstimacion' | 'PtiSeteoTemperatura' | 'PtiEstanqueidad';



type StubProps =

  | NativeStackScreenProps<RootStackParamList, 'PtiEstimacion'>

  | NativeStackScreenProps<RootStackParamList, 'PtiSeteoTemperatura'>

  | NativeStackScreenProps<RootStackParamList, 'PtiEstanqueidad'>;



const STUB_TITLE: Record<StubRoute, string> = {

  PtiEstimacion: 'Registro de Estimación',

  PtiSeteoTemperatura: 'Registro de Seteo de temperatura',

  PtiEstanqueidad: 'Registro de Estanqueidad',

};



export function PtiPlaceholderScreen(props: StubProps) {

  const name = props.route.name as StubRoute;

  const title = STUB_TITLE[name] ?? 'PTI';

  return (

    <View style={[styles.screen, styles.centerStub]}>

      <Text style={styles.stubTitle}>{title}</Text>

      <Text style={styles.stubSub}>Flujo próximo paso después de decisión DM / Operativo (demo).</Text>

    </View>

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

  centerStub: { justifyContent: 'center', alignItems: 'center', padding: 24 },

  loadingText: { marginTop: 10, color: '#64748B' },

  colaTitle: { fontSize: 17, fontWeight: '800', color: '#0f172a', marginBottom: 6 },

  colaSub: { fontSize: 13, color: '#64748B', marginBottom: 12 },

  error: { color: '#b91c1c', marginBottom: 8 },

  emptyList: { textAlign: 'center', color: '#64748B', marginTop: 24, fontSize: 14 },

  colaScrollContent: { paddingBottom: 24 },

  torreBlock: { marginBottom: 14 },

  torreTitle: { fontSize: 13, fontWeight: '700', color: BLUE, marginBottom: 6, letterSpacing: 0.3 },

  card: {

    position: 'relative',

    backgroundColor: '#fff',

    borderRadius: 12,

    padding: 14,

    marginBottom: 10,

    paddingRight: 44,

    borderWidth: StyleSheet.hairlineWidth,

    borderColor: '#E2E8F0',

  },

  cardCode: { fontSize: 16, fontWeight: '700', color: '#0f172a' },

  cardLine: { marginTop: 4, fontSize: 13, color: '#64748B' },

  chevr: { position: 'absolute', right: 12, top: '50%', marginTop: -10 },



  form: { flex: 1, backgroundColor: '#fff' },

  formContent: { padding: 18, paddingBottom: 44 },

  section: { fontSize: 17, fontWeight: '700', color: '#0f766e', marginBottom: 10 },

  lab: { fontSize: 12, fontWeight: '600', color: '#475569', marginBottom: 4 },

  fileName: { fontSize: 14, color: '#111', borderBottomWidth: 1, borderColor: '#CBD5E1', paddingVertical: 8, marginBottom: 6 },

  underIn: {

    borderBottomWidth: 1,

    borderColor: '#CBD5E1',

    paddingVertical: 6,

    fontSize: 14,

    color: '#111',

    paddingHorizontal: 0,

  },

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

  kvRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 10, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: '#E2E8F0' },

  k: { fontSize: 14, color: '#475569', fontWeight: '500', flexShrink: 0 },

  v: { fontSize: 14, color: '#111', flex: 1, textAlign: 'right', fontWeight: '600' },

  vmuted: { color: '#94A3B8', fontWeight: '600' },



  teal: { backgroundColor: '#0f766e', borderRadius: 4, paddingVertical: 14, alignItems: 'center', marginTop: 10 },

  tealTxt: { color: '#fff', fontWeight: '800', fontSize: 12 },

  stubTitle: { fontSize: 19, fontWeight: '800', color: BLUE, marginBottom: 12 },

  stubSub: { fontSize: 14, color: '#64748B', textAlign: 'center' },



  rowGap: { flexDirection: 'row', gap: 10, alignItems: 'center', marginVertical: 6, flexWrap: 'wrap' },

  smallBlue: { backgroundColor: BLUE, paddingVertical: 10, paddingHorizontal: 14, borderRadius: 8, alignSelf: 'flex-start', marginTop: 8 },

  smallBlueTxt: { color: '#fff', fontWeight: '700', fontSize: 12 },

  chip: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 10, borderWidth: 2, borderColor: '#CBD5E1', backgroundColor: '#f8fafc' },

  chipOn: { borderColor: '#0f766e', backgroundColor: '#ecfdf5' },

  chipTxt: { fontWeight: '700', color: '#0f172a', fontSize: 13 },

  hint: { fontSize: 12, color: '#475569', marginTop: 4, lineHeight: 17 },



  photoThumb: { width: 88, height: 88, borderRadius: 8, marginRight: 8, backgroundColor: '#E2E8F0' },

  missingRow: {

    flexDirection: 'row',

    alignItems: 'flex-start',

    gap: 10,

    paddingVertical: 10,

    borderBottomWidth: StyleSheet.hairlineWidth,

    borderColor: '#E2E8F0',

  },

  missingName: { fontSize: 14, fontWeight: '600', color: '#0f172a', marginBottom: 6 },

  missingThumb: { width: 72, height: 72, borderRadius: 8, backgroundColor: '#E2E8F0' },

});


