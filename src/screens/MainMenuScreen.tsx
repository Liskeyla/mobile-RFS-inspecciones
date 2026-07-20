import { CommonActions } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useLayoutEffect } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useAuth } from '../auth/AuthContext';
import { resolveDemoProfile } from '../auth/webProfileStorage';
import { useI18n } from '../i18n/I18nContext';
import type { ReeferBackupMode, RootStackParamList } from '../navigation/AppNavigator';

type Props = NativeStackScreenProps<RootStackParamList, 'MenuPrincipal'>;

type MenuTileSpec = {
  /** Clave i18n para mostrar el texto del mosaico. */
  labelKey: string;
  color: string;
  icon: keyof typeof Ionicons.glyphMap;
  /** Icono secundario (p. ej. agua+luz en pruebas interna/externa). */
  iconSecondary?: keyof typeof Ionicons.glyphMap;
  backupMode?: ReeferBackupMode;
  /** Sala PTI Reefer — solo RFS 1 (RFS 3 no ve este mosaico). */
  hubReeferPti?: true;
  /** Visible únicamente en perfil RFS 3 (Dry). */
  rfs3Only?: true;
  /** Flujos con UI propia (no lista estándar de inspección). */
  moduleFlow?: 'pruebaLuz' | 'pruebaAgua' | 'fotoServicios' | 'serviciosComplementarios';
  /** Cola de despacho: booking (evacuación) o contenedores directos. */
  dispatchFlow?: 'booking' | 'containers';
};

const TILES: MenuTileSpec[] = [
  { labelKey: 'menu.tile.inspeccionesPendientes', color: '#1B3F6B', icon: 'warning-outline', backupMode: 'inspeccion' },
  { labelKey: 'menu.tile.registrarInspeccion', color: '#1B3F6B', icon: 'bus-outline', backupMode: 'inspeccion' },
  {
    labelKey: 'menu.tile.registrarDespacho',
    color: '#2A6F7F',
    icon: 'clipboard-outline',
    backupMode: 'despacho',
    dispatchFlow: 'booking',
  },
  {
    labelKey: 'menu.tile.registrarPreDespacho',
    color: '#2A6F7F',
    icon: 'list-outline',
    backupMode: 'despacho',
    dispatchFlow: 'booking',
  },
  { labelKey: 'menu.tile.registrarReposicion', color: '#5B4D8F', icon: 'car-outline', backupMode: 'inspeccion' },
  {
    labelKey: 'menu.tile.registrarEvacuacion',
    color: '#2A6F7F',
    icon: 'car-outline',
    backupMode: 'despacho',
    dispatchFlow: 'booking',
  },
  {
    labelKey: 'menu.tile.pruebaLuz',
    color: '#5B4D8F',
    icon: 'bulb-outline',
    iconSecondary: 'water-outline',
    moduleFlow: 'pruebaLuz',
  },
  {
    labelKey: 'menu.tile.pruebaAgua',
    color: '#5B4D8F',
    icon: 'water-outline',
    iconSecondary: 'bulb-outline',
    moduleFlow: 'pruebaAgua',
    rfs3Only: true,
  },
  { labelKey: 'menu.tile.moduloReefer', color: '#5B4D8F', icon: 'cog-outline', hubReeferPti: true },
  { labelKey: 'menu.tile.fotografia', color: '#5B4D8F', icon: 'camera-outline', moduleFlow: 'fotoServicios' },
  { labelKey: 'menu.tile.serviciosComplementarios', color: '#5B4D8F', icon: 'add-circle-outline', moduleFlow: 'serviciosComplementarios' },
];

export function MainMenuScreen({ navigation }: Props) {
  const { signOut, profile } = useAuth();
  const { t, lang } = useI18n();
  const { width } = useWindowDimensions();
  const gutter = 14;
  const maxContent = Math.min(width - gutter * 2, 430);
  const tileGap = 10;

  const resolvedProfile = resolveDemoProfile(profile);

  const visibleTiles = TILES.filter((tile) => {
    if (tile.hubReeferPti && resolvedProfile === 'rfs3') return false;
    if (tile.rfs3Only && resolvedProfile !== 'rfs3') return false;
    return true;
  });

  useLayoutEffect(() => {
    if (!resolvedProfile) {
      navigation.setOptions({ title: t('menu.titleFallback') });
      return;
    }
    const mode = resolvedProfile === 'rfs3' ? 'Dry' : 'Reefer';
    const label = resolvedProfile === 'rfs3' ? 'RFS 3' : 'RFS 1';
    navigation.setOptions({ title: t('menu.title', { label, mode }) });
  }, [navigation, resolvedProfile, t, lang]);

  const onTilePress = (tile: MenuTileSpec) => {
    if (tile.hubReeferPti) {
      navigation.navigate('ModuloReefer');
      return;
    }
    if (tile.moduleFlow === 'pruebaLuz') {
      navigation.navigate('ColaOperativosLuz');
      return;
    }
    if (tile.moduleFlow === 'pruebaAgua') {
      navigation.navigate('ColaOperativosAgua');
      return;
    }
    if (tile.moduleFlow === 'fotoServicios') {
      navigation.navigate('FotoServiciosBuscar');
      return;
    }
    if (tile.moduleFlow === 'serviciosComplementarios') {
      navigation.navigate('ServiciosComplementarios');
      return;
    }
    if (tile.dispatchFlow === 'booking') {
      navigation.navigate('DespachoBookingCola');
      return;
    }
    if (tile.dispatchFlow === 'containers') {
      navigation.navigate('DespachoContenedorCola');
      return;
    }
    const mode = tile.backupMode ?? 'inspeccion';
    navigation.navigate('InspeccionesDry', { backupMode: mode, queueLabel: t(tile.labelKey) });
  };

  const onLogout = () => {
    signOut();
    navigation.dispatch(
      CommonActions.reset({
        index: 0,
        routes: [{ name: 'Login' }],
      }),
    );
  };

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={[styles.grid, { maxWidth: maxContent, gap: tileGap }]}>
          {visibleTiles.map((tile) => (
            <Pressable
              key={tile.labelKey}
              onPress={() => onTilePress(tile)}
              style={({ pressed }) => [
                styles.tile,
                {
                  backgroundColor: tile.color,
                  width: (maxContent - tileGap) / 2,
                  opacity: pressed ? 0.92 : 1,
                  transform: [{ scale: pressed ? 0.98 : 1 }],
                },
              ]}
            >
              <View style={styles.iconCircle}>
                {tile.iconSecondary ? (
                  <View style={styles.iconPair}>
                    <Ionicons name={tile.icon} size={20} color={tile.color} />
                    <Ionicons name={tile.iconSecondary} size={20} color={tile.color} />
                  </View>
                ) : (
                  <Ionicons name={tile.icon} size={26} color={tile.color} />
                )}
              </View>
              <Text style={styles.tileLabel}>{t(tile.labelKey)}</Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>

      <Pressable style={styles.logoutBar} onPress={onLogout}>
        <Ionicons name="log-out-outline" size={22} color="#475569" />
        <Text style={styles.logoutText}>{t('menu.logout')}</Text>
      </Pressable>
    </View>
  );
}

/** Used from navigator header options (see AppNavigator). */
export function MainMenuHeaderRight() {
  const { t } = useI18n();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginRight: 4 }}>
      <Pressable hitSlop={10} onPress={() => Alert.alert('RFS', t('menu.header.profileMsg'))}>
        <Ionicons name="person-outline" size={24} color="#1E293B" />
      </Pressable>
      <Pressable hitSlop={10} onPress={() => Alert.alert('RFS', t('menu.header.profileMsg'))}>
        <Ionicons name="refresh-outline" size={24} color="#1E293B" />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#fff' },
  scroll: {
    paddingTop: 8,
    paddingBottom: 16,
    alignItems: 'center',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    width: '100%',
  },
  tile: {
    borderRadius: 14,
    minHeight: 112,
    paddingVertical: 14,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.18,
    shadowRadius: 4,
    elevation: 5,
    marginBottom: 0,
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  iconPair: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  tileLabel: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
    lineHeight: 17,
  },
  logoutBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#E2E8F0',
    backgroundColor: '#FAFAFA',
  },
  logoutText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#475569',
  },
});
