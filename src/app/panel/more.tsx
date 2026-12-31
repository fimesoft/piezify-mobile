import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { canManage, canSell, isGod } from '@/features/auth/roles';
import { ROLE_LABEL } from '@/features/auth/api';
import { useSession } from '@/features/auth/session';
import { Button, Screen } from '@/shared/ui';
import { colors, radii, spacing, typography } from '@/shared/theme';

export default function More() {
  const { user, signOut } = useSession();
  if (!user) return null;
  const fullName = [user.name, user.lastname].filter(Boolean).join(' ') || user.email;

  return (
    <Screen scroll>
      <View style={styles.card} accessible accessibilityLabel={`${fullName}, ${ROLE_LABEL[user.role]}`}>
        <Text style={typography.heading}>{fullName}</Text>
        <Text style={typography.caption}>{user.email}</Text>
        <Text style={typography.label}>{ROLE_LABEL[user.role]}</Text>
      </View>
      {canSell(user) ? (
        <>
          <Button label="Vender" onPress={() => router.push('/sell')} />
          <Button label="Operaciones" variant="secondary" onPress={() => router.push('/invoices')} />
        </>
      ) : null}
      {canManage(user.role) ? <Button label="Usuarios" variant="secondary" onPress={() => router.push('/users')} /> : null}
      <Button label="Configuración" variant="secondary" onPress={() => router.push('/settings')} />
      {isGod(user.role) ? (
        <>
          <Text accessibilityRole="header" style={typography.label}>
            Administración
          </Text>
          <Button label="Países" variant="secondary" onPress={() => router.push({ pathname: '/admin/[kind]', params: { kind: 'countries' } })} />
          <Button label="Marcas" variant="secondary" onPress={() => router.push({ pathname: '/admin/[kind]', params: { kind: 'brands' } })} />
          <Button label="Tipos de producto" variant="secondary" onPress={() => router.push({ pathname: '/admin/[kind]', params: { kind: 'product-types' } })} />
        </>
      ) : null}
      <Text style={[typography.caption, styles.muted]}>El diseño de la tienda (colores, logo y redes) se edita desde Piezify Web.</Text>
      <Button label="Cerrar sesión" variant="destructive" onPress={() => void signOut()} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: radii.lg, padding: spacing.lg, gap: spacing.xs },
  muted: { color: colors.textMuted },
});
