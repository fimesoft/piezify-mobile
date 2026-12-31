import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';
import { authApi } from '@/features/auth/api';
import { onboardingErrorMessage } from '@/features/onboarding/messages';
import { IOS_PASSWORD_RULES, PASSWORD_RULES, validatePassword } from '@/features/onboarding/password';
import { Button, Screen, TextField } from '@/shared/ui';
import { colors, typography } from '@/shared/theme';

export default function Reset() {
  const { email = '' } = useLocalSearchParams<{ email?: string }>();
  // Código y contraseña viven solo en esta pantalla; nunca se persisten.
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);

  const submit = async () => {
    if (code.length !== 6) return setError('Ingresá el código de 6 dígitos.');
    const invalid = validatePassword(password);
    if (invalid) return setError(invalid);
    if (password !== confirm) return setError('Las contraseñas no coinciden.');
    setSaving(true);
    setError(null);
    try {
      await authApi.resetPassword(email, code, password);
      setDone(true);
    } catch (err) {
      setError(onboardingErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (done) {
    return (
      <Screen scroll>
        <Text accessibilityRole="header" style={typography.heading}>
          Contraseña actualizada
        </Text>
        <Text style={typography.body}>Ya podés ingresar con tu nueva contraseña.</Text>
        <Button label="Ingresar" onPress={() => router.replace('/login')} />
      </Screen>
    );
  }

  return (
    <Screen scroll>
      <Text style={[typography.body, { color: colors.textMuted }]}>Ingresá el código que enviamos a {email}.</Text>
      <TextField
        label="Código de verificación"
        value={code}
        onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, 6))}
        keyboardType="number-pad"
        autoComplete="one-time-code"
        textContentType="oneTimeCode"
        maxLength={6}
      />
      <TextField
        label="Nueva contraseña"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="new-password"
        textContentType="newPassword"
        passwordRules={IOS_PASSWORD_RULES}
        placeholder={PASSWORD_RULES.map((r) => r.label).join(' · ')}
      />
      <TextField
        label="Repetí la contraseña"
        value={confirm}
        onChangeText={setConfirm}
        secureTextEntry
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="go"
        onSubmitEditing={() => void submit()}
        error={error}
      />
      <Button label="Guardar contraseña" loading={saving} onPress={() => void submit()} />
      <Button label="Reenviar código" variant="secondary" onPress={() => router.replace({ pathname: '/forgot', params: { email } })} />
    </Screen>
  );
}
