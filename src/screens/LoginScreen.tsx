import { useFocusEffect } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useAuth } from '../auth/AuthContext';
import { DEMO_USERS } from '../auth/demoUsers';
import { useI18n } from '../i18n/I18nContext';
import { LANG_LABEL } from '../i18n/types';
import { RootStackParamList } from '../navigation/AppNavigator';

type Props = NativeStackScreenProps<RootStackParamList, 'Login'>;

const COLORS = {
  blue: '#1D4E89',
  blueDark: '#163D6B',
  link: '#2563EB',
  orange: '#F97316',
  text: '#1E293B',
  muted: '#64748B',
  border: '#E2E8F0',
  placeholder: '#94A3B8',
};

const RFS_LOGO = require('../../assets/logo-rfs.jpg');

function RfsLogoMark() {
  return (
    <Image
      source={RFS_LOGO}
      style={markStyles.logo}
      resizeMode="contain"
      accessibilityIgnoresInvertColors
      accessibilityLabel="Logo RFS"
    />
  );
}

export function LoginScreen({ navigation }: Props) {
  const { signIn, isAuthenticated } = useAuth();
  const { lang, setLang, t } = useI18n();
  const [usuario, setUsuario] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  /** Tras cerrar sesión (o sin sesión), dejar el formulario listo para un nuevo acceso. */
  useFocusEffect(
    useCallback(() => {
      if (!isAuthenticated) {
        setUsuario('');
        setPassword('');
        setShowPassword(false);
      }
    }, [isAuthenticated]),
  );

  /** Sesión persistida en web (sessionStorage): evita quedar en Login con perfil ya activo. */
  useEffect(() => {
    if (isAuthenticated) {
      navigation.replace('MenuPrincipal');
    }
  }, [isAuthenticated, navigation]);

  const onLogin = () => {
    const profileOk = signIn(usuario, password);
    if (!profileOk) {
      const cuentas = DEMO_USERS.map((d) =>
        t('login.errorAccountLine', { title: d.title }),
      ).join('\n');
      Alert.alert(
        t('login.errorTitle'),
        t('login.errorBody', { cuentas }),
      );
      return;
    }
    queueMicrotask(() => navigation.replace('MenuPrincipal'));
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.langBar} accessibilityRole="radiogroup">
            <Ionicons name="language-outline" size={16} color={COLORS.muted} />
            <Text style={styles.langBarLabel}>{t('login.langLabel')}</Text>
            <View style={styles.langSegment}>
              {(['es', 'en'] as const).map((code) => {
                const active = lang === code;
                return (
                  <Pressable
                    key={code}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: active }}
                    accessibilityLabel={t('login.langSwitch', { target: LANG_LABEL[code] })}
                    onPress={() => setLang(code)}
                    style={[styles.langSegmentBtn, active && styles.langSegmentBtnActive]}
                  >
                    <Text style={[styles.langSegmentTxt, active && styles.langSegmentTxtActive]}>
                      {code.toUpperCase()}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.brandBlock}>
            <RfsLogoMark />
            <Text style={styles.brandSub}>{t('login.brandSub')}</Text>
          </View>

          <Text style={styles.subWelcome}>{t('login.subWelcome')}</Text>
          <Text style={styles.welcome}>{t('login.welcome')}</Text>

          <View style={styles.field}>
            <Text style={styles.label}>
              {t('login.usuario')} <Text style={styles.star}>*</Text>
            </Text>
            <TextInput
              value={usuario}
              onChangeText={setUsuario}
              placeholder={t('login.usuario.placeholder')}
              placeholderTextColor={COLORS.placeholder}
              style={styles.input}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="default"
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>
              {t('login.contrasena')} <Text style={styles.star}>*</Text>
            </Text>
            <View style={styles.passwordWrap}>
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder={t('login.contrasena.placeholder')}
                placeholderTextColor={COLORS.placeholder}
                style={styles.passwordInput}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
              />
              <Pressable
                onPress={() => setShowPassword((v) => !v)}
                style={styles.eyeBtn}
                hitSlop={12}
              >
                <Ionicons
                  name={showPassword ? 'eye-outline' : 'eye-off-outline'}
                  size={22}
                  color={COLORS.muted}
                />
              </Pressable>
            </View>
          </View>

          <Pressable style={styles.linkRight} hitSlop={8}>
            <Text style={styles.linkText}>{t('login.noAccount')}</Text>
          </Pressable>

          <Pressable style={styles.primaryBtn} onPress={onLogin}>
            <Text style={styles.primaryBtnText}>{t('login.cta')}</Text>
          </Pressable>

          <Pressable style={styles.linkCenter} hitSlop={8}>
            <Text style={styles.linkText}>{t('login.forgot')}</Text>
          </Pressable>

          <Text style={styles.buildStamp} selectable>
            Demo Inspecciones RFS · build 2026-05-07-i18n
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const markStyles = StyleSheet.create({
  logo: {
    width: 220,
    height: 110,
    marginBottom: 8,
  },
});

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#fff' },
  flex: { flex: 1 },
  scroll: {
    paddingHorizontal: 28,
    paddingBottom: 32,
    paddingTop: 24,
    maxWidth: 480,
    width: '100%',
    alignSelf: 'center',
  },
  langBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    alignSelf: 'flex-end',
    marginTop: 4,
    marginBottom: 8,
  },
  langBarLabel: { fontSize: 12, color: COLORS.muted, fontWeight: '600' },
  langSegment: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 999,
    padding: 3,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  langSegmentBtn: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
  },
  langSegmentBtnActive: {
    backgroundColor: COLORS.blue,
    shadowColor: '#0F172A',
    shadowOpacity: 0.15,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
  },
  langSegmentTxt: { fontSize: 12, fontWeight: '700', color: COLORS.muted, letterSpacing: 0.4 },
  langSegmentTxtActive: { color: '#fff' },
  brandBlock: { alignItems: 'center', marginBottom: 28 },
  brandRfs: {
    fontSize: 36,
    fontWeight: '800',
    color: COLORS.blueDark,
    letterSpacing: 1,
  },
  brandSub: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.blueDark,
    letterSpacing: 0.8,
    marginTop: 2,
    textAlign: 'center',
  },
  subWelcome: {
    fontSize: 15,
    color: COLORS.muted,
    marginBottom: 8,
    lineHeight: 22,
  },
  welcome: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 12,
  },
  field: { marginBottom: 18 },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 8,
  },
  star: { color: '#DC2626' },
  input: {
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 10,
    minHeight: 48,
    paddingHorizontal: 14,
    fontSize: 15,
    color: COLORS.text,
    backgroundColor: '#fff',
  },
  passwordWrap: {
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    minHeight: 48,
  },
  passwordInput: {
    flex: 1,
    paddingHorizontal: 14,
    paddingVertical: Platform.OS === 'web' ? 10 : 12,
    fontSize: 15,
    color: COLORS.text,
  },
  eyeBtn: { paddingRight: 12, paddingVertical: 8 },
  linkRight: { alignSelf: 'flex-end', marginBottom: 20 },
  linkCenter: { alignSelf: 'center', marginTop: 22 },
  buildStamp: {
    marginTop: 24,
    fontSize: 11,
    color: '#94A3B8',
    textAlign: 'center',
    lineHeight: 16,
  },
  linkText: {
    color: COLORS.link,
    fontSize: 14,
    textDecorationLine: 'underline',
  },
  primaryBtn: {
    backgroundColor: COLORS.blue,
    borderRadius: 999,
    paddingVertical: 15,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
    elevation: 3,
  },
  primaryBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
});
