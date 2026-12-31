import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSession } from '@/features/auth/session';
import { Button, Screen, StateView, TextField } from '@/shared/ui';
import { colors, spacing, typography } from '@/shared/theme';

const SUBDOMAIN = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;

export default function Welcome() {
  const { status } = useSession();
  const [store, setStore] = useState('');
  const [storeError, setStoreError] = useState<string | null>(null);

  if (status === 'restoring') return <StateView kind="loading" label="Restaurando sesión" />;
  if (status === 'signedIn') return <Redirect href="/panel" />;

  const openStore = () => {
    const slug = store.trim().toLowerCase();
    if (!SUBDOMAIN.test(slug)) {
      setStoreError('Ingresá el nombre de la tienda tal como aparece en su dirección (ej.: mitienda).');
      return;
    }
    setStoreError(null);
    router.push({ pathname: '/store/[store]', params: { store: slug } });
  };

  return (
    <Screen scroll edges={['top', 'bottom']}>
      <View style={styles.hero}>
        <Text accessibilityRole="header" style={typography.title}>
          Piezify
        </Text>
        <Text style={[typography.body, styles.muted]}>Vendé y administrá tu comercio desde el teléfono.</Text>
      </View>
      <Button label="Ingresar" onPress={() => router.push('/login')} />
      <Button
        label="Crear mi comercio"
        variant="secondary"
        disabled
        accessibilityHint="Disponible en la próxima etapa"
        onPress={() => {}}
      />
      <View style={styles.divider} />
      <TextField
        label="Ir a una tienda"
        placeholder="mitienda"
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="go"
        value={store}
        onChangeText={setStore}
        onSubmitEditing={openStore}
        error={storeError}
      />
      <Button label="Ver catálogo" variant="secondary" onPress={openStore} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { gap: spacing.sm, paddingVertical: spacing.xxl },
  muted: { color: colors.textMuted },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginVertical: spacing.sm },
});
