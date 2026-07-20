import Ionicons from '@expo/vector-icons/Ionicons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useEffect, useLayoutEffect, useMemo, useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';

import type { RootStackParamList } from '../navigation/AppNavigator';
import { VideoCaptureBlock } from '../components/prueba/VideoCaptureBlock';
import { useI18n } from '../i18n/I18nContext';
import { listOperativeQueueContainers, listWaterTestQueueContainers } from '../services/inspectionService';
import {
  clearPruebaExternaModuloDraft,
  clearPruebaInternaDraft,
  getPruebaExternaModuloDraft,
  getPruebaInternaDraft,
  savePruebaExternaModuloDraft,
  savePruebaInternaDraft,
} from '../services/pruebaModuloDraftStore';
import {
  clearPruebaAguaExternaDraft,
  hasPruebaAguaExternaDraft,
  savePruebaAguaExternaDraft,
} from '../services/pruebaAguaExternaStore';
import type { CapturedPruebaVideo } from '../types/pruebaVideo';
import type { OperativeQueueItem } from '../types/domain';

const HEADER_BLUE = '#1B3F6B';
const TEAL = '#0f766e';
const SCREEN_BG = '#F4F6F8';

/** Cola de contenedores operativos (Prueba de luz). */
export function OperativeQueueScreen({
  navigation,
}: NativeStackScreenProps<RootStackParamList, 'ColaOperativosLuz'>) {
  const [items, setItems] = useState<OperativeQueueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  const load = useCallback(async () => {
    try {
      setError(null);
      const data = await listOperativeQueueContainers();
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

  const filtered = useMemo(() => {
    const q = query.trim().toUpperCase();
    if (!q) return items;
    return items.filter(
      (row) =>
        row.containerCode.toUpperCase().includes(q) ||
        row.shippingLine.toUpperCase().includes(q),
    );
  }, [items, query]);

  if (loading && !refreshing) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={HEADER_BLUE} />
        <Text style={styles.loadingText}>Cargando…</Text>
      </View>
    );
  }

  return (
    <View style={styles.queueScreen}>
      <View style={styles.searchWrap}>
        <Ionicons name="search-outline" size={22} color="#64748B" style={{ marginRight: 8 }} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Buscar contenedor..."
          placeholderTextColor="#94A3B8"
          style={styles.searchInput}
        />
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}

      <FlatList
        data={filtered}
        keyExtractor={(i) => i.id}
        contentContainerStyle={styles.listPad}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              load();
            }}
          />
        }
        renderItem={({ item }) => (
          <Pressable
            style={({ pressed }) => [styles.queueCard, pressed && { opacity: 0.94 }]}
            onPress={() =>
              navigation.navigate('PruebaLuzDetalle', {
                containerCode: item.containerCode,
                shippingLine: item.shippingLine,
                daysInStock: item.daysInStock,
                tipoContenedor: item.containerTypeShort ?? '40HC',
              })
            }
          >
            <Text style={styles.queueLine}>
              {item.containerCode} - {item.shippingLine} - {item.daysInStock} días en Stock
            </Text>
          </Pressable>
        )}
      />
    </View>
  );
}

/** Detalle Prueba Interna: luz + selector agua interno + guardar / confirmar. */
export function LightTestDetailScreen({
  route,
  navigation,
}: NativeStackScreenProps<RootStackParamList, 'PruebaLuzDetalle'>) {
  const { t } = useI18n();
  const { containerCode, shippingLine, daysInStock, tipoContenedor } = route.params;
  const tipo = tipoContenedor ?? '40HC';
  const initial = getPruebaInternaDraft(containerCode);

  const [luzVideo, setLuzVideo] = useState<CapturedPruebaVideo | null>(initial.luzVideo);
  const [luzComentarios, setLuzComentarios] = useState(initial.luzComentarios);
  const [realizarPruebaAgua, setRealizarPruebaAgua] = useState(initial.realizarPruebaAgua);
  const [aguaInternoVideo, setAguaInternoVideo] = useState<CapturedPruebaVideo | null>(
    initial.aguaInternoVideo,
  );
  const [aguaInternoComentarios, setAguaInternoComentarios] = useState(
    initial.aguaInternoComentarios,
  );
  const [aguaExternoPendiente, setAguaExternoPendiente] = useState(false);

  useLayoutEffect(() => {
    navigation.setOptions({ title: 'Prueba Interna' });
  }, [navigation]);

  useFocusEffect(
    useCallback(() => {
      setAguaExternoPendiente(hasPruebaAguaExternaDraft(containerCode));
    }, [containerCode]),
  );

  const persistDraft = useCallback(() => {
    savePruebaInternaDraft(containerCode, {
      luzVideo,
      luzComentarios,
      realizarPruebaAgua,
      aguaInternoVideo,
      aguaInternoComentarios,
    });
  }, [
    containerCode,
    luzVideo,
    luzComentarios,
    realizarPruebaAgua,
    aguaInternoVideo,
    aguaInternoComentarios,
  ]);

  useEffect(() => {
    persistDraft();
  }, [persistDraft]);

  const onTogglePruebaAgua = (value: boolean) => {
    setRealizarPruebaAgua(value);
    if (!value) {
      setAguaInternoVideo(null);
      setAguaInternoComentarios('');
    }
  };

  const onGuardarContinuar = () => {
    persistDraft();
    Alert.alert(t('insp.guardar.title'), t('insp.guardar.pruebaBody'), [
      { text: 'OK', onPress: () => navigation.goBack() },
    ]);
  };

  const onConfirmarPrueba = () => {
    if (!luzVideo) {
      Alert.alert('Prueba Interna', 'Debe grabar el video de prueba de luz antes de confirmar.');
      return;
    }
    if (realizarPruebaAgua && !aguaInternoVideo) {
      Alert.alert(
        'Prueba de agua interna',
        'Seleccionó Sí en prueba de agua interna. Debe grabar el video antes de confirmar.',
      );
      return;
    }

    const conAgua = realizarPruebaAgua && aguaInternoVideo;
    const baseMsg = conAgua
      ? 'Prueba Interna (luz) y agua interna enviadas al reporte (demo).'
      : 'Prueba Interna (luz) enviada al reporte (demo).';

    Alert.alert(
      t('insp.confirmarPrueba.title'),
      aguaExternoPendiente
        ? `${t('insp.confirmarPrueba.body')}\n\n${baseMsg} La Prueba Externa en paralelo se conservará hasta que la complete.`
        : `${t('insp.confirmarPrueba.body')}\n\n${baseMsg}`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'OK',
          onPress: () => {
            clearPruebaInternaDraft(containerCode);
            navigation.goBack();
          },
        },
      ],
    );
  };

  return (
    <ScrollView style={styles.detailScroll} contentContainerStyle={styles.detailContent}>
      <ModuleHero
        tone="interna"
        title="Prueba Interna"
        subtitle="Capture el video de luz del contenedor. Si el caso lo requiere, agregue agua interna en el mismo flujo."
        icons={['bulb-outline', 'water-outline']}
      />

      <ContainerInfoCard
        containerCode={containerCode}
        shippingLine={shippingLine}
        tipo={tipo}
        daysInStock={daysInStock}
      />

      {aguaExternoPendiente ? (
        <View style={styles.noticeBanner}>
          <View style={styles.noticeIconWrap}>
            <Ionicons name="sync-outline" size={18} color="#0369a1" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.noticeTitle}>Prueba Externa en paralelo</Text>
            <Text style={styles.noticeTxt}>
              Hay un borrador externo en curso. Puede continuar aquí sin interrupciones.
            </Text>
          </View>
        </View>
      ) : null}

      <SectionCard
        step={1}
        title="Video de luz"
        badge="Obligatorio"
        badgeTone="required"
        icon="bulb-outline"
      >
        <VideoCaptureBlock
          video={luzVideo}
          onVideoChange={setLuzVideo}
          comentarios={luzComentarios}
          onComentariosChange={setLuzComentarios}
        />
      </SectionCard>

      <SectionCard
        step={2}
        title="Agua interna"
        badge="Opcional"
        badgeTone="optional"
        icon="water-outline"
        muted={!realizarPruebaAgua}
      >
        <OptionalToggle
          label="¿Agregar prueba de agua interna?"
          value={realizarPruebaAgua}
          onChange={onTogglePruebaAgua}
        />
        {realizarPruebaAgua ? (
          <>
            <Text style={styles.segmentHint}>
              Evidencia de estanqueidad interior, asociada a este mismo registro.
            </Text>
            <VideoCaptureBlock
              video={aguaInternoVideo}
              onVideoChange={setAguaInternoVideo}
              comentarios={aguaInternoComentarios}
              onComentariosChange={setAguaInternoComentarios}
            />
          </>
        ) : (
          <Text style={styles.aguaOmitidaHint}>
            Desactivado. Active el selector solo cuando el caso requiera esta evidencia.
          </Text>
        )}
      </SectionCard>

      <DualActionFooter
        guardarLabel={t('insp.btn.guardar')}
        confirmarLabel={t('insp.btn.confirmarPrueba')}
        onGuardar={onGuardarContinuar}
        onConfirmar={onConfirmarPrueba}
      />
    </ScrollView>
  );
}

/** Cola de contenedores operativos (Prueba de agua — solo RFS 3). */
export function WaterTestQueueScreen({
  navigation,
}: NativeStackScreenProps<RootStackParamList, 'ColaOperativosAgua'>) {
  const [items, setItems] = useState<OperativeQueueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  const load = useCallback(async () => {
    try {
      setError(null);
      const data = await listWaterTestQueueContainers();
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

  const filtered = useMemo(() => {
    const q = query.trim().toUpperCase();
    if (!q) return items;
    return items.filter(
      (row) =>
        row.containerCode.toUpperCase().includes(q) ||
        row.shippingLine.toUpperCase().includes(q),
    );
  }, [items, query]);

  if (loading && !refreshing) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={HEADER_BLUE} />
        <Text style={styles.loadingText}>Cargando…</Text>
      </View>
    );
  }

  return (
    <View style={styles.queueScreen}>
      <View style={styles.searchWrap}>
        <Ionicons name="search-outline" size={22} color="#64748B" style={{ marginRight: 8 }} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Buscar contenedor..."
          placeholderTextColor="#94A3B8"
          style={styles.searchInput}
        />
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}

      <FlatList
        data={filtered}
        keyExtractor={(i) => i.id}
        contentContainerStyle={styles.listPad}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              load();
            }}
          />
        }
        renderItem={({ item }) => (
          <Pressable
            style={({ pressed }) => [styles.queueCard, pressed && { opacity: 0.94 }]}
            onPress={() =>
              navigation.navigate('PruebaAguaDetalle', {
                containerCode: item.containerCode,
                shippingLine: item.shippingLine,
                daysInStock: item.daysInStock,
                tipoContenedor: item.containerTypeShort ?? '40HC',
              })
            }
          >
            <Text style={styles.queueLine}>
              {item.containerCode} - {item.shippingLine} - {item.daysInStock} días en Stock
            </Text>
          </Pressable>
        )}
      />
    </View>
  );
}

/** Detalle Prueba Externa — agua externa + selector agua interna. */
export function WaterTestDetailScreen({
  route,
  navigation,
}: NativeStackScreenProps<RootStackParamList, 'PruebaAguaDetalle'>) {
  const { t } = useI18n();
  const { containerCode, shippingLine, daysInStock, tipoContenedor } = route.params;
  const tipo = tipoContenedor ?? '40HC';
  const initial = getPruebaExternaModuloDraft(containerCode);

  const [video, setVideo] = useState<CapturedPruebaVideo | null>(initial.video);
  const [comentarios, setComentarios] = useState(initial.comentarios);
  const [agregarAguaInterna, setAgregarAguaInterna] = useState(initial.agregarAguaInterna);
  const [aguaInternoVideo, setAguaInternoVideo] = useState<CapturedPruebaVideo | null>(
    initial.aguaInternoVideo,
  );
  const [aguaInternoComentarios, setAguaInternoComentarios] = useState(
    initial.aguaInternoComentarios,
  );

  useLayoutEffect(() => {
    navigation.setOptions({ title: 'Prueba Externa' });
  }, [navigation]);

  const persistDraft = useCallback(() => {
    const draft = {
      video,
      comentarios,
      agregarAguaInterna,
      aguaInternoVideo,
      aguaInternoComentarios,
    };
    savePruebaExternaModuloDraft(containerCode, draft);
    // Compatibilidad con aviso de borrador paralelo en Prueba Interna.
    savePruebaAguaExternaDraft(containerCode, { video, comentarios });
  }, [
    containerCode,
    video,
    comentarios,
    agregarAguaInterna,
    aguaInternoVideo,
    aguaInternoComentarios,
  ]);

  useEffect(() => {
    persistDraft();
  }, [persistDraft]);

  const onToggleAguaInterna = (value: boolean) => {
    setAgregarAguaInterna(value);
    if (!value) {
      setAguaInternoVideo(null);
      setAguaInternoComentarios('');
    }
  };

  const onGuardarContinuar = () => {
    persistDraft();
    Alert.alert(t('insp.guardar.title'), t('insp.guardar.pruebaBody'), [
      { text: 'OK', onPress: () => navigation.goBack() },
    ]);
  };

  const onConfirmarPrueba = () => {
    if (!video) {
      Alert.alert('Prueba Externa', 'Debe grabar el video de agua externa antes de confirmar.');
      return;
    }
    if (agregarAguaInterna && !aguaInternoVideo) {
      Alert.alert(
        'Prueba de agua interna',
        'Seleccionó agregar prueba de agua interna. Debe grabar ese video antes de confirmar.',
      );
      return;
    }

    const baseMsg = agregarAguaInterna
      ? 'Prueba Externa y agua interna enviadas al reporte (demo).'
      : 'Prueba Externa enviada al reporte (demo).';

    Alert.alert(t('insp.confirmarPrueba.title'), `${t('insp.confirmarPrueba.body')}\n\n${baseMsg}`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'OK',
        onPress: () => {
          clearPruebaExternaModuloDraft(containerCode);
          clearPruebaAguaExternaDraft(containerCode);
          navigation.goBack();
        },
      },
    ]);
  };

  return (
    <ScrollView style={styles.detailScroll} contentContainerStyle={styles.detailContent}>
      <ModuleHero
        tone="externa"
        title="Prueba Externa"
        subtitle="Capture el video de agua externa. Si el caso lo requiere, agregue también agua interna."
        icons={['water-outline', 'bulb-outline']}
      />

      <ContainerInfoCard
        containerCode={containerCode}
        shippingLine={shippingLine}
        tipo={tipo}
        daysInStock={daysInStock}
      />

      <SectionCard
        step={1}
        title="Video de agua externa"
        badge="Obligatorio"
        badgeTone="required"
        icon="water-outline"
      >
        <VideoCaptureBlock
          video={video}
          onVideoChange={setVideo}
          comentarios={comentarios}
          onComentariosChange={setComentarios}
        />
      </SectionCard>

      <SectionCard
        step={2}
        title="Agua interna"
        badge="Opcional"
        badgeTone="optional"
        icon="water-outline"
        muted={!agregarAguaInterna}
      >
        <OptionalToggle
          label="¿Agregar prueba de agua interna?"
          value={agregarAguaInterna}
          onChange={onToggleAguaInterna}
        />
        {agregarAguaInterna ? (
          <VideoCaptureBlock
            video={aguaInternoVideo}
            onVideoChange={setAguaInternoVideo}
            comentarios={aguaInternoComentarios}
            onComentariosChange={setAguaInternoComentarios}
          />
        ) : (
          <Text style={styles.aguaOmitidaHint}>
            Desactivado. Active el selector solo cuando el caso requiera esta evidencia.
          </Text>
        )}
      </SectionCard>

      <DualActionFooter
        guardarLabel={t('insp.btn.guardar')}
        confirmarLabel={t('insp.btn.confirmarPrueba')}
        onGuardar={onGuardarContinuar}
        onConfirmar={onConfirmarPrueba}
      />
    </ScrollView>
  );
}

type HeroTone = 'interna' | 'externa';

function ModuleHero({
  tone,
  title,
  subtitle,
  icons,
}: {
  tone: HeroTone;
  title: string;
  subtitle: string;
  icons: [keyof typeof Ionicons.glyphMap, keyof typeof Ionicons.glyphMap];
}) {
  const isInterna = tone === 'interna';
  return (
    <View style={[styles.hero, isInterna ? styles.heroInterna : styles.heroExterna]}>
      <View style={styles.heroTopRow}>
        <View style={styles.heroIconBadge}>
          <Ionicons name={icons[0]} size={22} color={isInterna ? TEAL : '#5B21B6'} />
          <Ionicons name={icons[1]} size={18} color={isInterna ? TEAL : '#5B21B6'} />
        </View>
        <View style={[styles.heroPill, isInterna ? styles.heroPillInterna : styles.heroPillExterna]}>
          <Text style={[styles.heroPillTxt, isInterna ? styles.heroPillTxtInterna : styles.heroPillTxtExterna]}>
            {isInterna ? 'INTERNA' : 'EXTERNA'}
          </Text>
        </View>
      </View>
      <Text style={styles.heroTitle}>{title}</Text>
      <Text style={styles.heroSubtitle}>{subtitle}</Text>
    </View>
  );
}

function ContainerInfoCard({
  containerCode,
  shippingLine,
  tipo,
  daysInStock,
}: {
  containerCode: string;
  shippingLine: string;
  tipo: string;
  daysInStock: number;
}) {
  return (
    <View style={styles.infoCard}>
      <Text style={styles.infoCardLabel}>Contenedor</Text>
      <Text style={styles.infoCardCode}>{containerCode}</Text>
      <View style={styles.infoChipRow}>
        <InfoChip icon="boat-outline" label={shippingLine} />
        <InfoChip icon="cube-outline" label={tipo} />
        <InfoChip icon="time-outline" label={`${daysInStock} días`} />
      </View>
    </View>
  );
}

function InfoChip({
  icon,
  label,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
}) {
  return (
    <View style={styles.infoChip}>
      <Ionicons name={icon} size={14} color="#475569" />
      <Text style={styles.infoChipTxt} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

function SectionCard({
  step,
  title,
  badge,
  badgeTone,
  icon,
  muted,
  children,
}: {
  step: number;
  title: string;
  badge: string;
  badgeTone: 'required' | 'optional';
  icon: keyof typeof Ionicons.glyphMap;
  muted?: boolean;
  children: ReactNode;
}) {
  return (
    <View style={[styles.sectionCard, muted && styles.sectionCardMuted]}>
      <View style={styles.sectionHeader}>
        <View style={styles.sectionHeaderLeft}>
          <View style={styles.stepBadge}>
            <Text style={styles.stepBadgeTxt}>{step}</Text>
          </View>
          <View style={styles.sectionIconWrap}>
            <Ionicons name={icon} size={18} color={TEAL} />
          </View>
          <Text style={styles.sectionTitle}>{title}</Text>
        </View>
        <View
          style={[
            styles.sectionPill,
            badgeTone === 'required' ? styles.sectionPillRequired : styles.sectionPillOptional,
          ]}
        >
          <Text
            style={[
              styles.sectionPillTxt,
              badgeTone === 'required' ? styles.sectionPillTxtRequired : styles.sectionPillTxtOptional,
            ]}
          >
            {badge}
          </Text>
        </View>
      </View>
      {children}
    </View>
  );
}

function OptionalToggle({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <View style={[styles.toggleCard, value && styles.toggleCardOn]}>
      <Text style={styles.toggleLabel}>{label}</Text>
      <View style={styles.aguaSwitchWrap}>
        <Text style={[styles.aguaSwitchTxt, !value && styles.aguaSwitchTxtActive]}>No</Text>
        <Switch
          value={value}
          onValueChange={onChange}
          trackColor={{ false: '#CBD5E1', true: '#5EEAD4' }}
          thumbColor={value ? TEAL : '#f4f4f5'}
        />
        <Text style={[styles.aguaSwitchTxt, value && styles.aguaSwitchTxtActive]}>Sí</Text>
      </View>
    </View>
  );
}

function DualActionFooter({
  guardarLabel,
  confirmarLabel,
  onGuardar,
  onConfirmar,
}: {
  guardarLabel: string;
  confirmarLabel: string;
  onGuardar: () => void;
  onConfirmar: () => void;
}) {
  return (
    <View style={styles.dualFooter}>
      <Pressable
        style={({ pressed }) => [styles.dualFooterLeft, pressed && { opacity: 0.92 }]}
        onPress={onGuardar}
      >
        <Text style={styles.dualFooterLeftTxt}>{guardarLabel}</Text>
        <Ionicons name="save-outline" size={18} color="#fff" />
      </Pressable>
      <Pressable
        style={({ pressed }) => [styles.dualFooterRight, pressed && { opacity: 0.92 }]}
        onPress={onConfirmar}
      >
        <Text style={styles.dualFooterRightTxt}>{confirmarLabel}</Text>
      </Pressable>
    </View>
  );
}

function PrimarySubmitButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      style={({ pressed }) => [styles.primarySubmit, pressed && { opacity: 0.92, transform: [{ scale: 0.99 }] }]}
      onPress={onPress}
    >
      <Ionicons name="cloud-upload-outline" size={20} color="#fff" />
      <Text style={styles.primarySubmitTxt}>{label}</Text>
    </Pressable>
  );
}

/** Buscar contenedor — fotografía de servicios. */
export function ServicePhotoSearchScreen({
  navigation,
}: NativeStackScreenProps<RootStackParamList, 'FotoServiciosBuscar'>) {
  const [query, setQuery] = useState('');

  const onBuscar = () => {
    const q = query.trim();
    if (!q) {
      Alert.alert('Buscar', 'Ingrese un código de contenedor.');
      return;
    }
    navigation.navigate('FotoServiciosResultado', { query: q });
  };

  return (
    <View style={styles.fotoScreen}>
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="Buscar contenedor"
        placeholderTextColor="#94A3B8"
        style={styles.fotoInput}
        autoCapitalize="characters"
      />
      <Pressable style={styles.buscarGray} onPress={onBuscar}>
        <Text style={styles.buscarGrayTxt}>BUSCAR</Text>
      </Pressable>
    </View>
  );
}

/** Resultado búsqueda fotografía de servicios (post-BUSCAR). */
export function ServicePhotoResultScreen({
  route,
}: NativeStackScreenProps<RootStackParamList, 'FotoServiciosResultado'>) {
  const { query } = route.params;
  return (
    <View style={styles.compScreen}>
      <Text style={styles.compTitle}>Contenedor: {query}</Text>
      <Text style={styles.compSub}>
        Registre las fotos de servicio desde la cámara (integración pendiente).
      </Text>
      <Pressable style={styles.tealBtn} onPress={() => Alert.alert('Cámara', 'Demo')}>
        <Text style={styles.tealBtnTxt}>ABRIR CÁMARA</Text>
      </Pressable>
    </View>
  );
}

/** Servicios complementarios — flujo distinto a inspección/despacho. */
export function ComplementaryServicesScreen() {
  return (
    <ScrollView style={styles.compScroll} contentContainerStyle={styles.compContent}>
      <Text style={styles.compHead}>Servicios complementarios</Text>
      <Text style={styles.compLead}>
        Seleccione el tipo de servicio a documentar. No utiliza el formulario de inspección Dry.
      </Text>

      {['Lavado especial', 'Refrigeración adicional', 'Sellado extra', 'Otro'].map((t) => (
        <Pressable
          key={t}
          style={({ pressed }) => [styles.compCard, pressed && { opacity: 0.92 }]}
          onPress={() => Alert.alert(t, 'Flujo de servicio (demo).')}
        >
          <Text style={styles.compCardTxt}>{t}</Text>
          <Ionicons name="chevron-forward" size={20} color="#64748B" />
        </Pressable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: SCREEN_BG },
  loadingText: { marginTop: 10, color: '#64748B' },
  queueScreen: { flex: 1, backgroundColor: SCREEN_BG },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 10,
    backgroundColor: '#fff',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 12,
    minHeight: 46,
  },
  searchInput: { flex: 1, fontSize: 15, color: '#0f172a' },
  error: { color: '#b91c1c', paddingHorizontal: 16, marginBottom: 8 },
  listPad: { paddingHorizontal: 16, paddingBottom: 24 },
  queueCard: {
    backgroundColor: '#E8EBEF',
    borderRadius: 10,
    paddingVertical: 14,
    paddingHorizontal: 12,
    marginBottom: 10,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#CBD5E1',
  },
  queueLine: { fontSize: 14, fontWeight: '600', color: '#334155' },

  detailScroll: { flex: 1, backgroundColor: SCREEN_BG },
  detailContent: { padding: 16, paddingBottom: 40 },

  hero: {
    borderRadius: 18,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
  },
  heroInterna: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
  },
  heroExterna: {
    backgroundColor: '#F5F3FF',
    borderColor: '#DDD6FE',
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  heroIconBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#fff',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  heroPill: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  heroPillInterna: { backgroundColor: '#CCFBF1' },
  heroPillExterna: { backgroundColor: '#EDE9FE' },
  heroPillTxt: { fontSize: 11, fontWeight: '800', letterSpacing: 0.6 },
  heroPillTxtInterna: { color: '#0F766E' },
  heroPillTxtExterna: { color: '#5B21B6' },
  heroTitle: { fontSize: 22, fontWeight: '800', color: '#0F172A', marginBottom: 6 },
  heroSubtitle: { fontSize: 13, lineHeight: 19, color: '#475569' },

  infoCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
    marginBottom: 12,
  },
  infoCardLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
  },
  infoCardCode: {
    marginTop: 4,
    fontSize: 20,
    fontWeight: '800',
    color: HEADER_BLUE,
    letterSpacing: 0.3,
  },
  infoChipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  infoChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#F8FAFC',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 10,
    paddingVertical: 6,
    maxWidth: '100%',
  },
  infoChipTxt: { fontSize: 12, fontWeight: '600', color: '#334155', maxWidth: 140 },

  noticeBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: '#E0F2FE',
    borderRadius: 14,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#7DD3FC',
  },
  noticeIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  noticeTitle: { fontSize: 13, fontWeight: '800', color: '#075985', marginBottom: 2 },
  noticeTxt: { fontSize: 12, color: '#0369A1', lineHeight: 17 },

  sectionCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
    marginBottom: 12,
  },
  sectionCardMuted: {
    backgroundColor: '#F8FAFC',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 12,
    paddingBottom: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E2E8F0',
  },
  sectionHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  stepBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: HEADER_BLUE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBadgeTxt: { color: '#fff', fontSize: 12, fontWeight: '800' },
  sectionIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#F0FDFA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: { flexShrink: 1, fontSize: 15, fontWeight: '800', color: '#0F172A' },
  sectionPill: {
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  sectionPillRequired: { backgroundColor: '#FEF3C7' },
  sectionPillOptional: { backgroundColor: '#E2E8F0' },
  sectionPillTxt: { fontSize: 10, fontWeight: '800', letterSpacing: 0.2 },
  sectionPillTxtRequired: { color: '#B45309' },
  sectionPillTxtOptional: { color: '#475569' },

  toggleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 10,
  },
  toggleCardOn: {
    backgroundColor: '#F0FDFA',
    borderColor: '#99F6E4',
  },
  toggleLabel: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: '#334155',
  },
  aguaSwitchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  aguaSwitchTxt: { fontSize: 13, fontWeight: '700', color: '#94A3B8' },
  aguaSwitchTxtActive: { color: TEAL },
  segmentHint: { fontSize: 12, color: '#64748B', lineHeight: 17, marginBottom: 8 },
  aguaOmitidaHint: {
    fontSize: 12,
    color: '#94A3B8',
    lineHeight: 17,
    marginTop: 2,
  },

  dualFooter: {
    marginTop: 10,
    marginBottom: 8,
    flexDirection: 'row',
    gap: 8,
  },
  dualFooterLeft: {
    flex: 1,
    minHeight: 52,
    borderRadius: 12,
    backgroundColor: HEADER_BLUE,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  dualFooterLeftTxt: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 11,
    letterSpacing: 0.2,
    textAlign: 'center',
    flexShrink: 1,
  },
  dualFooterRight: {
    flex: 1,
    minHeight: 52,
    borderRadius: 12,
    backgroundColor: TEAL,
    paddingHorizontal: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dualFooterRightTxt: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 11,
    letterSpacing: 0.2,
    textAlign: 'center',
  },

  primarySubmit: {
    marginTop: 8,
    backgroundColor: TEAL,
    borderRadius: 14,
    minHeight: 52,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: '#0F766E',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.22,
    shadowRadius: 8,
    elevation: 4,
  },
  primarySubmitTxt: { color: '#fff', fontWeight: '800', fontSize: 14, letterSpacing: 0.4 },

  tealBtn: {
    backgroundColor: TEAL,
    borderRadius: 4,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 16,
  },
  tealBtnTxt: { color: '#fff', fontWeight: '800', fontSize: 13 },
  segmentCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
    marginTop: 16,
  },
  segmentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
    paddingBottom: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#CBD5E1',
  },
  iconPairRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  segmentTitle: { fontSize: 16, fontWeight: '800', color: '#0f172a' },
  segmentCardCollapsed: {
    backgroundColor: '#F8FAFC',
  },
  segmentHeaderNoBorder: {
    borderBottomWidth: 0,
    marginBottom: 8,
    paddingBottom: 0,
  },
  aguaToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 8,
  },
  aguaToggleLabel: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: '#334155',
  },
  segmentDivider: {
    height: 8,
    backgroundColor: '#E2E8F0',
    marginTop: 16,
    marginHorizontal: -18,
  },
  bgBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#e0f2fe',
    borderRadius: 8,
    padding: 10,
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#7dd3fc',
  },
  bgBannerTxt: { flex: 1, fontSize: 12, color: '#0369a1', lineHeight: 16 },
  externoBanner: {
    flexDirection: 'row',
    gap: 10,
    backgroundColor: '#f5f3ff',
    borderRadius: 10,
    padding: 12,
    marginBottom: 4,
    borderWidth: 1,
    borderColor: '#ddd6fe',
  },
  externoBannerTitle: { fontSize: 14, fontWeight: '800', color: '#5b21b6', marginBottom: 4 },
  externoBannerTxt: { fontSize: 12, color: '#6d28d9', lineHeight: 17 },
  detailSection: { fontSize: 17, fontWeight: '800', color: TEAL, marginBottom: 14 },
  kv: {
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#CBD5E1',
  },
  kvLabel: { fontSize: 13, color: '#64748B', marginBottom: 4 },
  kvValue: { fontSize: 15, fontWeight: '600', color: '#111' },

  fotoScreen: { flex: 1, backgroundColor: SCREEN_BG, paddingHorizontal: 20, paddingTop: 24 },
  fotoInput: {
    fontSize: 16,
    color: '#111',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#94A3B8',
  },
  buscarGray: {
    alignSelf: 'flex-end',
    marginTop: 14,
    backgroundColor: '#D1D5DB',
    paddingVertical: 10,
    paddingHorizontal: 22,
    borderRadius: 4,
  },
  buscarGrayTxt: { fontWeight: '800', fontSize: 13, color: '#111' },

  compScreen: { flex: 1, backgroundColor: SCREEN_BG, padding: 20 },
  compScroll: { flex: 1, backgroundColor: SCREEN_BG },
  compContent: { padding: 18, paddingBottom: 32 },
  compTitle: { fontSize: 18, fontWeight: '800', color: '#111', marginBottom: 8 },
  compSub: { fontSize: 14, color: '#475569', lineHeight: 20, marginBottom: 16 },
  compHead: { fontSize: 20, fontWeight: '800', color: HEADER_BLUE, marginBottom: 8 },
  compLead: { fontSize: 14, color: '#475569', lineHeight: 20, marginBottom: 18 },
  compCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 10,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#E2E8F0',
  },
  compCardTxt: { fontSize: 15, fontWeight: '600', color: '#0f172a' },
});
