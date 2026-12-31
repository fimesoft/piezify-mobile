import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSession } from '@/features/auth/session';
import { ApiError } from '@/shared/api/errors';
import { Button, Screen } from '@/shared/ui';
import { colors, spacing, typography } from '@/shared/theme';
import { onboardingApi } from './api';
import { type ContactDetails, CountryStep, DetailsStep, PasswordStep, StoreTypeStep, TextStep, VerifyStep, WelcomeStep } from './components/steps';
import { onboardingDraft, type OnboardingDraft } from './draft';
import { onboardingErrorMessage } from './messages';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Mismo orden y reglas que `OnboardingFlow` de la web. El borrador se guarda sin secretos. */
export function OnboardingFlow() {
  const { adoptSession } = useSession();
  const [draft, setDraft] = useState<OnboardingDraft>(onboardingDraft.load);
  // Solo en memoria: se pierden al cerrar la app.
  const [password, setPassword] = useState('');
  const [emailProof, setEmailProof] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [done, setDone] = useState<{ signedIn: boolean } | null>(null);

  useEffect(() => {
    if (!done) onboardingDraft.save(draft);
  }, [draft, done]);

  const { step } = draft;
  const verified = emailProof !== '';

  const go = (next: number, patch: Partial<OnboardingDraft> = {}) => {
    setNotice(null);
    setDraft((current) => ({ ...current, ...patch, step: next }));
  };

  const submitPassword = async (value: string) => {
    setPassword(value);
    if (verified) {
      go(8);
      return null;
    }
    try {
      await onboardingApi.sendCode(draft.email);
    } catch (err) {
      // Un código recién enviado sigue siendo válido.
      if (!(err instanceof ApiError && err.code === 'VERIFICATION_RESEND_TOO_SOON')) throw err;
    }
    go(7);
    return null;
  };

  const submitCode = async (code: string) => {
    const result = await onboardingApi.verifyCode(draft.email, code);
    setEmailProof(result.emailProof);
    go(8);
    return null;
  };

  const finish = async ({ address, phone, internationalPhone }: ContactDetails) => {
    setDraft((current) => ({ ...current, address, phone }));
    let token: string | undefined;
    try {
      const result = await onboardingApi.create({
        email: draft.email,
        emailProof,
        password,
        country: draft.country,
        name: draft.name,
        storeName: draft.storeName,
        storeTypeIds: draft.storeTypeIds,
        address: address || undefined,
        phone: internationalPhone || undefined,
      });
      token = result.token;
    } catch (err) {
      if (err instanceof ApiError && err.code === 'EMAIL_NOT_VERIFIED_FOR_ONBOARDING') {
        setEmailProof('');
        go(5);
        setNotice(onboardingErrorMessage(err));
        return null;
      }
      // Sin idempotencia en `POST /onboarding`: no se reintenta a ciegas.
      if (err instanceof ApiError && err.kind === 'timeout') {
        return 'La respuesta demoró demasiado. Antes de reintentar, probá ingresar con tu correo: puede que la cuenta ya se haya creado.';
      }
      throw err;
    }
    onboardingDraft.clear();
    setPassword('');
    setEmailProof('');
    try {
      await adoptSession(token);
      setDone({ signedIn: true });
    } catch {
      setDone({ signedIn: false });
    }
    return null;
  };

  if (done) return <DoneStep signedIn={done.signedIn} />;

  switch (step) {
    case 1:
      return <CountryStep key={1} initialValue={draft.country} onSubmit={(country) => {
            go(2, { country });
            return null;
          }} onBack={() => go(0)} />;
    case 2:
      return (
        <TextStep
          key={2}
          step={2}
          title="¿Cómo te llamás?"
          subtitle="Así vas a aparecer en tu perfil y en la actividad de tu cuenta."
          label="Nombre"
          input={{ autoComplete: 'name', textContentType: 'name', autoCapitalize: 'words', maxLength: 100 }}
          initialValue={draft.name}
          onSubmit={(name) => {
            if (!name) return 'Ingresá tu nombre.';
            go(3, { name });
            return null;
          }}
          onBack={() => go(1)}
        />
      );
    case 3:
      return (
        <TextStep
          key={3}
          step={3}
          title="¿Cómo se llama tu tienda?"
          subtitle="Con este nombre armamos la dirección de tu tienda online."
          label="Nombre de la tienda"
          input={{ textContentType: 'organizationName', autoCapitalize: 'words', maxLength: 100 }}
          initialValue={draft.storeName}
          onSubmit={async (storeName) => {
            if (!storeName) return 'Ingresá el nombre de tu tienda.';
            await onboardingApi.checkStoreName(storeName);
            go(4, { storeName });
            return null;
          }}
          onBack={() => go(2)}
        />
      );
    case 4:
      return <StoreTypeStep key={4} initialValue={draft.storeTypeIds} onSubmit={(storeTypeIds) => {
            go(5, { storeTypeIds });
            return null;
          }} onBack={() => go(3)} />;
    case 5:
      return (
        <TextStep
          key={5}
          step={5}
          title="¿Cuál es tu correo?"
          subtitle="Lo vas a usar para ingresar a tu tienda."
          label="Correo electrónico"
          notice={notice}
          input={{ autoComplete: 'email', textContentType: 'emailAddress', keyboardType: 'email-address', autoCapitalize: 'none', maxLength: 254 }}
          initialValue={draft.email}
          onSubmit={(email) => {
            if (email.length > 254 || !EMAIL_PATTERN.test(email)) return 'Ingresá un correo electrónico válido.';
            go(6, { email: email.toLowerCase() });
            return null;
          }}
          onBack={() => go(4)}
        />
      );
    case 6:
      return <PasswordStep key={6} onSubmit={submitPassword} onBack={verified ? undefined : () => go(5)} />;
    case 7:
      return (
        <VerifyStep
          key={7}
          email={draft.email}
          onSubmit={submitCode}
          onResend={async () => {
            await onboardingApi.sendCode(draft.email);
          }}
          onBack={() => go(6)}
        />
      );
    case 8:
      return <DetailsStep key={8} initialAddress={draft.address} initialPhone={draft.phone} country={draft.country} onFinish={finish} />;
    default:
      return <WelcomeStep onStart={() => go(1)} />;
  }
}

function DoneStep({ signedIn }: { signedIn: boolean }) {
  return (
    <Screen scroll>
      <View style={styles.hero}>
        <Text accessibilityRole="header" style={typography.title}>
          ¡Tu tienda está lista!
        </Text>
        <Text style={[typography.body, styles.muted]}>
          {signedIn
            ? 'Ya podés cargar tus productos y empezar a vender.'
            : 'Creamos tu cuenta. Ingresá con tu correo y contraseña para administrarla.'}
        </Text>
      </View>
      {signedIn ? (
        <Button label="Ir a mi comercio" onPress={() => router.dismissTo('/panel')} />
      ) : (
        <Button label="Ingresar" onPress={() => router.replace('/login')} />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { gap: spacing.sm, paddingVertical: spacing.xxl },
  muted: { color: colors.textMuted },
});
