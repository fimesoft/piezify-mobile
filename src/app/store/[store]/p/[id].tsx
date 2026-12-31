import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { AccessibilityInfo, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { cartActions } from '@/features/cart/cart-store';
import { formatPrice, optionLabel, variationNames } from '@/features/storefront/format';
import { useStoreInfo, useStoreProduct } from '@/features/storefront/hooks';
import { Button, StateView } from '@/shared/ui';
import { colors, MIN_TOUCH, radii, spacing, typography } from '@/shared/theme';

export default function StoreProduct() {
  const { store, id } = useLocalSearchParams<{ store: string; id: string }>();
  const info = useStoreInfo(store);
  const product = useStoreProduct(store, Number(id));
  // Sin variante elegida de entrada, como en la web: el cliente decide la opción antes de agregar.
  const [selectedId, setSelectedId] = useState<number | null>(null);

  if (product.isPending) return <StateView kind="loading" />;
  if (product.isError) return <StateView kind="error" error={product.error} onRetry={() => void product.refetch()} />;

  const p = product.data;
  const currency = info.data?.currencyCode;
  const variants = p.variants?.length ? p.variants : undefined;
  const selected = variants?.find((v) => v.id === selectedId) ?? null;
  const from = !selected && p.maxPrice !== undefined && p.maxPrice > p.price;
  const price = `${from ? 'Desde ' : ''}${formatPrice(selected?.price ?? p.price, currency)}`;
  const canBuy = variants ? !!selected?.inStock : p.inStock;
  const names = variants?.[0] ? variationNames(variants[0].attributes) : '';

  const add = () => {
    cartActions.add(store, p.id, selected?.id);
    AccessibilityInfo.announceForAccessibility(`${p.name} agregado al carrito`);
    router.back();
  };

  return (
    <View style={styles.flex}>
      <Stack.Screen options={{ title: '' }} />
      <ScrollView contentContainerStyle={styles.content}>
        {p.imageUrl.length ? (
          <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} accessibilityLabel={`${p.imageUrl.length} fotos`}>
            {p.imageUrl.map((uri) => (
              <Image key={uri} source={{ uri }} style={styles.image} accessible={false} />
            ))}
          </ScrollView>
        ) : null}
        <Text accessibilityRole="header" style={typography.title}>
          {p.name}
        </Text>
        {p.brand ? <Text style={typography.caption}>{p.brand.name}</Text> : null}
        <Text style={typography.heading}>{price}</Text>
        {!p.inStock ? <Text style={[typography.label, styles.out]}>Sin stock</Text> : null}
        {variants ? (
          <View style={styles.options} accessibilityRole="radiogroup" accessibilityLabel={names || 'Opciones'}>
            {names ? <Text style={typography.label}>{names}</Text> : null}
            <View style={styles.optionList}>
              {variants.map((v) => {
                const active = v.id === selectedId;
                const label = optionLabel(v.attributes);
                return (
                  <Pressable
                    key={v.id}
                    accessibilityRole="radio"
                    accessibilityLabel={v.inStock ? label : `${label}, agotado`}
                    accessibilityState={{ checked: active, disabled: !v.inStock }}
                    disabled={!v.inStock}
                    style={[styles.option, active && styles.optionActive, !v.inStock && styles.optionOff]}
                    onPress={() => setSelectedId(v.id)}
                  >
                    <Text style={[typography.label, !v.inStock && styles.strike]}>{label}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : null}
      </ScrollView>
      <View style={styles.footer}>
        <Button
          label={canBuy ? 'Agregar al carrito' : variants && p.inStock ? 'Elegí una opción' : 'Sin stock'}
          disabled={!canBuy}
          onPress={add}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.sm },
  image: { width: 340, aspectRatio: 1, borderRadius: radii.md, marginRight: spacing.sm, backgroundColor: colors.surface },
  out: { color: colors.error },
  options: { gap: spacing.sm, marginTop: spacing.md },
  optionList: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  option: {
    minHeight: MIN_TOUCH,
    minWidth: MIN_TOUCH,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  optionActive: { borderColor: colors.primary, borderWidth: 2, backgroundColor: colors.primarySubtle },
  optionOff: { opacity: 0.5 },
  strike: { textDecorationLine: 'line-through' },
  footer: { padding: spacing.lg, borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.border, backgroundColor: colors.surface },
});
