import { StyleSheet, Text, View } from 'react-native';

const BLUE = '#1B3F6B';

type Step = {
  key: string;
  label: string;
};

type Props = {
  steps: Step[];
  currentKey: string;
  hint?: string;
};

/** Indicador de flujo integral GPS (revisión → verificación → reparación). */
export function GpsFlowSteps({ steps, currentKey, hint }: Props) {
  const currentIndex = Math.max(
    0,
    steps.findIndex((s) => s.key === currentKey)
  );

  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        {steps.map((step, index) => {
          const done = index < currentIndex;
          const active = index === currentIndex;
          return (
            <View key={step.key} style={styles.stepItem}>
              <View
                style={[
                  styles.dot,
                  done && styles.dotDone,
                  active && styles.dotActive,
                ]}
              >
                <Text
                  style={[
                    styles.dotTxt,
                    (done || active) && styles.dotTxtOn,
                  ]}
                >
                  {index + 1}
                </Text>
              </View>
              <Text
                style={[
                  styles.label,
                  active && styles.labelActive,
                  done && styles.labelDone,
                ]}
                numberOfLines={2}
              >
                {step.label}
              </Text>
              {index < steps.length - 1 ? (
                <View style={[styles.line, done && styles.lineDone]} />
              ) : null}
            </View>
          );
        })}
      </View>
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
    marginBottom: 12,
  },
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  stepItem: { flex: 1, alignItems: 'center', position: 'relative' },
  dot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  dotActive: { backgroundColor: BLUE },
  dotDone: { backgroundColor: '#0F766E' },
  dotTxt: { fontSize: 12, fontWeight: '800', color: '#64748B' },
  dotTxtOn: { color: '#fff' },
  label: {
    marginTop: 8,
    fontSize: 11,
    fontWeight: '600',
    color: '#94A3B8',
    textAlign: 'center',
    lineHeight: 14,
    paddingHorizontal: 2,
  },
  labelActive: { color: BLUE, fontWeight: '800' },
  labelDone: { color: '#0F766E' },
  line: {
    position: 'absolute',
    top: 13,
    left: '55%',
    right: '-45%',
    height: 2,
    backgroundColor: '#E2E8F0',
    zIndex: 1,
  },
  lineDone: { backgroundColor: '#99F6E4' },
  hint: {
    marginTop: 12,
    fontSize: 12,
    color: '#64748B',
    lineHeight: 17,
  },
});
