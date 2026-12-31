import { Stack, router, useLocalSearchParams } from 'expo-router';
import { memo, useCallback, useDeferredValue, useState } from 'react';
import { FlatList, Image, Pressable, RefreshControl, StyleSheet, Text, TextInput, View } from 'react-native';
import { cartActions, useCart } from '@/features/cart/cart-store';
import { formatPrice } from '@/features/storefront/format';
import { useStoreInfo, useStoreProducts } from '@/features/storefront/hooks';
import type { StorefrontProduct } from '@/features/storefront/types';
import { StateView } from '@/shared/ui';
import { colors, MIN_TOUCH, radii, spacing, typography } from '@/shared/theme';

export default function Catalog() {
  const { store } = useLocalSearchParams<{ store: string }>();
  const [search, setSearch] = useState('');
  const q = useDeferredValue(search.trim());
  const info = useStoreInfo(store);
  const products = useStoreProducts(store, q);
  const cart = useCart(store);
  const units = cart.reduce((sum, l) => sum + l.quantity, 0);
  const currency = info.data?.currencyCode;

  const onAdd = useCallback(
    (p: StorefrontProduct) => {
      // Con variantes hay que elegir en la ficha; sin variantes se agrega directo.
      if ((p.variantsCount ?? 1) > 1) {
        router.push({ pathname: '/store/[store]/p/[id]', params: { store, id: String(p.id) } });
        return;
      }
      cartActions.add(store, p.id, undefined);
    },
    [store],
  );

  const onOpen = useCallback(
    (p: StorefrontProduct) => router.push({ pathname: '/store/[store]/p/[id]', params: { store, id: String(p.id) } }),
    [store],
  );

  if (info.isPending) return <StateView kind="loading" />;
  if (info.isError) {
    if (info.error instanceof Error && 'status' in info.error && info.error.status === 404) {
      return <StateView kind="empty" title="Tienda no disponible" message="Revisá el nombre o volvé a intentar más tarde." />;
    }
    return <StateView kind="error" error={info.error} onRetry={() => void info.refetch()} />;
  }

  const items = products.data?.pages.flatMap((p) => p.data) ?? [];

  return (
    <View style={styles.flex}>
      <Stack.Screen
        options={{
          title: info.data.name,
          headerRight: () => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Carrito, ${units} ${units === 1 ? 'unidad' : 'unidades'}`}
              hitSlop={8}
              style={styles.cartButton}
              onPress={() => router.push({ pathname: '/store/[store]/cart', params: { store } })}
            >
              <Text style={typography.label}>Carrito{units ? ` (${units})` : ''}</Text>
            </Pressable>
          ),
        }}
      />
      <TextInput
        accessibilityLabel="Buscar productos"
        placeholder="Buscar productos"
        placeholderTextColor={colors.textMuted}
        value={search}
        onChangeText={setSearch}
        clearButtonMode="while-editing"
        autoCorrect={false}
        returnKeyType="search"
        style={styles.search}
      />
      <FlatList
        data={items}
        keyExtractor={(p) => String(p.id)}
        numColumns={2}
        columnWrapperStyle={styles.row}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => <ProductCard product={item} currency={currency} onAdd={onAdd} onOpen={onOpen} />}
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
            <StateView kind="empty" title={q ? 'Sin resultados' : 'Todavía no hay productos'} message={q ? `No encontramos «${q}».` : undefined} />
          )
        }
      />
    </View>
  );
}

const ProductCard = memo(function ProductCard({
  product,
  currency,
  onAdd,
  onOpen,
}: {
  product: StorefrontProduct;
  currency: string | null | undefined;
  onAdd: (p: StorefrontProduct) => void;
  onOpen: (p: StorefrontProduct) => void;
}) {
  const hasRange = product.maxPrice !== undefined && product.maxPrice > product.price;
  const price = `${hasRange ? 'Desde ' : ''}${formatPrice(product.price, currency)}`;
  const cover = product.imageUrl[0];
  const canQuickAdd = product.inStock && (product.variantsCount ?? 1) <= 1;
  return (
    <View style={styles.card}>
      <Pressable accessibilityRole="link" accessibilityLabel={`${product.name}, ${price}`} style={styles.open} onPress={() => onOpen(product)}>
      {cover ? (
        <Image source={{ uri: cover }} style={styles.image} accessibilityIgnoresInvertColors accessible={false} />
      ) : (
        <View style={[styles.image, styles.placeholder]} />
      )}
      <Text style={typography.label} numberOfLines={2}>
        {product.name}
      </Text>
      <Text style={typography.body}>{price}</Text>
      {!product.inStock ? <Text style={[typography.caption, styles.out]}>Sin stock</Text> : null}
      </Pressable>
      {canQuickAdd ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Agregar ${product.name} al carrito`}
          style={styles.add}
          onPress={() => onAdd(product)}
        >
          <Text style={[typography.label, { color: colors.onPrimary }]}>Agregar</Text>
        </Pressable>
      ) : null}
    </View>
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
  list: { padding: spacing.lg, gap: spacing.md, flexGrow: 1 },
  row: { gap: spacing.md },
  card: { flex: 1, backgroundColor: colors.surface, borderRadius: radii.md, padding: spacing.md, gap: spacing.xs },
  image: { width: '100%', aspectRatio: 1, borderRadius: radii.sm, backgroundColor: colors.background },
  open: { gap: spacing.xs },
  placeholder: { borderWidth: 1, borderColor: colors.border },
  out: { color: colors.error },
  add: {
    minHeight: MIN_TOUCH,
    marginTop: spacing.xs,
    borderRadius: radii.sm,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cartButton: { minHeight: MIN_TOUCH, justifyContent: 'center', paddingHorizontal: spacing.sm },
});
