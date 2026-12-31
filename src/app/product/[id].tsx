import { Redirect, Stack, useLocalSearchParams } from 'expo-router';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSession } from '@/features/auth/session';
import { toAmount } from '@/features/panel/api';
import { useProduct } from '@/features/panel/hooks';
import { productPrice } from '@/features/panel/labels';
import { formatPrice, optionLabel } from '@/features/storefront/format';
import { StateView } from '@/shared/ui';
import { colors, radii, spacing, typography } from '@/shared/theme';

export default function ProductDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user, status } = useSession();
  const product = useProduct(id);
  const currency = user?.tenantCurrency;

  if (status === 'signedOut') return <Redirect href="/" />;
  if (product.isPending) return <StateView kind="loading" />;
  if (product.isError) return <StateView kind="error" error={product.error} onRetry={() => void product.refetch()} />;

  const p = product.data;
  const g = p.globalReplacement;
  const variants = p.variants?.filter((v) => Object.keys(v.attributes).length > 0) ?? [];

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: g.name }} />
      {g.imageUrl.length ? (
        <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false}>
          {g.imageUrl.map((uri) => (
            <Image key={uri} source={{ uri }} style={styles.image} accessible={false} />
          ))}
        </ScrollView>
      ) : null}
      <View style={styles.card}>
        <Text accessibilityRole="header" style={typography.heading}>
          {g.name}
        </Text>
        <Text style={typography.caption}>{[g.brand?.name, g.productType?.name, g.sku && `SKU ${g.sku}`].filter(Boolean).join(' · ')}</Text>
        <Text style={typography.heading}>{productPrice(p, currency)}</Text>
        <Text style={typography.body}>
          Stock {p.totalStock ?? p.stock}
          {p.branch ? ` en ${p.branch.name}` : ''}
          {p.active ? '' : ' · Inactivo'}
        </Text>
      </View>
      {variants.length ? (
        <View style={styles.card}>
          <Text accessibilityRole="header" style={typography.label}>
            Variantes
          </Text>
          {variants.map((v) => (
            <View key={v.id} style={styles.line} accessible>
              <Text style={[typography.body, styles.flex]}>
                {optionLabel(v.attributes)}
                {v.active ? '' : ' (inactiva)'}
              </Text>
              <Text style={typography.body}>
                {formatPrice(toAmount(v.price), currency)} · {v.stock} u.
              </Text>
            </View>
          ))}
        </View>
      ) : null}
      <Text style={[typography.caption, styles.center]}>La edición de productos llega en la próxima etapa; mientras tanto, usá Piezify Web.</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.md },
  image: { width: 320, aspectRatio: 1, borderRadius: radii.md, marginRight: spacing.sm, backgroundColor: colors.surface },
  card: { backgroundColor: colors.surface, borderRadius: radii.md, padding: spacing.lg, gap: spacing.xs },
  line: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md },
  flex: { flex: 1 },
  center: { textAlign: 'center' },
});
