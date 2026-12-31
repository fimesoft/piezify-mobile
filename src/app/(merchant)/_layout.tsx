import { Redirect, Stack } from 'expo-router';
import { useSession } from '@/features/auth/session';
import { StateView } from '@/shared/ui';
import { colors } from '@/shared/theme';

/** Pantallas del comercio fuera de las pestañas: comparten la guarda de sesión del panel. */
export default function MerchantLayout() {
  const { status } = useSession();
  if (status === 'restoring') return <StateView kind="loading" />;
  if (status === 'signedOut') return <Redirect href="/" />;

  return (
    <Stack screenOptions={{ headerTintColor: colors.text, contentStyle: { backgroundColor: colors.background } }}>
      <Stack.Screen name="order/[id]" options={{ title: 'Pedido' }} />
      <Stack.Screen name="product/[id]" options={{ title: 'Producto' }} />
      <Stack.Screen name="product/edit" options={{ title: 'Producto', presentation: 'modal' }} />
      <Stack.Screen name="sell" options={{ title: 'Vender', presentation: 'modal' }} />
      <Stack.Screen name="invoices/index" options={{ title: 'Operaciones' }} />
      <Stack.Screen name="invoices/[id]" options={{ title: 'Factura' }} />
      <Stack.Screen name="bulk-upload" options={{ title: 'Carga masiva' }} />
      <Stack.Screen name="users/index" options={{ title: 'Usuarios' }} />
      <Stack.Screen name="users/invite" options={{ title: 'Invitar usuario', presentation: 'modal' }} />
      <Stack.Screen name="settings" options={{ title: 'Configuración' }} />
      <Stack.Screen name="admin/[kind]" options={{ title: 'Administración' }} />
    </Stack>
  );
}
