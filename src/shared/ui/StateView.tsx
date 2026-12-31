import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { ApiError } from '@/shared/api/errors';
import { colors, spacing, typography } from '@/shared/theme';
import { Button } from './Button';

type State =
  | { kind: 'loading'; label?: string }
  | { kind: 'empty'; title: string; message?: string }
  | { kind: 'error'; error: unknown; onRetry?: () => void };

/** Estados comunes: carga, vacío, error, sin conexión y permisos insuficientes. */
export function StateView(props: State) {
  if (props.kind === 'loading') {
    return (
      <View style={styles.center} accessibilityLabel={props.label ?? 'Cargando'}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }
  if (props.kind === 'empty') {
    return <Message title={props.title} message={props.message} />;
  }
  const { title, message } = describeError(props.error);
  return <Message title={title} message={message} onRetry={props.onRetry} />;
}

function Message({ title, message, onRetry }: { title: string; message?: string; onRetry?: () => void }) {
  return (
    <View style={styles.center}>
      <Text accessibilityRole="header" style={[typography.heading, styles.text]}>
        {title}
      </Text>
      {message ? <Text style={[typography.body, styles.text, styles.muted]}>{message}</Text> : null}
      {onRetry ? <Button label="Reintentar" variant="secondary" onPress={onRetry} /> : null}
    </View>
  );
}

export function describeError(error: unknown): { title: string; message: string } {
  if (error instanceof ApiError) {
    if (error.kind === 'network') return { title: 'Sin conexión', message: 'Revisá tu conexión a internet y volvé a intentar.' };
    if (error.kind === 'timeout') return { title: 'La respuesta demoró demasiado', message: 'Volvé a intentar en unos segundos.' };
    if (error.isForbidden) return { title: 'Sin permisos', message: 'Tu usuario no tiene acceso a esta sección. Pedile acceso a quien administra el comercio.' };
    if (error.isUnauthorized) return { title: 'Tu sesión terminó', message: 'Ingresá de nuevo para continuar.' };
    if (error.status === 404) return { title: 'No encontrado', message: 'Puede que ya no esté disponible.' };
  }
  return { title: 'Algo salió mal', message: 'No pudimos cargar esta información.' };
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl, gap: spacing.md },
  text: { textAlign: 'center' },
  muted: { color: colors.textMuted },
});
