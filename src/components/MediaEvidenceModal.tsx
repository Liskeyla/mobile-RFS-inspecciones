import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { CapturedMedia } from '../types/media';

import { ConfirmDeleteModal } from './ConfirmDeleteModal';

export type MediaEvidenceColumn = {
  id: string;
  label: string;
  items: CapturedMedia[];
};

type Props = {
  visible: boolean;
  headline: string;
  subtitle?: string;
  columns: MediaEvidenceColumn[];
  onClose: () => void;
  onDelete: (columnId: string, mediaId: string) => void;
  onRetakePhoto: (columnId: string, mediaId: string) => void | Promise<void>;
  onRetakeVideo: (columnId: string, mediaId: string) => void | Promise<void>;
};

type PendingDel = { columnId: string; mediaId: string } | null;

export function MediaEvidenceModal({
  visible,
  headline,
  subtitle,
  columns,
  onClose,
  onDelete,
  onRetakePhoto,
  onRetakeVideo,
}: Props) {
  const [pending, setPending] = useState<PendingDel>(null);

  const orderedCols = [...columns].sort((a, b) => {
    const order = (l: string) => (l.toLowerCase().includes('interno') ? 0 : 1);
    return order(a.label) - order(b.label);
  });

  const hasVideos = orderedCols.some((c) => c.items.some((m) => m.kind === 'video'));
  const hasFotos = orderedCols.some((c) => c.items.some((m) => m.kind === 'photo'));

  return (
    <>
      <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
        <View style={styles.screen}>
          <View style={styles.top}>
            <Text style={styles.title}>{headline}</Text>
            {subtitle ? <Text style={styles.sub}>{subtitle}</Text> : null}
            <Pressable hitSlop={12} style={styles.close} onPress={onClose}>
              <Ionicons name="close" size={26} color="#334155" />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.scroll}>
            {hasVideos ? <Text style={styles.sectionTit}>Videos</Text> : null}
            {hasVideos ? (
              <>
                <View style={styles.colHeadRow}>
                  {orderedCols.map((c) => (
                    <Text key={`vh-${c.id}`} style={styles.colHead}>
                      {c.label}
                    </Text>
                  ))}
                </View>
                <View style={styles.gridRow}>
                  {orderedCols.map((c) => (
                    <ScrollView key={`vc-${c.id}`} nestedScrollEnabled style={styles.cellCol}>
                      {c.items
                        .filter((m) => m.kind === 'video')
                        .map((m) => (
                          <EvidenceCell
                            key={m.id}
                            media={m}
                            onDelete={() => setPending({ columnId: c.id, mediaId: m.id })}
                            onRetakePhoto={undefined}
                            onRetakeVideo={() => void onRetakeVideo(c.id, m.id)}
                          />
                        ))}
                    </ScrollView>
                  ))}
                </View>
              </>
            ) : null}

            {hasFotos ? (
              <>
                <Text style={[styles.sectionTit, hasVideos ? { marginTop: 18 } : {}]}>Fotos</Text>
                <View style={styles.colHeadRow}>
                  {orderedCols.map((c) => (
                    <Text key={`fh-${c.id}`} style={styles.colHead}>
                      {c.label}
                    </Text>
                  ))}
                </View>
                <View style={styles.gridRow}>
                  {orderedCols.map((c) => (
                    <ScrollView key={`fc-${c.id}`} nestedScrollEnabled style={styles.cellCol}>
                      {c.items
                        .filter((m) => m.kind === 'photo')
                        .map((m) => (
                          <EvidenceCell
                            key={m.id}
                            media={m}
                            onDelete={() => setPending({ columnId: c.id, mediaId: m.id })}
                            onRetakePhoto={() => void onRetakePhoto(c.id, m.id)}
                            onRetakeVideo={undefined}
                          />
                        ))}
                    </ScrollView>
                  ))}
                </View>
              </>
            ) : null}

            {!hasVideos && !hasFotos ? (
              <Text style={styles.empty}>Sin archivos registrados en este punto.</Text>
            ) : null}

            <Pressable style={styles.primary} onPress={onClose}>
              <Text style={styles.primaryTxt}>Cerrar</Text>
            </Pressable>
          </ScrollView>
        </View>
      </Modal>

      <ConfirmDeleteModal
        visible={pending !== null}
        onCancelar={() => setPending(null)}
        onEliminar={() => {
          if (!pending) return;
          onDelete(pending.columnId, pending.mediaId);
          setPending(null);
        }}
      />
    </>
  );
}

function EvidenceCell({
  media,
  onDelete,
  onRetakePhoto,
  onRetakeVideo,
}: {
  media: CapturedMedia;
  onDelete: () => void;
  onRetakePhoto?: () => void;
  onRetakeVideo?: () => void;
}) {
  const isVid = media.kind === 'video';
  return (
    <View style={styles.cellWrap}>
      <View style={styles.mediaBox}>
        <Image source={{ uri: media.uri }} style={styles.thumb} />
        {isVid ? (
          <View style={styles.playBadge}>
            <Ionicons name="videocam" size={14} color="#fff" />
          </View>
        ) : null}
      </View>
      <View style={styles.cellActions}>
        <Pressable
          style={[styles.actBtn, styles.retake]}
          onPress={() => {
            if (isVid && onRetakeVideo) void onRetakeVideo();
            if (!isVid && onRetakePhoto) void onRetakePhoto();
          }}
          disabled={(!isVid && !onRetakePhoto) || (isVid && !onRetakeVideo)}
        >
          <Ionicons name="refresh" size={18} color="#334155" />
        </Pressable>
        <Pressable style={[styles.actBtn, styles.trash]} onPress={onDelete}>
          <Ionicons name="trash-outline" size={18} color="#fff" />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#fff' },
  top: {
    paddingTop: 16,
    paddingBottom: 8,
    paddingHorizontal: 16,
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E2E8F0',
  },
  title: { fontSize: 17, fontWeight: '800', color: '#111', textAlign: 'center' },
  sub: { fontSize: 12.5, color: '#64748B', marginTop: 6, fontWeight: '600', textAlign: 'center' },
  close: { position: 'absolute', right: 10, top: 10 },
  scroll: { padding: 16, paddingBottom: 28 },
  sectionTit: { fontSize: 16, fontWeight: '800', textAlign: 'center', marginBottom: 10, color: '#0f172a' },
  colHeadRow: { flexDirection: 'row', marginBottom: 8 },
  colHead: { flex: 1, fontSize: 13, fontWeight: '700', textAlign: 'center', color: '#475569' },
  gridRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', marginBottom: 6 },
  cellCol: { flex: 1, maxHeight: 460 },
  cellWrap: { marginBottom: 12 },
  mediaBox: { position: 'relative' },
  thumb: {
    width: '100%',
    aspectRatio: 16 / 10,
    borderRadius: 10,
    backgroundColor: '#E5E7EB',
  },
  playBadge: {
    position: 'absolute',
    right: 8,
    bottom: 8,
    backgroundColor: 'rgba(15,23,42,0.55)',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  cellActions: { flexDirection: 'row', gap: 8, marginTop: 8, justifyContent: 'center' },
  actBtn: {
    width: 44,
    height: 42,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  retake: { backgroundColor: '#CBD5E1' },
  trash: { backgroundColor: '#991B1B' },
  primary: {
    marginTop: 18,
    backgroundColor: '#1B3F6B',
    borderRadius: 12,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryTxt: { color: '#fff', fontWeight: '900', letterSpacing: 0.6 },
  empty: {
    fontSize: 14,
    color: '#64748B',
    textAlign: 'center',
    paddingVertical: 24,
    fontWeight: '600',
  },
});
