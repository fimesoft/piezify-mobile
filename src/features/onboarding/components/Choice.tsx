import { Pressable, StyleSheet, Text } from 'react-native';
import { colors, MIN_TOUCH, radii, spacing, typography } from '@/shared/theme';

interface Props {
  label: string;
  selected: boolean;
  onPress: () => void;
  multiple?: boolean;
  disabled?: boolean;
}

export function Choice({ label, selected, onPress, multiple = false, disabled = false }: Props) {
  return (
    <Pressable
      accessibilityRole={multiple ? 'checkbox' : 'radio'}
      accessibilityLabel={label}
      accessibilityState={{ checked: selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.row, selected && styles.selected, disabled && styles.disabled]}
    >
      <Text style={[typography.body, styles.label]}>{label}</Text>
      {selected ? <Text style={[typography.label, styles.check]}>✓</Text> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: MIN_TOUCH + 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  selected: { borderColor: colors.primary, backgroundColor: colors.primarySubtle },
  disabled: { opacity: 0.5 },
  label: { flex: 1 },
  check: { color: colors.primaryPressed },
});
