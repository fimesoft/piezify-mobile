import { useState } from 'react';
import { StyleSheet, Text, type TextInputProps, View } from 'react-native';
import { Button, Screen, StateView, TextField } from '@/shared/ui';
import { colors, spacing, typography } from '@/shared/theme';
import { useCountries, useStoreTypes } from '../hooks';
import { IOS_PASSWORD_RULES, PASSWORD_RULES, validatePassword } from '../password';
import { Choice } from './Choice';
import { StepLayout, type StepResult } from './StepLayout';

const MAX_STORE_TYPES = 3;

export function WelcomeStep({ onStart }: { onStart: () => void }) {
  return (
    <Screen scroll>
      <View style={styles.hero}>
        <Text accessibilityRole="header" style={typography.title}>
          Activá tu tienda en minutos
        </Text>
        <Text style={[typography.body, styles.muted]}>
          Te vamos a pedir algunos datos para activar tu tienda y que empieces a vender.
        </Text>
      </View>
      <Button label="Iniciar" onPress={onStart} />
    </Screen>
  );
}

interface ValueStep<T> {
  initialValue: T;
  onSubmit: (value: T) => StepResult;
  onBack?: () => void;
}

export function CountryStep({ initialValue, onSubmit, onBack }: ValueStep<string>) {
  const countries = useCountries();
  const [code, setCode] = useState(initialValue);

  let content;
  if (countries.isPending) content = <StateView kind="loading" label="Cargando países" />;
  else if (countries.isError) content = <StateView kind="error" error={countries.error} onRetry={() => void countries.refetch()} />;
  else
    content = (
      <View accessibilityRole="radiogroup" style={styles.list}>
        {countries.data.map((c) => (
          <Choice key={c.code} label={c.name} selected={code === c.code} onPress={() => setCode(c.code)} />
        ))}
      </View>
    );

  return (
    <StepLayout
      step={1}
      title="¿Desde qué país vas a operar?"
      subtitle="Lo usamos para configurar la moneda y los ajustes regionales de tu cuenta."
      onSubmit={() => (code ? onSubmit(code) : 'Elegí un país para continuar.')}
      onBack={onBack}
    >
      {content}
    </StepLayout>
  );
}

interface TextStepProps extends ValueStep<string> {
  step: number;
  title: string;
  subtitle?: string;
  label: string;
  notice?: string | null;
  input?: Pick<TextInputProps, 'autoComplete' | 'textContentType' | 'keyboardType' | 'autoCapitalize' | 'maxLength'>;
}

export function TextStep({ step, title, subtitle, label, notice, input, initialValue, onSubmit, onBack }: TextStepProps) {
  const [value, setValue] = useState(initialValue);
  const submit = () => onSubmit(value.trim());
  return (
    <StepLayout step={step} title={title} subtitle={subtitle} notice={notice} onSubmit={submit} onBack={onBack}>
      <TextField label={label} value={value} onChangeText={setValue} returnKeyType="next" {...input} />
    </StepLayout>
  );
}

export function StoreTypeStep({ initialValue, onSubmit, onBack }: ValueStep<number[]>) {
  const types = useStoreTypes();
  const [selected, setSelected] = useState(initialValue);

  const toggle = (id: number) =>
    setSelected((current) => {
      if (current.includes(id)) return current.filter((x) => x !== id);
      return current.length < MAX_STORE_TYPES ? [...current, id] : current;
    });

  let content;
  if (types.isPending) content = <StateView kind="loading" label="Cargando tipos de tienda" />;
  else if (types.isError) content = <StateView kind="error" error={types.error} onRetry={() => void types.refetch()} />;
  else
    content = (
      <View style={styles.list}>
        {types.data.map((t) => {
          const isSelected = selected.includes(t.id);
          return (
            <Choice
              key={t.id}
              multiple
              label={t.name}
              selected={isSelected}
              disabled={!isSelected && selected.length >= MAX_STORE_TYPES}
              onPress={() => toggle(t.id)}
            />
          );
        })}
      </View>
    );

  return (
    <StepLayout
      step={4}
      title="¿Qué tipo de tienda tenés?"
      subtitle={`Podés elegir hasta ${MAX_STORE_TYPES} opciones.`}
      onSubmit={() => (selected.length ? onSubmit(selected) : 'Elegí al menos un tipo de tienda.')}
      onBack={onBack}
    >
      {content}
    </StepLayout>
  );
}

export function PasswordStep({ onSubmit, onBack }: Omit<ValueStep<string>, 'initialValue'>) {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');

  return (
    <StepLayout
      step={6}
      title="Creá tu contraseña"
      subtitle="La vas a usar para ingresar a tu tienda."
      onSubmit={() => {
        const invalid = validatePassword(password);
        if (invalid) return invalid;
        if (password !== confirm) return 'Las contraseñas no coinciden.';
        return onSubmit(password);
      }}
      onBack={onBack}
    >
      <TextField
        label="Contraseña"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="new-password"
        textContentType="newPassword"
        passwordRules={IOS_PASSWORD_RULES}
      />
      <View accessibilityLiveRegion="polite" style={styles.rules}>
        {PASSWORD_RULES.map(({ label, test }) => {
          const ok = test(password);
          return (
            <Text key={label} style={[typography.caption, ok && styles.ok]}>
              {ok ? '✓' : '•'} {label}
            </Text>
          );
        })}
      </View>
      <TextField
        label="Confirmar contraseña"
        value={confirm}
        onChangeText={setConfirm}
        secureTextEntry
        autoComplete="new-password"
        textContentType="newPassword"
        passwordRules={IOS_PASSWORD_RULES}
        error={confirm && confirm !== password ? 'Las contraseñas no coinciden.' : null}
      />
    </StepLayout>
  );
}

interface VerifyStepProps {
  email: string;
  onSubmit: (code: string) => StepResult;
  onResend: () => Promise<void>;
  onBack: () => void;
}

export function VerifyStep({ email, onSubmit, onResend, onBack }: VerifyStepProps) {
  const [code, setCode] = useState('');
  const [resent, setResent] = useState(false);

  return (
    <StepLayout
      step={7}
      title="Verificá tu correo"
      subtitle={`Enviamos un código de 6 dígitos a ${email}.`}
      submitLabel="Verificar"
      onSubmit={() => (code.length === 6 ? onSubmit(code) : 'Ingresá el código de 6 dígitos.')}
      secondary={{
        label: 'Reenviar código',
        onAction: async () => {
          setResent(false);
          await onResend();
          setResent(true);
          return null;
        },
      }}
      onBack={onBack}
    >
      <TextField
        label="Código de verificación"
        value={code}
        onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, 6))}
        keyboardType="number-pad"
        autoComplete="one-time-code"
        textContentType="oneTimeCode"
        maxLength={6}
      />
      {resent ? (
        <Text accessibilityLiveRegion="polite" style={[typography.body, styles.ok]}>
          Te enviamos un código nuevo.
        </Text>
      ) : null}
    </StepLayout>
  );
}

interface DetailsStepProps {
  initialAddress: string;
  initialPhone: string;
  country: string;
  onFinish: (details: ContactDetails) => StepResult;
}

export interface ContactDetails {
  address: string;
  /** Dígitos sin prefijo, para el borrador. */
  phone: string;
  /** `+<prefijo><número>`, como lo envía la web; vacío si no hay teléfono. */
  internationalPhone: string;
}

const digits = (value: string) => value.replace(/\D/g, '');

/** Quita el `+<prefijo>` del país elegido si el número se ingresó en formato internacional. */
const nationalDigits = (dial: string, value: string) => {
  const d = digits(value);
  return dial && value.trim().startsWith('+') && d.startsWith(dial) ? d.slice(dial.length) : d;
};

/** Opcional y sin «Volver»: el correo ya está verificado. */
export function DetailsStep({ initialAddress, initialPhone, country, onFinish }: DetailsStepProps) {
  const countries = useCountries();
  const [address, setAddress] = useState(initialAddress);
  const [phone, setPhone] = useState(initialPhone);
  const dial = digits(countries.data?.find((c) => c.code === country)?.phoneCode ?? '');

  return (
    <StepLayout
      step={8}
      title="¿Dónde está tu tienda?"
      subtitle="Podés completarlo después. Usamos tu teléfono solo para darte soporte mientras armás tu tienda."
      submitLabel="Finalizar"
      onSubmit={() => {
        if (!digits(phone)) return onFinish({ address: address.trim(), phone: '', internationalPhone: '' });
        // Sin el prefijo del país el número quedaría incompleto: se pide reintentar u omitir el teléfono.
        if (!dial) {
          void countries.refetch();
          return 'No pudimos cargar el código de tu país. Probá de nuevo o dejá el teléfono vacío.';
        }
        // El prefijo se quita al enviar: si el número se pegó antes de cargar los países, recién ahora se conoce.
        const national = nationalDigits(dial, phone).slice(0, 15 - dial.length);
        return onFinish({ address: address.trim(), phone: national, internationalPhone: national ? `+${dial}${national}` : '' });
      }}
      secondary={{ label: 'Omitir', onAction: () => onFinish({ address: '', phone: '', internationalPhone: '' }) }}
    >
      <TextField
        label="Dirección (opcional)"
        value={address}
        onChangeText={setAddress}
        maxLength={500}
        autoComplete="street-address"
        textContentType="fullStreetAddress"
      />
      <TextField
        label={dial ? `Teléfono (opcional, +${dial})` : 'Teléfono (opcional)'}
        value={phone}
        onChangeText={(v) => setPhone(`${v.trim().startsWith('+') ? '+' : ''}${digits(v).slice(0, 15)}`)}
        keyboardType="phone-pad"
        autoComplete="tel-national"
        textContentType="telephoneNumber"
      />
    </StepLayout>
  );
}

const styles = StyleSheet.create({
  hero: { gap: spacing.sm, paddingVertical: spacing.xxl },
  muted: { color: colors.textMuted },
  list: { gap: spacing.sm },
  rules: { gap: spacing.xs },
  ok: { color: colors.success },
});
