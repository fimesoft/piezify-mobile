import { QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { SessionProvider } from '@/features/auth/session';
import { bindQueryLifecycle, queryClient } from '@/shared/api/query-client';
import { colors } from '@/shared/theme';

export default function RootLayout() {
  useEffect(() => bindQueryLifecycle(), []);

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <SessionProvider>
          <StatusBar style="dark" />
          <Stack
            screenOptions={{
              headerTintColor: colors.text,
              headerStyle: { backgroundColor: colors.surface },
              contentStyle: { backgroundColor: colors.background },
              headerBackButtonDisplayMode: 'minimal',
            }}
          >
            <Stack.Screen name="index" options={{ headerShown: false }} />
            <Stack.Screen name="login" options={{ title: 'Ingresar', presentation: 'modal' }} />
            <Stack.Screen name="onboarding" options={{ title: 'Crear mi comercio' }} />
            <Stack.Screen name="forgot" options={{ title: 'Recuperar contraseña' }} />
            <Stack.Screen name="reset" options={{ title: 'Nueva contraseña' }} />
            <Stack.Screen name="panel" options={{ headerShown: false }} />
            <Stack.Screen name="order/[id]" options={{ title: 'Pedido' }} />
            <Stack.Screen name="product/[id]" options={{ title: 'Producto' }} />
          </Stack>
        </SessionProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
