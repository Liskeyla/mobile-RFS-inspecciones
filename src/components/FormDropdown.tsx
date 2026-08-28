import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

const BLUE = '#1B3F6B';

type Props = {
  value: string;
  options: readonly string[];
  onChange: (value: string) => void;
  placeholder?: string;
  accessibilityLabel?: string;
};

/** Lista desplegable reutilizable para formularios GPS. */
export function FormDropdown({
  value,
  options,
  onChange,
  placeholder = 'Seleccione una opción',
  accessibilityLabel = 'Seleccionar opción',
}: Props) {
  const [open, setOpen] = useState(false);

  return (
    <View style={styles.wrap}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        style={[styles.trigger, open && styles.triggerOpen]}
        onPress={() => setOpen((v) => !v)}
      >
        <Text style={[styles.triggerTxt, !value && styles.placeholder]}>
          {value || placeholder}
        </Text>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={18} color="#64748B" />
      </Pressable>

      {open ? (
        <View style={styles.menu}>
          {options.map((option, index) => {
            const selected = value === option;
            return (
              <Pressable
                key={option}
                style={[
                  styles.option,
                  index === options.length - 1 && styles.optionLast,
                  selected && styles.optionOn,
                ]}
                onPress={() => {
                  onChange(option);
                  setOpen(false);
                }}
              >
                <Text style={[styles.optionTxt, selected && styles.optionTxtOn]}>{option}</Text>
                {selected ? <Ionicons name="checkmark" size={18} color={BLUE} /> : null}
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: 12, zIndex: 20 },
  trigger: {
    minHeight: 46,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    paddingHorizontal: 12,
    backgroundColor: '#F8FAFC',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  triggerOpen: {
    borderColor: '#93C5FD',
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
  },
  triggerTxt: { flex: 1, fontSize: 14, color: '#0f172a', fontWeight: '600' },
  placeholder: { color: '#94A3B8', fontWeight: '500' },
  menu: {
    borderWidth: 1,
    borderTopWidth: 0,
    borderColor: '#93C5FD',
    borderBottomLeftRadius: 10,
    borderBottomRightRadius: 10,
    backgroundColor: '#fff',
    overflow: 'hidden',
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E2E8F0',
  },
  optionLast: { borderBottomWidth: 0 },
  optionOn: { backgroundColor: '#EFF6FF' },
  optionTxt: { fontSize: 14, color: '#334155', fontWeight: '600' },
  optionTxtOn: { color: BLUE, fontWeight: '800' },
});
