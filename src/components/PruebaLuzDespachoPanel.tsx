import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useI18n } from '../i18n/I18nContext';
import {
  despachoPuedeContinuar,
  fetchPruebaLuzEstadoDespacho,
  solicitarRevisionPruebaLuz,
  type PruebaLuzEstadoDespacho,
} from '../services/pruebaLuzDespachoService';

const TEAL = '#0D9488';

type Props = {
  contenedor: string;
  naviera: string;
  tipoContenedor: string;
  usuarioRegistro: string;
  producto: string;
  booking?: string;
  esReefer: boolean;
};

function formatFecha(iso: string) {
  try {
    return new Date(iso).toLocaleString('es-EC', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export function PruebaLuzDespachoPanel({
  contenedor,
  naviera: _naviera,
  tipoContenedor: _tipoContenedor,
  usuarioRegistro,
  producto,
  booking,
  esReefer,
}: Props) {
  const { t } = useI18n();
  const [estado, setEstado] = useState<PruebaLuzEstadoDespacho | null>(null);
  const [loading, setLoading] = useState(true);
  const [enviando, setEnviando] = useState(false);

  const cargarEstado = useCallback(async () => {
    setLoading(true);
    const data = await fetchPruebaLuzEstadoDespacho({
      contenedor,
      producto,
      booking,
      esReefer,
    });
    setEstado(data);
    setLoading(false);
  }, [contenedor, producto, booking, esReefer]);

  useEffect(() => {
    void cargarEstado();
  }, [cargarEstado]);

  if (loading) {
    return (
      <View style={styles.loadingWrap}>
        <ActivityIndicator color={TEAL} />
        <Text style={styles.loadingText}>{t('despacho.pruebaLuz.cargandoEstado')}</Text>
      </View>
    );
  }

  if (!estado) {
    return (
      <View style={[styles.card, styles.cardSinConexion]}>
        <Text style={styles.sectionTitle}>{t('despacho.pruebaLuz.titulo')}</Text>
        <View style={styles.badgeSinConexion}>
          <View style={styles.badgeSinConexionIconWrap}>
            <Ionicons name="cloud-offline-outline" size={32} color="#64748B" />
          </View>
          <View style={styles.badgeSinConexionContent}>
            <Text style={styles.badgeSinConexionTitle}>{t('despacho.pruebaLuz.estado.sinConexion')}</Text>
            <Text style={styles.badgeSinConexionHint}>{t('despacho.pruebaLuz.sinConexion')}</Text>
          </View>
        </View>
      </View>
    );
  }

  if (!estado.requierePruebaLuz) {
    return (
      <View style={[styles.card, styles.cardNoRequerida]}>
        <Text style={styles.sectionTitle}>{t('despacho.pruebaLuz.titulo')}</Text>
        {producto ? (
          <Text style={styles.meta}>
            {t('despacho.pruebaLuz.producto')}: <Text style={styles.metaStrong}>{producto}</Text>
          </Text>
        ) : null}
        <View style={styles.badgeNoRequerida}>
          <View style={styles.badgeNoRequeridaIconWrap}>
            <Ionicons name="remove-circle-outline" size={32} color="#64748B" />
          </View>
          <View style={styles.badgeNoRequeridaContent}>
            <Text style={styles.badgeNoRequeridaTitle}>{t('despacho.pruebaLuz.estado.noRequerida')}</Text>
            <Text style={styles.badgeNoRequeridaHint}>{t('despacho.pruebaLuz.noRequerida')}</Text>
          </View>
        </View>
      </View>
    );
  }

  const onRevalidar = async () => {
    setEnviando(true);
    try {
      await cargarEstado();
    } finally {
      setEnviando(false);
    }
  };

  const onSolicitarRevision = async () => {
    const result = await solicitarRevisionPruebaLuz(contenedor, usuarioRegistro);
    Alert.alert(result.ok ? t('despacho.pruebaLuz.revisionTitulo') : 'Error', result.message);
    if (result.ok) await cargarEstado();
  };

  const renderEstadoBadge = () => {
    let label = t('despacho.pruebaLuz.estado.sinPrueba');
    switch (estado.estado) {
      case 'APROBADO':
        label = t('despacho.pruebaLuz.estado.aprobado');
        break;
      case 'PENDIENTE':
        label = t('despacho.pruebaLuz.estado.pendiente');
        break;
      case 'RECHAZADO':
        label = t('despacho.pruebaLuz.estado.rechazado');
        break;
    }

    if (estado.estado === 'APROBADO') {
      const aprobacion = estado.historico.find((h) => h.status === 'APROBADO');
      return (
        <View style={styles.badgeAprobado}>
          <View style={styles.badgeAprobadoIconWrap}>
            <Ionicons name="checkmark-circle" size={32} color="#059669" />
          </View>
          <View style={styles.badgeAprobadoContent}>
            <Text style={styles.badgeAprobadoTitle}>{label}</Text>
            <Text style={styles.badgeAprobadoHint}>{t('despacho.pruebaLuz.aprobadoHint')}</Text>
            {aprobacion ? (
              <Text style={styles.badgeAprobadoMeta}>
                {formatFecha(aprobacion.fechaRegistro)} · {aprobacion.usuarioRegistro}
              </Text>
            ) : null}
          </View>
        </View>
      );
    }

    if (estado.estado === 'SIN_PRUEBA') {
      return (
        <View style={styles.badgeSinPrueba}>
          <View style={styles.badgeSinPruebaIconWrap}>
            <Ionicons name="alert-circle-outline" size={32} color="#D97706" />
          </View>
          <View style={styles.badgeSinPruebaContent}>
            <Text style={styles.badgeSinPruebaTitle}>{label}</Text>
            <Text style={styles.badgeSinPruebaHint}>{t('despacho.pruebaLuz.sinPruebaInstruccion')}</Text>
          </View>
        </View>
      );
    }

    if (estado.estado === 'PENDIENTE') {
      const pendiente = estado.historico.find((h) => h.status === 'PENDIENTE');
      return (
        <View style={styles.badgePendiente}>
          <View style={styles.badgePendienteIconWrap}>
            <Ionicons name="time-outline" size={32} color="#2563EB" />
          </View>
          <View style={styles.badgePendienteContent}>
            <Text style={styles.badgePendienteTitle}>{label}</Text>
            <Text style={styles.badgePendienteHint}>{t('despacho.pruebaLuz.pendienteHint')}</Text>
            {pendiente ? (
              <Text style={styles.badgePendienteMeta}>
                {formatFecha(pendiente.fechaRegistro)} · {pendiente.usuarioRegistro}
              </Text>
            ) : null}
            {estado.revisionSolicitada ? (
              <Text style={styles.badgePendienteRevision}>{t('despacho.pruebaLuz.revisionEnviada')}</Text>
            ) : null}
          </View>
        </View>
      );
    }

    if (estado.estado === 'RECHAZADO') {
      return (
        <View style={styles.badgeRechazado}>
          <View style={styles.badgeRechazadoIconWrap}>
            <Ionicons name="close-circle-outline" size={32} color="#DC2626" />
          </View>
          <View style={styles.badgeRechazadoContent}>
            <Text style={styles.badgeRechazadoTitle}>{label}</Text>
            <Text style={styles.badgeRechazadoHint}>{t('despacho.pruebaLuz.rechazadoHint')}</Text>
            {estado.rechazo ? (
              <Text style={styles.badgeRechazadoMeta}>
                {formatFecha(estado.rechazo.fecha)} · {estado.rechazo.usuario}
              </Text>
            ) : null}
          </View>
        </View>
      );
    }

    return null;
  };

  const cardStyle = (() => {
    switch (estado.estado) {
      case 'APROBADO':
        return [styles.card, styles.cardAprobado];
      case 'SIN_PRUEBA':
        return [styles.card, styles.cardSinPrueba];
      case 'PENDIENTE':
        return [styles.card, styles.cardPendiente];
      case 'RECHAZADO':
        return [styles.card, styles.cardRechazado];
      default:
        return styles.card;
    }
  })();

  return (
    <View style={cardStyle}>
      <Text style={styles.sectionTitle}>{t('despacho.pruebaLuz.titulo')}</Text>
      {producto ? (
        <Text style={styles.meta}>
          {t('despacho.pruebaLuz.producto')}: <Text style={styles.metaStrong}>{producto}</Text>
        </Text>
      ) : null}
      {booking ? (
        <Text style={styles.meta}>
          Booking: <Text style={styles.metaStrong}>{booking}</Text>
        </Text>
      ) : null}

      {renderEstadoBadge()}

      {estado.estado === 'RECHAZADO' && estado.rechazo ? (
        <View style={styles.rechazoBox}>
          <Text style={styles.rechazoTitle}>{t('despacho.pruebaLuz.rechazoInfo')}</Text>
          <Text style={styles.rechazoLine}>
            {t('despacho.pruebaLuz.rechazoMotivo')}: {estado.rechazo.motivo}
          </Text>
        </View>
      ) : null}

      {estado.historico.length > 0 ? (
        <View style={styles.historicoBox}>
          <Text style={styles.historicoTitle}>{t('despacho.pruebaLuz.historico')}</Text>
          {estado.historico.slice(0, 5).map((h) => (
            <Text key={h.id} style={styles.historicoLine}>
              #{h.intentoNumero} · {h.status} · {formatFecha(h.fechaRegistro)} · {h.usuarioRegistro}
            </Text>
          ))}
        </View>
      ) : null}

      {estado.estado !== 'APROBADO' ? (
        <View style={styles.actionsRow}>
          {estado.estado === 'PENDIENTE' ? (
            <Pressable style={styles.actionBtn} onPress={() => void onSolicitarRevision()}>
              <Ionicons name="notifications-outline" size={16} color="#fff" />
              <Text style={styles.actionBtnText}>{t('despacho.pruebaLuz.solicitarRevision')}</Text>
            </Pressable>
          ) : null}
          <Pressable
            style={[styles.actionBtn, styles.actionBtnOutline, enviando && styles.enviarBtnDisabled]}
            disabled={enviando}
            onPress={() => void onRevalidar()}
          >
            <Ionicons name="refresh-outline" size={16} color={TEAL} />
            <Text style={[styles.actionBtnText, styles.actionBtnTextOutline]}>
              {t('despacho.pruebaLuz.revalidar')}
            </Text>
          </Pressable>
        </View>
      ) : null}

      {!despachoPuedeContinuar(estado) ? (
        <View style={styles.blockHintBox}>
          <Ionicons name="lock-closed-outline" size={16} color="#64748B" />
          <Text style={styles.blockHint}>{t('despacho.pruebaLuz.bloqueoDespacho')}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginTop: 8,
    marginBottom: 12,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
  },
  cardAprobado: {
    backgroundColor: '#F0FDF4',
    borderColor: '#86EFAC',
    shadowColor: '#059669',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.14,
    shadowRadius: 10,
    elevation: 4,
  },
  cardSinPrueba: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FCD34D',
    shadowColor: '#D97706',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  cardPendiente: {
    backgroundColor: '#EFF6FF',
    borderColor: '#93C5FD',
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  cardRechazado: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FCA5A5',
    shadowColor: '#DC2626',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  cardNoRequerida: {
    backgroundColor: '#F8FAFC',
    borderColor: '#CBD5E1',
    shadowColor: '#64748B',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  cardSinConexion: {
    backgroundColor: '#F1F5F9',
    borderColor: '#CBD5E1',
    shadowColor: '#64748B',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 6,
  },
  hint: { fontSize: 12, color: '#64748B', marginBottom: 8, lineHeight: 18 },
  hintMuted: { fontSize: 12, color: '#94A3B8' },
  meta: { fontSize: 12, color: '#475569', marginBottom: 4 },
  metaStrong: { fontWeight: '700', color: '#0F172A' },
  loadingWrap: { paddingVertical: 16, alignItems: 'center', gap: 8 },
  loadingText: { fontSize: 12, color: '#64748B' },
  badgeAprobado: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginVertical: 8,
    padding: 14,
    borderRadius: 10,
    backgroundColor: '#DCFCE7',
    borderWidth: 1,
    borderColor: '#4ADE80',
    shadowColor: '#059669',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 2,
  },
  badgeAprobadoIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#ECFDF5',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#86EFAC',
  },
  badgeAprobadoContent: { flex: 1 },
  badgeAprobadoTitle: { fontSize: 14, fontWeight: '800', color: '#065F46', marginBottom: 2 },
  badgeAprobadoHint: { fontSize: 12, color: '#047857', lineHeight: 17 },
  badgeAprobadoMeta: { fontSize: 11, color: '#059669', marginTop: 4, fontWeight: '600' },
  badgeSinPrueba: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginVertical: 8,
    padding: 14,
    borderRadius: 10,
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FBBF24',
    shadowColor: '#D97706',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  badgeSinPruebaIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFFBEB',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#FCD34D',
  },
  badgeSinPruebaContent: { flex: 1 },
  badgeSinPruebaTitle: { fontSize: 14, fontWeight: '800', color: '#92400E', marginBottom: 4 },
  badgeSinPruebaHint: { fontSize: 12, color: '#B45309', lineHeight: 18 },
  badgePendiente: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginVertical: 8,
    padding: 14,
    borderRadius: 10,
    backgroundColor: '#DBEAFE',
    borderWidth: 1,
    borderColor: '#60A5FA',
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  badgePendienteIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#93C5FD',
  },
  badgePendienteContent: { flex: 1 },
  badgePendienteTitle: { fontSize: 14, fontWeight: '800', color: '#1E40AF', marginBottom: 4 },
  badgePendienteHint: { fontSize: 12, color: '#1D4ED8', lineHeight: 18 },
  badgePendienteMeta: { fontSize: 11, color: '#2563EB', marginTop: 4, fontWeight: '600' },
  badgePendienteRevision: { fontSize: 11, color: '#1D4ED8', marginTop: 4, fontWeight: '700' },
  badgeRechazado: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginVertical: 8,
    padding: 14,
    borderRadius: 10,
    backgroundColor: '#FEE2E2',
    borderWidth: 1,
    borderColor: '#F87171',
    shadowColor: '#DC2626',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  badgeRechazadoIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FEF2F2',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#FCA5A5',
  },
  badgeRechazadoContent: { flex: 1 },
  badgeRechazadoTitle: { fontSize: 14, fontWeight: '800', color: '#991B1B', marginBottom: 4 },
  badgeRechazadoHint: { fontSize: 12, color: '#B91C1C', lineHeight: 18 },
  badgeRechazadoMeta: { fontSize: 11, color: '#DC2626', marginTop: 4, fontWeight: '600' },
  badgeNoRequerida: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginVertical: 8,
    padding: 14,
    borderRadius: 10,
    backgroundColor: '#E2E8F0',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    shadowColor: '#64748B',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  badgeNoRequeridaIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  badgeNoRequeridaContent: { flex: 1 },
  badgeNoRequeridaTitle: { fontSize: 14, fontWeight: '800', color: '#334155', marginBottom: 4 },
  badgeNoRequeridaHint: { fontSize: 12, color: '#475569', lineHeight: 18 },
  badgeSinConexion: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginVertical: 8,
    padding: 14,
    borderRadius: 10,
    backgroundColor: '#E2E8F0',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  badgeSinConexionIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  badgeSinConexionContent: { flex: 1 },
  badgeSinConexionTitle: { fontSize: 14, fontWeight: '800', color: '#334155', marginBottom: 4 },
  badgeSinConexionHint: { fontSize: 12, color: '#64748B', lineHeight: 18 },
  rechazoBox: {
    backgroundColor: '#FFF1F2',
    borderRadius: 8,
    padding: 10,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#FECDD3',
  },
  rechazoTitle: { fontSize: 12, fontWeight: '700', color: '#9F1239', marginBottom: 4 },
  rechazoLine: { fontSize: 11, color: '#BE123C', marginBottom: 2, lineHeight: 16 },
  historicoBox: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 10,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  historicoTitle: { fontSize: 12, fontWeight: '700', color: '#334155', marginBottom: 4 },
  historicoLine: { fontSize: 10, color: '#64748B', marginBottom: 2 },
  actionsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: TEAL,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  actionBtnOutline: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: TEAL,
  },
  actionBtnText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  actionBtnTextOutline: { color: TEAL },
  revisionOk: { fontSize: 11, color: '#64748B', alignSelf: 'center' },
  enviarBtnDisabled: { opacity: 0.6 },
  blockHint: {
    flex: 1,
    fontSize: 12,
    color: '#64748B',
    fontWeight: '600',
    lineHeight: 18,
  },
  blockHintBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginTop: 8,
    padding: 10,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
});
