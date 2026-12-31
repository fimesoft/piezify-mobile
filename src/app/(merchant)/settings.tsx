import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Switch, Text, View } from 'react-native';
import { canManage } from '@/features/auth/roles';
import { useSession } from '@/features/auth/session';
import { type CheckoutMode, manageApi, type TenantConfig } from '@/features/manage/api';
import { manageErrorMessage } from '@/features/manage/errors';
import { Card, ErrorText, listStyles, Segmented } from '@/features/manage/ui';
import { Button, Screen, StateView, TextField } from '@/shared/ui';
import { typography } from '@/shared/theme';

const MODES: readonly { value: CheckoutMode; label: string }[] = [
  { value: 'whatsapp', label: 'WhatsApp' },
  { value: 'mercadopago', label: 'Mercado Pago' },
];

export default function Settings() {
  const config = useQuery({ queryKey: ['panel', 'config'], queryFn: ({ signal }) => manageApi.config(signal) });
  if (config.isPending) return <StateView kind="loading" />;
  if (config.isError) return <StateView kind="error" error={config.error} onRetry={() => void config.refetch()} />;
  return <SettingsForm config={config.data} />;
}

function SettingsForm({ config }: { config: TenantConfig }) {
  const { user } = useSession();
  const editable = canManage(user?.role);
  const queryClient = useQueryClient();
  const [low, setLow] = useState(String(config.lowStockMax));
  const [normal, setNormal] = useState(String(config.normalStockMax));
  const [catalog, setCatalog] = useState(config.catalogEnabled);
  const [mode, setMode] = useState<CheckoutMode>(config.checkoutMode);
  const [number, setNumber] = useState(config.whatsappNumber ?? '');
  const [message, setMessage] = useState(config.whatsappMessage ?? '');
  const [error, setError] = useState<string | null>(null);
  const save = useMutation({
    mutationFn: manageApi.updateConfig,
    onSuccess: (data) => queryClient.setQueryData(['panel', 'config'], data),
  });

  const submit = () => {
    const lowN = Number(low);
    const normalN = Number(normal);
    if (!Number.isInteger(lowN) || !Number.isInteger(normalN) || lowN < 0 || normalN <= lowN)
      return setError('El stock normal tiene que ser mayor que el bajo, y ambos enteros.');
    const digits = number.replace(/\D/g, '');
    // La API conserva el número guardado si no llega uno nuevo: no se puede borrar.
    if (mode === 'whatsapp' && !digits && config.whatsappNumber) return setError('El número de WhatsApp no se puede borrar; reemplazalo por otro.');
    if (mode === 'whatsapp' && digits && (digits.length < 8 || digits.length > 15))
      return setError('El WhatsApp va con código de país, entre 8 y 15 dígitos.');
    setError(null);
    save.mutate(
      {
        lowStockMax: lowN,
        normalStockMax: normalN,
        catalogEnabled: catalog,
        checkoutMode: mode,
        ...(digits ? { whatsappNumber: digits } : {}),
        whatsappMessage: message.trim(),
      },
      { onError: (err) => setError(manageErrorMessage(err)) },
    );
  };

  return (
    <Screen scroll>
      {config.subdomain ? <Text style={typography.caption}>Tu tienda: {config.subdomain}.piezify.com</Text> : null}
      <Card>
        <Text accessibilityRole="header" style={typography.label}>
          Niveles de stock
        </Text>
        <TextField label="Stock bajo hasta" value={low} onChangeText={setLow} keyboardType="number-pad" editable={editable} />
        <TextField label="Stock normal hasta" value={normal} onChangeText={setNormal} keyboardType="number-pad" editable={editable} />
      </Card>
      <Card>
        <View style={listStyles.between}>
          <Text style={[typography.label, { flex: 1 }]}>Catálogo público activo</Text>
          <Switch accessibilityLabel="Catálogo público activo" value={catalog} onValueChange={setCatalog} disabled={!editable} />
        </View>
        <Segmented label="Cómo compran tus clientes" options={MODES} value={mode} onChange={(v) => editable && setMode(v)} />
        {mode === 'mercadopago' ? (
          <Text style={typography.caption}>Mercado Pago requiere la cuenta conectada desde Piezify Web.</Text>
        ) : (
          <>
            <TextField label="WhatsApp (con código de país)" value={number} onChangeText={setNumber} keyboardType="phone-pad" editable={editable} />
            <TextField label="Saludo del pedido" value={message} onChangeText={setMessage} multiline maxLength={500} editable={editable} />
          </>
        )}
      </Card>
      <ErrorText message={error} />
      {save.isSuccess && !error ? <Text style={typography.caption}>Cambios guardados.</Text> : null}
      {editable ? <Button label="Guardar" loading={save.isPending} onPress={submit} /> : <Text style={typography.caption}>Solo un encargado puede editar la configuración.</Text>}
    </Screen>
  );
}
