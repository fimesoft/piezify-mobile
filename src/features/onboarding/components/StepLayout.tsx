import { type ReactNode, useState } from 'react';
import { AccessibilityInfo, StyleSheet, Text, View } from 'react-native';
import { Button, Screen } from '@/shared/ui';
import { colors, radii, spacing, typography } from '@/shared/theme';
import { TOTAL_STEPS } from '../draft';
import { onboardingErrorMessage } from '../messages';

/** Devuelve el mensaje a mostrar o `null` si avanzó; si lanza, se traduce el error de la API. */
export type StepResult = string | null | Promise<string | null>;

interface Props {
  step: number;
  title: string;
  subtitle?: string;
  notice?: string | null;
  children?: ReactNode;
  submitLabel?: string;
  onSubmit: () => StepResult;
  secondary?: { label: string; onAction: () => StepResult };
  onBack?: () => void;
}

export function StepLayout({ step, title, subtitle, notice, children, submitLabel = 'Continuar', onSubmit, secondary, onBack }: Props) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<'submit' | 'secondary' | null>(null);

  const run = async (kind: 'submit' | 'secondary', action: () => StepResult) => {
    if (busy) return;
    setBusy(kind);
    setError(null);
    let message: string | null;
    try {
      message = await action();
    } catch (err) {
      message = onboardingErrorMessage(err);
    }
    setBusy(null);
    if (message) {
      setError(message);
      AccessibilityInfo.announceForAccessibility(message);
    }
  };

  return (
    <Screen scroll>
      <View
        accessibilityRole="progressbar"
        accessibilityLabel="Progreso del alta de tu tienda"
        accessibilityValue={{ min: 0, max: TOTAL_STEPS, now: step }}
        style={styles.track}
      >
        <View style={[styles.fill, { width: `${(step / TOTAL_STEPS) * 100}%` }]} />
      </View>
      <Text style={typography.caption}>
        Paso {step} de {TOTAL_STEPS}
      </Text>
      <View style={styles.header}>
        <Text accessibilityRole="header" style={typography.title}>
          {title}
        </Text>
        {subtitle ? <Text style={[typography.body, styles.muted]}>{subtitle}</Text> : null}
      </View>
      {notice ? (
        <Text accessibilityRole="alert" style={[typography.body, styles.notice]}>
          {notice}
        </Text>
      ) : null}
      {children}
      {error ? (
        <Text accessibilityLiveRegion="polite" style={[typography.body, styles.error]}>
          {error}
        </Text>
      ) : null}
      <Button label={submitLabel} loading={busy === 'submit'} disabled={busy !== null} onPress={() => void run('submit', onSubmit)} />
      {secondary ? (
        <Button
          label={secondary.label}
          variant="secondary"
          loading={busy === 'secondary'}
          disabled={busy !== null}
          onPress={() => void run('secondary', secondary.onAction)}
        />
      ) : null}
      {onBack ? <Button label="Volver" variant="secondary" disabled={busy !== null} onPress={onBack} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  track: { height: 6, borderRadius: radii.pill, backgroundColor: colors.border, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: colors.primary },
  header: { gap: spacing.sm },
  muted: { color: colors.textMuted },
  notice: { backgroundColor: colors.primarySubtle, borderRadius: radii.sm, padding: spacing.md },
  error: { color: colors.error },
});
