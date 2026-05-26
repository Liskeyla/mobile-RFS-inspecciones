import Ionicons from '@expo/vector-icons/Ionicons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useCallback, useState } from 'react';
import {
  Alert,
  ImageBackground,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../auth/AuthContext';
import { resolveDemoProfile } from '../auth/webProfileStorage';
import { SelectModal } from '../components/SelectModal';
import { capturePhoto } from '../services/mediaCapture';
import { RootStackParamList } from '../navigation/AppNavigator';

type Props = NativeStackScreenProps<RootStackParamList, 'AgregarDaño'>;

const BLUE = '#1B3F6B';
const RED = '#B91C1C';

const MOCK_TIPO_OPTS = ['Dent', 'Rayón', 'Corrosión'];
const MOCK_UBIC_OPTS = ['Panel derecho', 'Puerta', 'Techo'];
const MOCK_COMP_OPTS = ['Estructura', 'Refrigeración', 'Puertas'];
const MOCK_REP_OPTS = ['Soldadura', 'Sellado', 'Reposición'];

type SelectKey =
  | 'tipo'
  | 'ubicacion'
  | 'componente'
  | 'reparacion'
  | null;

export function AddDamageScreen({ navigation, route }: Props) {
  const { profile } = useAuth();
  const containerCode = route.params?.containerCode ?? '';
  const backupMode = route.params?.backupMode ?? 'inspeccion';
  const demoProfile =
    route.params?.demoProfile ?? resolveDemoProfile(profile) ?? undefined;

  const buildSummary = () => {
    const parts = [tipo, ubicacion, componente, reparacion].filter(Boolean);
    const dims = [
      largo ? `Largo ${largo}` : '',
      ancho ? `Ancho ${ancho}` : '',
      cantidad ? `Cant. ${cantidad}` : '',
    ].filter(Boolean);
    return [...parts, ...dims].join(' · ') || 'Daño registrado';
  };
  const [tipo, setTipo] = useState('');
  const [ubicacion, setUbicacion] = useState('');
  const [componente, setComponente] = useState('');
  const [reparacion, setReparacion] = useState('');
  const [largo, setLargo] = useState('');
  const [ancho, setAncho] = useState('');
  const [area, setArea] = useState('0');
  const [longitud, setLongitud] = useState('0');
  const [cantidad, setCantidad] = useState('');
  const [fotoUri, setFotoUri] = useState<string | undefined>(undefined);
  const [activeSelect, setActiveSelect] = useState<SelectKey>(null);

  const assignSelect = (key: SelectKey, value: string) => {
    switch (key) {
      case 'tipo':
        setTipo(value);
        break;
      case 'ubicacion':
        setUbicacion(value);
        break;
      case 'componente':
        setComponente(value);
        break;
      case 'reparacion':
        setReparacion(value);
        break;
      default:
        break;
    }
  };

  const optionsFor = (key: SelectKey): string[] => {
    switch (key) {
      case 'tipo':
        return MOCK_TIPO_OPTS;
      case 'reparacion':
        return MOCK_REP_OPTS;
      case 'ubicacion':
        return MOCK_UBIC_OPTS;
      case 'componente':
        return MOCK_COMP_OPTS;
      default:
        return [];
    }
  };

  const onTomarFoto = useCallback(async () => {
    const shot = await capturePhoto();
    if (shot?.uri) setFotoUri(shot.uri);
  }, []);

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <MaterialRow label="Tipo de Daño">
          <Pressable style={styles.rowRight} onPress={() => setActiveSelect('tipo')}>
            <Text style={tipo ? styles.rowValue : styles.rowPh}>
              {tipo || 'Digite una reparación'}
            </Text>
            <Ionicons name="chevron-forward" size={18} color="#64748B" />
          </Pressable>
        </MaterialRow>

        <MaterialRow label="Ubicación">
          <Pressable style={styles.rowRight} onPress={() => setActiveSelect('ubicacion')}>
            <Text style={ubicacion ? styles.rowValue : styles.rowPh}>
              {ubicacion || 'Digite una localización'}
            </Text>
            <Ionicons name="chevron-forward" size={18} color="#64748B" />
          </Pressable>
        </MaterialRow>

        <MaterialRow label="Componente">
          <Pressable style={styles.rowRight} onPress={() => setActiveSelect('componente')}>
            <Text style={componente ? styles.rowValue : styles.rowPh}>
              {componente || 'Digite un componente'}
            </Text>
            <Ionicons name="chevron-forward" size={18} color="#64748B" />
          </Pressable>
        </MaterialRow>

        <MaterialRow label="Reparación">
          <Pressable style={styles.rowRight} onPress={() => setActiveSelect('reparacion')}>
            <Text style={reparacion ? styles.rowValue : styles.rowPh}>
              {reparacion || 'Digite una reparación'}
            </Text>
            <Ionicons name="chevron-forward" size={18} color="#64748B" />
          </Pressable>
        </MaterialRow>

        <MaterialRow label="Largo">
          <TextInput
            placeholder="Ingrese el largo"
            placeholderTextColor="#94A3B8"
            value={largo}
            onChangeText={setLargo}
            keyboardType="decimal-pad"
            style={styles.inputUnderline}
          />
        </MaterialRow>

        <MaterialRow label="Ancho">
          <TextInput
            placeholder="Ingrese el ancho"
            placeholderTextColor="#94A3B8"
            value={ancho}
            onChangeText={setAncho}
            keyboardType="decimal-pad"
            style={styles.inputUnderline}
          />
        </MaterialRow>

        <MaterialRow label="Área">
          <TextInput
            value={area}
            onChangeText={setArea}
            keyboardType="decimal-pad"
            style={styles.inputUnderline}
          />
        </MaterialRow>

        <MaterialRow label="Longitud">
          <TextInput
            value={longitud}
            onChangeText={setLongitud}
            keyboardType="decimal-pad"
            style={styles.inputUnderline}
          />
        </MaterialRow>

        <MaterialRow label="Cantidad">
          <TextInput
            placeholder="Ingrese la Cantidad"
            placeholderTextColor="#94A3B8"
            value={cantidad}
            onChangeText={setCantidad}
            keyboardType="decimal-pad"
            style={styles.inputUnderline}
          />
        </MaterialRow>

        <Text style={styles.photoSectionTitle}>Fotografía</Text>
        <View style={styles.photoRow}>
          <View style={styles.thumbWrap}>
            {fotoUri ? (
              <>
                <ImageBackground
                  source={{ uri: fotoUri }}
                  style={styles.thumb}
                  imageStyle={{ borderRadius: 10 }}
                  resizeMode="cover"
                />
                <Pressable
                  style={styles.delPhoto}
                  onPress={() => setFotoUri(undefined)}
                  hitSlop={10}
                >
                  <Ionicons name="trash" size={14} color="#fff" />
                </Pressable>
              </>
            ) : (
              <View style={[styles.thumb, styles.thumbPlaceholder]}>
                <Ionicons name="cube-outline" size={36} color="#94A3B8" />
              </View>
            )}
          </View>
          <Pressable style={styles.tomarFoto} onPress={() => void onTomarFoto()}>
            <Text style={styles.tomarFotoText}>Tomar foto</Text>
          </Pressable>
        </View>

        <View style={styles.footer}>
          <Pressable
            style={[styles.confirmBtn, styles.flex]}
            onPress={() => {
              if (!containerCode.trim()) {
                Alert.alert('Falta contenedor', 'No hay código de contenedor para asociar el daño.');
                return;
              }
              if (!tipo.trim() || !ubicacion.trim() || !componente.trim() || !reparacion.trim()) {
                Alert.alert(
                  'Datos incompletos',
                  'Complete tipo de daño, ubicación, componente y reparación antes de confirmar.',
                );
                return;
              }
              const summary = buildSummary();
              navigation.navigate({
                name: 'Inspeccion',
                merge: true,
                params: {
                  containerCode,
                  backupMode,
                  demoProfile,
                  appendedDamage: {
                    id: `dmg-${Date.now()}`,
                    summary,
                    photoUri: fotoUri,
                  },
                },
              });
            }}
          >
            <Text style={styles.confirmTxt}>Confirmar</Text>
          </Pressable>
          <Pressable style={[styles.cancelBtn, styles.flex]} onPress={() => navigation.goBack()}>
            <Text style={styles.cancelTxt}>Cancelar</Text>
          </Pressable>
        </View>
      </ScrollView>

      <SelectModal
        visible={activeSelect !== null}
        title={
          activeSelect === 'tipo'
            ? 'Tipo de Daño'
            : activeSelect === 'ubicacion'
              ? 'Ubicación'
              : activeSelect === 'componente'
                ? 'Componente'
                : activeSelect === 'reparacion'
                  ? 'Reparación'
                  : undefined
        }
        options={optionsFor(activeSelect)}
        onClose={() => setActiveSelect(null)}
        onSelect={(val) => {
          if (activeSelect) assignSelect(activeSelect, val);
        }}
      />
    </SafeAreaView>
  );
}

function MaterialRow({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.matRow}>
      <Text style={styles.matLabel}>{label}</Text>
      <View style={styles.matValue}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#fff' },
  scroll: { paddingHorizontal: 18, paddingBottom: 28, paddingTop: 8 },
  matRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#CBD5E1',
    gap: 12,
  },
  matLabel: {
    flex: 0.38,
    fontSize: 14,
    color: '#111',
    fontWeight: '600',
  },
  matValue: {
    flex: 1,
    justifyContent: 'center',
    minHeight: 28,
  },
  rowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
    flex: 1,
  },
  rowPh: { fontSize: 14, color: '#94A3B8', textAlign: 'right', flex: 1 },
  rowValue: { fontSize: 14, color: '#111', textAlign: 'right', flex: 1 },
  inputUnderline: {
    flex: 1,
    fontSize: 14,
    color: '#111',
    paddingVertical: 4,
    textAlign: 'right',
  },
  photoSectionTitle: { marginTop: 22, marginBottom: 12, fontSize: 15, fontWeight: '700', color: '#111' },
  photoRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  thumbWrap: { position: 'relative' },
  thumb: {
    width: 108,
    height: 108,
    borderRadius: 10,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbPlaceholder: { backgroundColor: '#EEF2F6', borderWidth: 1, borderColor: '#E2E8F0' },
  delPhoto: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: RED,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#fff',
  },
  tomarFoto: {
    flex: 1,
    backgroundColor: BLUE,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tomarFotoText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  footer: { flexDirection: 'row', gap: 12, marginTop: 28 },
  flex: { flex: 1 },
  confirmBtn: {
    backgroundColor: BLUE,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  confirmTxt: { color: '#fff', fontWeight: '700', fontSize: 15 },
  cancelBtn: {
    backgroundColor: RED,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  cancelTxt: { color: '#fff', fontWeight: '700', fontSize: 15 },
});
