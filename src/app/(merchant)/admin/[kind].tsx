import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useDeferredValue, useState } from 'react';
import { Alert, FlatList, RefreshControl, Text, TextInput, View } from 'react-native';
import { isGod } from '@/features/auth/roles';
import { useSession } from '@/features/auth/session';
import { manageApi } from '@/features/manage/api';
import { manageErrorMessage } from '@/features/manage/errors';
import { ErrorText, listStyles } from '@/features/manage/ui';
import { Button, StateView } from '@/shared/ui';
import { colors, MIN_TOUCH, radii, spacing, typography } from '@/shared/theme';

type Kind = 'countries' | 'brands' | 'product-types';
interface Row {
  id: number;
  title: string;
  detail: string;
}
const PAGE = 30;

const SOURCES: Record<Kind, { title: string; load: (search: string, page: number, signal: AbortSignal) => Promise<{ rows: Row[]; totalPages: number }>; remove: (id: number) => Promise<unknown> }> = {
  countries: {
    title: 'Países',
    load: async (search, page, signal) => {
      const r = await manageApi.countries({ search: search || undefined, page, limit: PAGE }, signal);
      return { totalPages: r.totalPages, rows: r.data.map((c) => ({ id: c.id, title: `${c.name} (${c.code})`, detail: [c.currencyCode, c.active ? 'Activo' : 'Inactivo'].filter(Boolean).join(' · ') })) };
    },
    remove: manageApi.deleteCountry,
  },
  brands: {
    title: 'Marcas',
    load: async (search, page, signal) => {
      const r = await manageApi.brands({ search: search || undefined, page, limit: PAGE }, signal);
      return { totalPages: r.totalPages, rows: r.data.map((b) => ({ id: b.id, title: b.name, detail: b.isActive ? 'Activa' : 'Inactiva' })) };
    },
    remove: manageApi.deleteBrand,
  },
  'product-types': {
    title: 'Tipos de producto',
    load: async (search, page, signal) => {
      const r = await manageApi.productTypes({ search: search || undefined, page, limit: PAGE }, signal);
      return { totalPages: r.totalPages, rows: r.data.map((t) => ({ id: t.id, title: t.name, detail: [t.isSystem ? 'Del sistema' : null, t.isActive ? 'Activo' : 'Inactivo'].filter(Boolean).join(' · ') })) };
    },
    remove: manageApi.deleteProductType,
  },
};

const isKind = (v: string | undefined): v is Kind => v === 'countries' || v === 'brands' || v === 'product-types';

export default function AdminList() {
  const { kind } = useLocalSearchParams<{ kind: string }>();
  const { user } = useSession();
  if (!isGod(user?.role)) return <StateView kind="empty" title="Solo para administradores" />;
  if (!isKind(kind)) return <StateView kind="empty" title="Sección inexistente" />;
  return <AdminListOf kind={kind} />;
}

function AdminListOf({ kind }: { kind: Kind }) {
  const source = SOURCES[kind];
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const q = useDeferredValue(search.trim());
  const [error, setError] = useState<string | null>(null);
  const list = useInfiniteQuery({
    queryKey: ['panel', 'admin', kind, q],
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) => source.load(q, pageParam, signal),
    getNextPageParam: (last, pages) => (pages.length < last.totalPages ? pages.length + 1 : undefined),
  });
  const remove = useMutation({ mutationFn: source.remove, onSettled: () => queryClient.invalidateQueries({ queryKey: ['panel', 'admin', kind] }) });

  return (
    <FlatList
      data={list.data?.pages.flatMap((p) => p.rows) ?? []}
      keyExtractor={(r) => String(r.id)}
      contentContainerStyle={listStyles.list}
      contentInsetAdjustmentBehavior="automatic"
      ListHeaderComponent={
        <View style={{ gap: spacing.md }}>
          <Stack.Screen options={{ title: source.title }} />
          <TextInput
            accessibilityLabel={`Buscar ${source.title.toLowerCase()}`}
            placeholder="Buscar"
            placeholderTextColor={colors.textMuted}
            value={search}
            onChangeText={setSearch}
            autoCorrect={false}
            style={{ ...typography.body, minHeight: MIN_TOUCH, paddingHorizontal: spacing.md, borderRadius: radii.sm, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface }}
          />
          <ErrorText message={error} />
        </View>
      }
      renderItem={({ item }) => (
        <View style={[listStyles.row, listStyles.between]}>
          <View style={{ flex: 1 }}>
            <Text style={typography.label}>{item.title}</Text>
            <Text style={typography.caption}>{item.detail}</Text>
          </View>
          <Button
            label="Eliminar"
            variant="secondary"
            disabled={remove.isPending}
            onPress={() =>
              Alert.alert('Eliminar', item.title, [
                { text: 'Volver', style: 'cancel' },
                {
                  text: 'Eliminar',
                  style: 'destructive',
                  onPress: () => {
                    setError(null);
                    remove.mutate(item.id, { onError: (err) => setError(manageErrorMessage(err)) });
                  },
                },
              ])
            }
          />
        </View>
      )}
      onEndReachedThreshold={0.5}
      onEndReached={() => {
        if (list.hasNextPage && !list.isFetchingNextPage) void list.fetchNextPage();
      }}
      refreshControl={<RefreshControl refreshing={list.isRefetching} onRefresh={() => void list.refetch()} />}
      ListEmptyComponent={
        list.isPending ? (
          <StateView kind="loading" />
        ) : list.isError ? (
          <StateView kind="error" error={list.error} onRetry={() => void list.refetch()} />
        ) : (
          <StateView kind="empty" title="Sin resultados" />
        )
      }
    />
  );
}
