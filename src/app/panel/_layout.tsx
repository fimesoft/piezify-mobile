import { Redirect, router, Tabs } from 'expo-router';
import { Pressable, Text } from 'react-native';
import { canManage } from '@/features/auth/roles';
import { useSession } from '@/features/auth/session';
import { StateView } from '@/shared/ui';
import { colors } from '@/shared/theme';

export default function PanelLayout() {
  const { status, user } = useSession();
  if (status === 'restoring') return <StateView kind="loading" />;
  if (status === 'signedOut') return <Redirect href="/" />;

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.primaryPressed,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarIconStyle: { display: 'none' },
        tabBarLabelStyle: { fontSize: 15, fontWeight: '600' },
        headerTintColor: colors.text,
        sceneStyle: { backgroundColor: colors.background },
        headerRight: canManage(user?.role)
          ? () => (
              <Pressable accessibilityRole="button" accessibilityLabel="Vender" hitSlop={8} style={{ paddingHorizontal: 16, minHeight: 44, justifyContent: 'center' }} onPress={() => router.push('/sell')}>
                <Text style={{ color: colors.primaryPressed, fontSize: 17, fontWeight: '700' }}>Vender</Text>
              </Pressable>
            )
          : undefined,
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Inicio' }} />
      <Tabs.Screen name="orders" options={{ title: 'Pedidos' }} />
      <Tabs.Screen name="products" options={{ title: 'Productos' }} />
      <Tabs.Screen name="more" options={{ title: 'Más' }} />
    </Tabs>
  );
}
