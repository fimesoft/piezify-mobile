import { router } from 'expo-router';
import { memo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSession } from '@/features/auth/session';
import { type Order, type OrderStatus, toAmount } from '@/features/panel/api';
import { useOrders } from '@/features/panel/hooks';
import { buyerName, formatDateTime, ORDER_STATUS_LABEL } from '@/features/panel/labels';
import { formatPrice } from '@/features/storefront/format';
import { StateView } from '@/shared/ui';
import { colors, MIN_TOUCH, radii, spacing, typography } from '@/shared/theme';

const FILTERS: (OrderStatus | undefined)[] = [undefined, 'pending', 'confirmed', 'fulfilled', 'cancelled'];

export default function Orders() {
  const { user } = useSession();
  const [status, setStatus] = useState<OrderStatus | undefined>(undefined);
  const orders = useOrders(status, !!user?.tenantId);
  const items = orders.data?.pages.flatMap((p) => p.data) ?? [];

  if (user && !user.tenantId) {
    return <StateView kind="empty" title="Sin comercio asignado" message="Los pedidos se ven con un usuario del comercio." />;
  }

  return (
    <View style={styles.flex}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters} style={styles.filterBar}>
        {FILTERS.map((f) => {
          const selected = f === status;
          return (
            <Pressable
              key={f ?? 'all'}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              style={[styles.chip, selected && styles.chipSelected]}
              onPress={() => setStatus(f)}
            >
              <Text style={typography.label}>{f ? ORDER_STATUS_LABEL[f] : 'Todos'}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
      <FlatList
        data={items}
        keyExtractor={(o) => o.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => <OrderRow order={item} currency={user?.tenantCurrency} />}
        onEndReachedThreshold={0.5}
        onEndReached={() => {
          if (orders.hasNextPage && !orders.isFetchingNextPage) void orders.fetchNextPage();
        }}
        refreshControl={<RefreshControl refreshing={orders.isRefetching} onRefresh={() => void orders.refetch()} />}
        ListEmptyComponent={
          orders.isPending ? (
            <StateView kind="loading" />
          ) : orders.isError ? (
            <StateView kind="error" error={orders.error} onRetry={() => void orders.refetch()} />
          ) : (
            <StateView
              kind="empty"
              title={status ? 'Sin pedidos con este estado' : 'Todavía no hay pedidos'}
              message={status ? undefined : 'Cuando ingresen, van a aparecer acá.'}
            />
          )
        }
      />
    </View>
  );
}

const OrderRow = memo(function OrderRow({ order, currency }: { order: Order; currency: string | null | undefined }) {
  const buyer = buyerName(order) || 'Sin comprador';
  const total = formatPrice(toAmount(order.total), currency);
  const label = ORDER_STATUS_LABEL[order.status] ?? order.status;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Pedido ${order.orderNumber}, ${buyer}, ${total}, ${label}`}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      onPress={() => router.push({ pathname: '/order/[id]', params: { id: order.id } })}
    >
      <View style={styles.rowTop}>
        <Text style={typography.label}>{order.orderNumber}</Text>
        <Text style={typography.label}>{total}</Text>
      </View>
      <Text style={typography.body}>{buyer}</Text>
      <View style={styles.rowTop}>
        <Text style={typography.caption}>{formatDateTime(order.createdAt)}</Text>
        <Text style={[typography.caption, order.status === 'pending' && styles.pending]}>{label}</Text>
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  filterBar: { flexGrow: 0 },
  filters: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, gap: spacing.sm },
  chip: {
    minHeight: MIN_TOUCH,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipSelected: { borderColor: colors.primary, backgroundColor: colors.primarySubtle },
  list: { padding: spacing.lg, gap: spacing.md, flexGrow: 1 },
  row: { backgroundColor: colors.surface, borderRadius: radii.md, padding: spacing.md, gap: spacing.xs },
  pressed: { opacity: 0.7 },
  rowTop: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.sm },
  pending: { color: colors.primaryPressed, fontWeight: '600' },
});
