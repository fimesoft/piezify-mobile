import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, RefreshControl, Text, View } from 'react-native';
import { useSession } from '@/features/auth/session';
import { type Invoice, manageApi } from '@/features/manage/api';
import { Card, listStyles, Segmented } from '@/features/manage/ui';
import { toAmount } from '@/features/panel/api';
import { buyerName, formatDateTime } from '@/features/panel/labels';
import { formatPrice } from '@/features/storefront/format';
import { StateView } from '@/shared/ui';
import { typography } from '@/shared/theme';

const PAGE = 20;
type Range = '7' | '30' | '90';
const RANGES: readonly { value: Range; label: string }[] = [
  { value: '7', label: '7 días' },
  { value: '30', label: '30 días' },
  { value: '90', label: '90 días' },
];

const isoDay = (d: Date) => d.toISOString().slice(0, 10);

export default function Invoices() {
  const { user } = useSession();
  const currency = user?.tenantCurrency;
  const [range, setRange] = useState<Range>('30');
  const [now] = useState(() => Date.now());
  const to = isoDay(new Date(now));
  const from = isoDay(new Date(now - Number(range) * 86_400_000));

  const summary = useQuery({
    queryKey: ['panel', 'invoices', 'summary', from, to],
    queryFn: ({ signal }) => manageApi.invoiceSummary(from, to, signal),
    enabled: !!user?.tenantId,
  });
  const list = useInfiniteQuery({
    queryKey: ['panel', 'invoices', 'list', from, to],
    enabled: !!user?.tenantId,
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) => manageApi.invoices({ from, to, page: pageParam, limit: PAGE }, signal),
    getNextPageParam: (last, pages) => (pages.length * PAGE < last.total ? pages.length + 1 : undefined),
  });
  const items = list.data?.pages.flatMap((p) => p.data) ?? [];

  if (user && !user.tenantId) {
    return <StateView kind="empty" title="Sin comercio asignado" message="Las operaciones se ven con un usuario del comercio." />;
  }

  return (
    <FlatList
      data={items}
      keyExtractor={(i) => i.id}
      contentContainerStyle={listStyles.list}
      contentInsetAdjustmentBehavior="automatic"
      ListHeaderComponent={
        <View style={{ gap: 12 }}>
          <Segmented label="Período" options={RANGES} value={range} onChange={setRange} />
          <Card>
            <Text style={typography.caption}>Facturado</Text>
            <Text style={typography.heading}>{summary.data ? formatPrice(summary.data.total, currency) : summary.isError ? 'No disponible' : '…'}</Text>
            {summary.data ? <Text style={typography.caption}>{summary.data.count} operaciones</Text> : null}
          </Card>
        </View>
      }
      renderItem={({ item }) => <InvoiceRow invoice={item} currency={currency} />}
      onEndReachedThreshold={0.5}
      onEndReached={() => {
        if (list.hasNextPage && !list.isFetchingNextPage) void list.fetchNextPage();
      }}
      refreshControl={
        <RefreshControl
          refreshing={list.isRefetching}
          onRefresh={() => {
            void list.refetch();
            void summary.refetch();
          }}
        />
      }
      ListEmptyComponent={
        list.isPending ? (
          <StateView kind="loading" />
        ) : list.isError ? (
          <StateView kind="error" error={list.error} onRetry={() => void list.refetch()} />
        ) : (
          <StateView kind="empty" title="Sin operaciones en el período" />
        )
      }
    />
  );
}

function InvoiceRow({ invoice, currency }: { invoice: Invoice; currency: string | null | undefined }) {
  const total = formatPrice(toAmount(invoice.total), currency);
  const cancelled = invoice.status === 'cancelled';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Factura ${invoice.invoiceNumber}, ${total}${cancelled ? ', anulada' : ''}`}
      style={({ pressed }) => [listStyles.row, pressed && listStyles.pressed]}
      onPress={() => router.push({ pathname: '/invoices/[id]', params: { id: invoice.id } })}
    >
      <View style={listStyles.between}>
        <Text style={typography.label}>{invoice.invoiceNumber}</Text>
        <Text style={typography.label}>{total}</Text>
      </View>
      <Text style={typography.caption}>
        {formatDateTime(invoice.issuedAt)} · {buyerName(invoice) || 'Consumidor final'}
        {cancelled ? ' · Anulada' : ''}
      </Text>
    </Pressable>
  );
}
