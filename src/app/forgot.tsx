import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';
import { authApi } from '@/features/auth/api';
import { Button, describeError, Screen, TextField } from '@/shared/ui';
import { colors, typography } from '@/shared/theme';

export default function Forgot() {
  const params = useLocalSearchParams<{ email?: string }>();
  const [email, setEmail] = useState(params.email ?? '');
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const submit = async () => {
    const value = email.trim().toLowerCase();
    if (!value) {
      setError('Ingresá tu correo.');
      return;
    }
    setSending(true);
    setError(null);
    try {
      await authApi.forgotPassword(value);
      // La API responde igual exista o no el correo: no se revela si hay cuenta.
      router.replace({ pathname: '/reset', params: { email: value } });
    } catch (err) {
      setError(describeError(err).message);
    } finally {
      setSending(false);
    }
  };

  return (
    <Screen scroll>
      <Text style={[typography.body, { color: colors.textMuted }]}>Te enviamos un código a tu correo.</Text>
      <TextField
        label="Correo"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoComplete="email"
        textContentType="username"
        keyboardType="email-address"
        returnKeyType="send"
        onSubmitEditing={() => void submit()}
        error={error}
      />
      <Button label="Enviar código" loading={sending} onPress={() => void submit()} />
    </Screen>
  );
}
