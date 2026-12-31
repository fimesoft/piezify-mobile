import { Stack } from 'expo-router';

export default function StoreLayout() {
  return (
    <Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal' }}>
      <Stack.Screen name="index" options={{ title: '' }} />
      <Stack.Screen name="p/[id]" options={{ title: '' }} />
      <Stack.Screen name="cart" options={{ title: 'Carrito' }} />
      <Stack.Screen name="contact" options={{ title: 'Tus datos' }} />
    </Stack>
  );
}
