import { Redirect, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { useSession } from '@/features/auth/session';
import { type Order, toAmount } from '@/features/panel/api';
import { type OrderAction, useOrder, useOrderAction } from '@/features/panel/hooks';
import { buyerName, formatDateTime, ORDER_STATUS_LABEL, orderErrorMessage } from '@/features/panel/labels';
import { formatPrice } from '@/features/storefront/format';
import { Button, Screen, StateView } from '@/shared/ui';
import { colors, radii, spacing, typography } from '@/shared/theme';

export default function OrderDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { status } = useSession();
  const order = useOrder(id);

  if (status === 'signedOut') return <Redirect href="/" />;
  if (order.isPending) return <StateView kind="loading" />;
  if (order.isError) return <StateView kind="error" error={order.error} onRetry={() => void order.refetch()} />;
  return <OrderView order={order.data} />;
}

const PROMPTS: Record<OrderAction, { title: string; message: string; confirm: string; destructive?: boolean }> = {
  confirm: { title: 'Confirmar pedido', message: 'La factura se va a generar automáticamente.', confirm: 'Confirmar y facturar' },
  fulfill: { title: 'Convertir a factura', message: 'Se va a generar la factura de este pedido.', confirm: 'Facturar' },
  cancel: { title: 'Cancelar pedido', message: 'Se va a restaurar el stock.', confirm: 'Cancelar pedido', destructive: true },
};

function OrderView({ order }: { order: Order }) {
  const { user } = useSession();
  const currency = user?.tenantCurrency;
  const action = useOrderAction(order);
  const [error, setError] = useState<string | null>(null);
  const money = (v: Order['total']) => formatPrice(toAmount(v), currency);
  const buyer = buyerName(order);

  const run = (kind: OrderAction) => {
    const p = PROMPTS[kind];
    Alert.alert(p.title, `${order.orderNumber}: ${p.message}`, [
      { text: 'Volver', style: 'cancel' },
      {
        text: p.confirm,
        style: p.destructive ? 'destructive' : 'default',
        onPress: () => {
          setError(null);
          action.mutate(kind, { onError: (err) => setError(orderErrorMessage(err)) });
        },
      },
    ]);
  };

  return (
    <Screen scroll>
      <Stack.Screen options={{ title: order.orderNumber }} />
      <View style={styles.card}>
        <Text style={typography.caption}>{formatDateTime(order.createdAt)}</Text>
        <Text style={typography.heading}>{ORDER_STATUS_LABEL[order.status] ?? order.status}</Text>
      </View>
      {buyer || order.buyerDoc || order.buyerPhone || order.buyerEmail ? (
        <View style={styles.card}>
          <Text accessibilityRole="header" style={typography.label}>
            Comprador
          </Text>
          {buyer ? <Text style={typography.body}>{buyer}</Text> : null}
          {order.buyerDoc ? <Text style={typography.body}>Doc: {order.buyerDoc}</Text> : null}
          {order.buyerPhone ? <Text style={typography.body}>Tel: {order.buyerPhone}</Text> : null}
          {order.buyerEmail ? <Text style={typography.body}>Email: {order.buyerEmail}</Text> : null}
        </View>
      ) : null}
      {order.source === 'storefront' ? (
        <View style={styles.card}>
          <Text accessibilityRole="header" style={typography.label}>
            Venta de la tienda
          </Text>
          <Text style={typography.body}>Pago: Mercado Pago, {order.paymentStatus === 'approved' ? 'acreditado' : order.paymentStatus ?? 'pendiente'}</Text>
          <Text style={typography.body}>
            {order.deliveryMethod === 'delivery' && order.deliveryAddress
              ? `Envío: ${order.deliveryAddress.street} ${order.deliveryAddress.number}${order.deliveryAddress.floorApt ? `, ${order.deliveryAddress.floorApt}` : ''} · CP ${order.deliveryAddress.postalCode}`
              : 'Retiro en el local'}
          </Text>
        </View>
      ) : null}
      <View style={styles.card}>
        {order.items?.map((item) => (
          <View key={item.id} style={styles.line} accessible>
            <Text style={[typography.body, styles.flex]}>
              {item.quantity} × {item.description}
            </Text>
            <Text style={typography.body}>{money(item.lineTotal)}</Text>
          </View>
        ))}
        <View style={styles.line}>
          <Text style={typography.caption}>Subtotal</Text>
          <Text style={typography.caption}>{money(order.subtotal)}</Text>
        </View>
        <View style={styles.line}>
          <Text style={typography.caption}>IVA ({toAmount(order.taxRate)}%)</Text>
          <Text style={typography.caption}>{money(order.taxAmount)}</Text>
        </View>
        <View style={styles.line}>
          <Text style={typography.heading}>Total</Text>
          <Text style={typography.heading}>{money(order.total)}</Text>
        </View>
      </View>
      {order.notes ? <Text style={typography.body}>Notas: {order.notes}</Text> : null}
      {error ? (
        <Text accessibilityLiveRegion="polite" style={[typography.body, styles.error]}>
          {error}
        </Text>
      ) : null}
      {order.status === 'pending' ? <Button label="Confirmar y facturar" loading={action.isPending} onPress={() => run('confirm')} /> : null}
      {order.status === 'confirmed' ? <Button label="Convertir a factura" loading={action.isPending} onPress={() => run('fulfill')} /> : null}
      {order.status === 'pending' || order.status === 'confirmed' ? (
        <Button label="Cancelar pedido" variant="destructive" disabled={action.isPending} onPress={() => run('cancel')} />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: radii.md, padding: spacing.lg, gap: spacing.xs },
  line: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md },
  flex: { flex: 1 },
  error: { color: colors.error },
});
