import { router } from 'expo-router';
import { memo, useDeferredValue, useState } from 'react';
import { FlatList, Image, Pressable, RefreshControl, StyleSheet, Text, TextInput, View } from 'react-native';
import { canManage } from '@/features/auth/roles';
import { useSession } from '@/features/auth/session';
import type { Product } from '@/features/panel/api';
import { useProducts } from '@/features/panel/hooks';
import { productPrice } from '@/features/panel/labels';
import { Button, StateView } from '@/shared/ui';
import { colors, MIN_TOUCH, radii, spacing, typography } from '@/shared/theme';

export default function Products() {
  const { user } = useSession();
  const [search, setSearch] = useState('');
  const q = useDeferredValue(search.trim());
  const products = useProducts(q);
  const items = products.data?.pages.flatMap((p) => p.data) ?? [];

  return (
    <View style={styles.flex}>
      <TextInput
        accessibilityLabel="Buscar productos"
        placeholder="Buscar por nombre o SKU"
        placeholderTextColor={colors.textMuted}
        value={search}
        onChangeText={setSearch}
        clearButtonMode="while-editing"
        autoCorrect={false}
        returnKeyType="search"
        style={styles.search}
      />
      {canManage(user?.role) ? (
        <View style={styles.actions}>
          <View style={styles.flex}>
            <Button label="Nuevo producto" onPress={() => router.push('/product/edit')} />
          </View>
          <View style={styles.flex}>
            <Button label="Carga masiva" variant="secondary" onPress={() => router.push('/bulk-upload')} />
          </View>
        </View>
      ) : null}
      <FlatList
        data={items}
        keyExtractor={(p) => p.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => <ProductRow product={item} currency={user?.tenantCurrency} />}
        onEndReachedThreshold={0.5}
        onEndReached={() => {
          if (products.hasNextPage && !products.isFetchingNextPage) void products.fetchNextPage();
        }}
        refreshControl={<RefreshControl refreshing={products.isRefetching} onRefresh={() => void products.refetch()} />}
        ListEmptyComponent={
          products.isPending ? (
            <StateView kind="loading" />
          ) : products.isError ? (
            <StateView kind="error" error={products.error} onRetry={() => void products.refetch()} />
          ) : (
            <StateView kind="empty" title={q ? 'Sin resultados' : 'Todavía no cargaste productos'} message={q ? `No encontramos «${q}».` : undefined} />
          )
        }
      />
    </View>
  );
}

const ProductRow = memo(function ProductRow({ product, currency }: { product: Product; currency: string | null | undefined }) {
  const g = product.globalReplacement;
  const stock = product.totalStock ?? product.stock;
  const price = productPrice(product, currency);
  const cover = g.imageUrl[0];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${g.name}, ${price}, stock ${stock}${product.active ? '' : ', inactivo'}`}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      onPress={() => router.push({ pathname: '/product/[id]', params: { id: product.id } })}
    >
      {cover ? <Image source={{ uri: cover }} style={styles.thumb} accessible={false} /> : <View style={[styles.thumb, styles.placeholder]} />}
      <View style={styles.info}>
        <Text style={typography.label} numberOfLines={2}>
          {g.name}
        </Text>
        {g.brand ? <Text style={typography.caption}>{g.brand.name}</Text> : null}
        <Text style={typography.body}>{price}</Text>
        <Text style={[typography.caption, stock <= 0 && styles.out]}>
          Stock {stock}
          {product.active ? '' : ' · Inactivo'}
        </Text>
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  search: {
    ...typography.body,
    minHeight: MIN_TOUCH,
    margin: spacing.lg,
    marginBottom: 0,
    paddingHorizontal: spacing.md,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  actions: { flexDirection: 'row', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingTop: spacing.md },
  list: { padding: spacing.lg, gap: spacing.md, flexGrow: 1 },
  row: { flexDirection: 'row', gap: spacing.md, backgroundColor: colors.surface, borderRadius: radii.md, padding: spacing.md },
  pressed: { opacity: 0.7 },
  thumb: { width: 72, height: 72, borderRadius: radii.sm, backgroundColor: colors.background },
  placeholder: { borderWidth: 1, borderColor: colors.border },
  info: { flex: 1, gap: spacing.xs },
  out: { color: colors.error },
});
