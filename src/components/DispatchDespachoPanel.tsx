import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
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
import Ionicons from '@expo/vector-icons/Ionicons';
import { useI18n } from '../i18n/I18nContext';
import {
  getGateInDamagesDisplay,
  getGateInServicesDisplay,
  getSeteoConfig,
} from '../services/dispatchService';
import type {
  GateInDamageDisplayLine,
  GateInServiceDisplayLine,
  SeteoMachineConfig,
} from '../types/dispatch';
import { SelectModal } from './SelectModal';
import { PLACEHOLDER_TIPO_REF, TIPO_REFRIGERADO_OPTS } from '../screens/picklists';

const TEAL = '#0D9488';

type Props = {
  containerCode: string;
  isReefer: boolean;
  producto: string;
  tipoRefrigerado: string;
  onTipoRefrigeradoChange: (v: string) => void;
  seteoStatus: 'EJECUTADO' | 'SIN_SETEO';
  onVerFotosSeteo?: () => void;
  /** Sellos y contenido intermedio (entre botones de seteo y daños Gate In). */
  sellosSlot?: ReactNode;
};

function CancelReasonModal({
  visible,
  title,
  question,
  onClose,
  onConfirm,
}: {
  visible: boolean;
  title: string;
  question?: string;
  onClose: () => void;
  onConfirm: (reason: string) => void;
}) {
  const { t } = useI18n();
  const [reason, setReason] = useState('');

  useEffect(() => {
    if (!visible) setReason('');
  }, [visible]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.modalBackdrop} onPress={onClose}>
        <Pressable style={styles.modalCard} onPress={(e) => e.stopPropagation()}>
          <Text style={styles.modalTitle}>{title}</Text>
          {question ? <Text style={styles.modalQuestion}>{question}</Text> : null}
          <Text style={styles.modalLabel}>{t('despacho.cancel.motivo')}</Text>
          <TextInput
            value={reason}
            onChangeText={setReason}
            style={styles.modalInput}
            multiline
            placeholder={t('despacho.cancel.motivoPlaceholder')}
            placeholderTextColor="#94A3B8"
          />
          <View style={styles.modalActions}>
            <Pressable style={styles.modalBtnNo} onPress={onClose}>
              <Text style={styles.modalBtnNoText}>{t('common.no')}</Text>
            </Pressable>
            <Pressable
              style={styles.modalBtnSi}
              onPress={() => {
                if (!reason.trim()) {
                  Alert.alert(t('despacho.cancel.motivoRequerido'));
                  return;
                }
                onConfirm(reason.trim());
              }}
            >
              <Text style={styles.modalBtnSiText}>{t('common.si')}</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function ServicePhotosModal({
  visible,
  title,
  uris,
  onClose,
}: {
  visible: boolean;
  title: string;
  uris: string[];
  onClose: () => void;
}) {
  const { t } = useI18n();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.modalBackdrop}>
        <View style={styles.modalCard}>
          <Text style={styles.modalTitle}>{title}</Text>
          {uris.length === 0 ? (
            <Text style={styles.muted}>{t('despacho.servicios.sinFotos')}</Text>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {uris.map((uri) => (
                <Image key={uri} source={{ uri }} style={styles.washThumb} />
              ))}
            </ScrollView>
          )}
          <Pressable style={styles.modalBtnSi} onPress={onClose}>
            <Text style={styles.modalBtnSiText}>{t('common.cerrar')}</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

export function DispatchDespachoPanel({
  containerCode,
  isReefer,
  producto,
  tipoRefrigerado,
  onTipoRefrigeradoChange,
  seteoStatus,
  onVerFotosSeteo,
  sellosSlot,
}: Props) {
  const { t } = useI18n();
  const [tipoPickerOpen, setTipoPickerOpen] = useState(false);
  const [seteo, setSeteo] = useState<SeteoMachineConfig | null>(null);
  const [filtrosCortinas, setFiltrosCortinas] = useState(false);
  const [gateInDamages, setGateInDamages] = useState<GateInDamageDisplayLine[]>([]);
  const [gateInServices, setGateInServices] = useState<GateInServiceDisplayLine[]>([]);
  const [cancelSeteoOpen, setCancelSeteoOpen] = useState(false);
  const [cancelDespachoOpen, setCancelDespachoOpen] = useState(false);
  const [servicePhotos, setServicePhotos] = useState<{ title: string; uris: string[] } | null>(
    null,
  );

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [cfg, dmg, svc] = await Promise.all([
        isReefer ? getSeteoConfig(containerCode) : Promise.resolve(null),
        getGateInDamagesDisplay(),
        getGateInServicesDisplay(containerCode),
      ]);
      if (cancelled) return;
      if (cfg) {
        setSeteo(cfg);
        setFiltrosCortinas(cfg.filtrosCortinas);
      }
      setGateInDamages(dmg);
      setGateInServices(svc);
    })();
    return () => {
      cancelled = true;
    };
  }, [containerCode, isReefer]);

  const showReeferMachine = isReefer;

  return (
    <View style={styles.wrap}>
      {showReeferMachine ? (
        <>
          <View style={styles.fieldRow}>
            <Text style={styles.fieldLabel}>{t('insp.field.tipoRef')}</Text>
            <Pressable style={styles.fieldValueRow} onPress={() => setTipoPickerOpen(true)}>
              <Text style={styles.fieldValue}>{tipoRefrigerado || PLACEHOLDER_TIPO_REF}</Text>
            </Pressable>
          </View>

          <Text style={styles.sectionTitle}>{t('despacho.configMaquina')}</Text>
          <View style={styles.fieldRow}>
            <Text style={styles.fieldLabel}>{t('despacho.tempC')}</Text>
            <Text style={styles.fieldValue}>{seteo?.temperaturaC ?? '—'}</Text>
          </View>
          <View style={styles.fieldRow}>
            <Text style={styles.fieldLabel}>{t('despacho.tempF')}</Text>
            <Text style={styles.fieldValue}>{seteo?.temperaturaF ?? '—'}</Text>
          </View>
          <View style={styles.fieldRow}>
            <Text style={styles.fieldLabel}>{t('despacho.o2')}</Text>
            <Text style={styles.fieldValue}>{seteo?.o2Setting ?? '—'}</Text>
          </View>
          <View style={styles.fieldRow}>
            <Text style={styles.fieldLabel}>{t('despacho.co2')}</Text>
            <Text style={styles.fieldValue}>{seteo?.co2Setting ?? '—'}</Text>
          </View>
          <View style={styles.fieldRow}>
            <Text style={styles.fieldLabel}>{t('despacho.nombreTecnico')}</Text>
            <Text style={styles.fieldValue}>{seteo?.nombreTecnico ?? '—'}</Text>
          </View>
          <View style={styles.fieldRow}>
            <Text style={styles.fieldLabel}>{t('despacho.filtrosCortinas')}</Text>
            <View style={styles.switchRow}>
              <Text style={styles.switchTxt}>{t('common.no')}</Text>
              <Switch value={filtrosCortinas} onValueChange={setFiltrosCortinas} />
              <Text style={styles.switchTxt}>{t('common.si')}</Text>
            </View>
          </View>
          <View style={styles.fieldRow}>
            <Text style={styles.fieldLabel}>{t('insp.field.producto')}</Text>
            <Text style={styles.fieldValue}>{producto || '—'}</Text>
          </View>

          <Pressable
            style={styles.actionBtn}
            onPress={onVerFotosSeteo}
            disabled={seteoStatus !== 'EJECUTADO'}
          >
            <Text style={styles.actionBtnText}>{t('despacho.verFotosSeteo')}</Text>
          </Pressable>
          <Pressable style={styles.actionBtn} onPress={() => setCancelSeteoOpen(true)}>
            <Text style={styles.actionBtnText}>{t('despacho.cancelarSeteo')}</Text>
          </Pressable>
          <Pressable style={styles.actionBtn} onPress={() => setCancelDespachoOpen(true)}>
            <Text style={styles.actionBtnText}>{t('despacho.cancelarDespacho')}</Text>
          </Pressable>
        </>
      ) : null}

      {sellosSlot}

      <Text style={styles.sectionTitleTeal}>{t('despacho.danosGateIn')}</Text>
      {gateInDamages.map((line) => (
        <Text
          key={line.id}
          style={[styles.damageLine, line.muted && styles.damageLineMuted]}
        >
          {line.display}
        </Text>
      ))}

      <Text style={styles.sectionTitleTeal}>{t('despacho.serviciosGateIn')}</Text>
      {gateInServices.map((svc) => (
        <View key={svc.id} style={styles.serviceRow}>
          <Text style={styles.serviceLine}>
            {svc.nombre} - - - {t('despacho.ejecutado')}: {svc.ejecutado ? t('common.si') : t('common.no')}
          </Text>
          <Pressable
            style={styles.verBtn}
            onPress={() =>
              setServicePhotos({
                title: svc.nombre,
                uris: svc.washPhotoUris,
              })
            }
          >
            <Text style={styles.verBtnText}>{t('insp.btn.ver')}</Text>
          </Pressable>
        </View>
      ))}

      <SelectModal
        visible={tipoPickerOpen}
        title={t('insp.field.tipoRef')}
        placeholderHint={PLACEHOLDER_TIPO_REF}
        options={TIPO_REFRIGERADO_OPTS}
        onSelect={onTipoRefrigeradoChange}
        onClose={() => setTipoPickerOpen(false)}
      />

      <CancelReasonModal
        visible={cancelSeteoOpen}
        title={t('despacho.cancelarSeteo')}
        question={t('despacho.rechazarSeteoPregunta')}
        onClose={() => setCancelSeteoOpen(false)}
        onConfirm={() => {
          setCancelSeteoOpen(false);
          Alert.alert(t('despacho.seteoRechazado'));
        }}
      />

      <CancelReasonModal
        visible={cancelDespachoOpen}
        title={t('despacho.cancelarDespacho')}
        onClose={() => setCancelDespachoOpen(false)}
        onConfirm={() => {
          setCancelDespachoOpen(false);
          Alert.alert(t('despacho.despachoCancelado'));
        }}
      />

      <ServicePhotosModal
        visible={!!servicePhotos}
        title={servicePhotos?.title ?? ''}
        uris={servicePhotos?.uris ?? []}
        onClose={() => setServicePhotos(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: 12 },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111',
    marginTop: 16,
    marginBottom: 8,
  },
  sectionTitleTeal: {
    fontSize: 15,
    fontWeight: '800',
    color: TEAL,
    marginTop: 20,
    marginBottom: 10,
  },
  fieldRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E2E8F0',
  },
  fieldLabel: { fontSize: 14, fontWeight: '600', color: '#334155', flex: 1 },
  fieldValue: { fontSize: 14, color: '#64748B', textAlign: 'right', flex: 1 },
  fieldValueRow: { flex: 1, alignItems: 'flex-end' },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  switchTxt: { fontSize: 13, color: '#334155' },
  actionBtn: {
    backgroundColor: TEAL,
    borderRadius: 4,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 10,
  },
  actionBtnText: { color: '#fff', fontWeight: '700', fontSize: 13, letterSpacing: 0.3 },
  damageLine: { fontSize: 13, color: '#334155', lineHeight: 20, marginBottom: 6 },
  damageLineMuted: { color: '#94A3B8' },
  serviceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    gap: 8,
  },
  serviceLine: { flex: 1, fontSize: 13, color: '#64748B' },
  verBtn: {
    backgroundColor: TEAL,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 4,
  },
  verBtnText: { color: '#fff', fontWeight: '700', fontSize: 12 },
  muted: { color: '#94A3B8', fontSize: 13 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 20,
  },
  modalTitle: { fontSize: 16, fontWeight: '800', color: '#111', marginBottom: 8 },
  modalQuestion: { fontSize: 14, color: '#334155', marginBottom: 12 },
  modalLabel: { fontSize: 13, fontWeight: '600', color: '#334155', marginBottom: 6 },
  modalInput: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    minHeight: 80,
    padding: 10,
    fontSize: 14,
    textAlignVertical: 'top',
    marginBottom: 16,
  },
  modalActions: { flexDirection: 'row', gap: 12 },
  modalBtnNo: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  modalBtnNoText: { fontWeight: '700', color: '#334155' },
  modalBtnSi: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 6,
    backgroundColor: TEAL,
  },
  modalBtnSiText: { fontWeight: '700', color: '#fff' },
  washThumb: { width: 120, height: 90, borderRadius: 6, marginRight: 8 },
});
