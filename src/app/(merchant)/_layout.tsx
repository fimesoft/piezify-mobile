import { Redirect, router, Stack } from 'expo-router';
import { Pressable, Text } from 'react-native';
import { useSession } from '@/features/auth/session';
import { StateView } from '@/shared/ui';
import { colors } from '@/shared/theme';

/** Pantallas del comercio fuera de las pestañas: comparten la guarda de sesión del panel. */
export default function MerchantLayout() {
  const { status } = useSession();
  if (status === 'restoring') return <StateView kind="loading" />;
  if (status === 'signedOut') return <Redirect href="/" />;

  return (
    <Stack
      screenOptions={({ navigation, route }) => ({
        headerTintColor: colors.text,
        headerStyle: { backgroundColor: colors.surface },
        headerBackButtonDisplayMode: 'minimal',
        contentStyle: { backgroundColor: colors.background },
        // Se entra desde las pestañas del panel: la primera pantalla de este stack no tiene botón Atrás nativo.
        headerLeft: navigation.getState()?.routes[0]?.key === route.key ? () => <CloseButton /> : undefined,
      })}
    >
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

function CloseButton() {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Volver" hitSlop={8} style={{ minHeight: 44, minWidth: 44, justifyContent: 'center' }} onPress={() => router.back()}>
      <Text style={{ color: colors.primaryPressed, fontSize: 17, fontWeight: '600' }}>Volver</Text>
    </Pressable>
  );
}
