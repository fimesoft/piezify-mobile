import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { useSession } from '@/features/auth/session';
import { manageApi } from '@/features/manage/api';
import { manageErrorMessage } from '@/features/manage/errors';
import { Card, ErrorText, listStyles } from '@/features/manage/ui';
import { toAmount } from '@/features/panel/api';
import { buyerName, formatDateTime } from '@/features/panel/labels';
import { formatPrice } from '@/features/storefront/format';
import { Button, Screen, StateView } from '@/shared/ui';
import { typography } from '@/shared/theme';

const PAYMENT_LABEL: Record<string, string> = { cash: 'Efectivo', transfer: 'Transferencia', card: 'Tarjeta', mercadopago: 'Mercado Pago' };

export default function InvoiceDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useSession();
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const invoice = useQuery({ queryKey: ['panel', 'invoices', 'detail', id], queryFn: ({ signal }) => manageApi.invoice(id, signal) });
  const cancel = useMutation({
    mutationFn: () => manageApi.cancelInvoice(id),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['panel'] }),
  });

  if (invoice.isPending) return <StateView kind="loading" />;
  if (invoice.isError) return <StateView kind="error" error={invoice.error} onRetry={() => void invoice.refetch()} />;
  const inv = invoice.data;
  const money = (v: typeof inv.total) => formatPrice(toAmount(v), user?.tenantCurrency);
  const cancelled = inv.status === 'cancelled';

  return (
    <Screen scroll>
      <Stack.Screen options={{ title: inv.invoiceNumber }} />
      <Card>
        <Text style={typography.caption}>{formatDateTime(inv.issuedAt)}</Text>
        <Text style={typography.heading}>{cancelled ? 'Anulada' : 'Emitida'}</Text>
        <Text style={typography.body}>Pago: {PAYMENT_LABEL[inv.paymentMethod] ?? inv.paymentMethod}</Text>
        <Text style={typography.body}>Comprador: {buyerName(inv) || 'Consumidor final'}</Text>
        {inv.buyerDoc ? <Text style={typography.body}>Doc: {inv.buyerDoc}</Text> : null}
      </Card>
      <Card>
        {inv.items?.map((item) => (
          <View key={item.id} style={listStyles.between} accessible>
            <Text style={[typography.body, { flex: 1 }]}>
              {item.quantity} × {item.description}
            </Text>
            <Text style={typography.body}>{money(item.lineTotal)}</Text>
          </View>
        ))}
        <View style={listStyles.between}>
          <Text style={typography.caption}>IVA ({toAmount(inv.taxRate)}%)</Text>
          <Text style={typography.caption}>{money(inv.taxAmount)}</Text>
        </View>
        <View style={listStyles.between}>
          <Text style={typography.heading}>Total</Text>
          <Text style={typography.heading}>{money(inv.total)}</Text>
        </View>
      </Card>
      {inv.notes ? <Text style={typography.body}>Notas: {inv.notes}</Text> : null}
      <ErrorText message={error} />
      {!cancelled ? (
        <Button
          label="Anular factura"
          variant="destructive"
          loading={cancel.isPending}
          onPress={() =>
            Alert.alert('Anular factura', `${inv.invoiceNumber}: se va a restaurar el stock.`, [
              { text: 'Volver', style: 'cancel' },
              {
                text: 'Anular',
                style: 'destructive',
                onPress: () => {
                  setError(null);
                  cancel.mutate(undefined, { onError: (err) => setError(manageErrorMessage(err)) });
                },
              },
            ])
          }
        />
      ) : null}
    </Screen>
  );
}
