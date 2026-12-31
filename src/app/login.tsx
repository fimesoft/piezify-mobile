import { router } from 'expo-router';
import { useState } from 'react';
import { useSession } from '@/features/auth/session';
import { ApiError } from '@/shared/api/errors';
import { Button, describeError, Screen, TextField } from '@/shared/ui';

function loginErrorMessage(error: unknown) {
  if (error instanceof ApiError && (error.status === 401 || error.status === 400)) return 'Correo o contraseña incorrectos.';
  if (error instanceof ApiError && error.status === 429) return 'Demasiados intentos. Esperá un momento y volvé a probar.';
  return describeError(error).message;
}

export default function Login() {
  const { signIn } = useSession();
  // La contraseña vive solo en el estado de esta pantalla; nunca se persiste.
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const submit = async () => {
    if (!email.trim() || !password) {
      setError('Completá correo y contraseña.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await signIn(email.trim().toLowerCase(), password);
      router.dismissTo('/panel');
    } catch (err) {
      setError(loginErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Screen scroll>
      <TextField
        label="Correo"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoComplete="email"
        textContentType="username"
        keyboardType="email-address"
        returnKeyType="next"
      />
      <TextField
        label="Contraseña"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="go"
        onSubmitEditing={submit}
        error={error}
      />
      <Button label="Ingresar" loading={submitting} onPress={submit} />
      <Button
        label="Olvidé mi contraseña"
        variant="secondary"
        onPress={() => router.push({ pathname: '/forgot', params: { email: email.trim().toLowerCase() } })}
      />
    </Screen>
  );
}
