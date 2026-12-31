import { Redirect } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { ROLE_LABEL } from '@/features/auth/api';
import { useSession } from '@/features/auth/session';
import { Button, Screen, StateView } from '@/shared/ui';
import { colors, radii, spacing, typography } from '@/shared/theme';

export default function Panel() {
  const { status, user, signOut } = useSession();

  if (status === 'restoring') return <StateView kind="loading" />;
  if (!user) return <Redirect href="/" />;

  const fullName = [user.name, user.lastname].filter(Boolean).join(' ') || user.email;

  return (
    <Screen scroll>
      <View style={styles.card} accessible accessibilityLabel={`${fullName}, ${ROLE_LABEL[user.role]}`}>
        <Text style={typography.heading}>{fullName}</Text>
        <Text style={typography.caption}>{user.email}</Text>
        <Text style={typography.label}>{ROLE_LABEL[user.role]}</Text>
      </View>
      <Text style={[typography.body, styles.muted]}>
        Pedidos, productos, ventas y configuración llegan en la etapa de operación.
      </Text>
      <Button label="Cerrar sesión" variant="destructive" onPress={() => void signOut()} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: radii.lg, padding: spacing.lg, gap: spacing.xs },
  muted: { color: colors.textMuted },
});
