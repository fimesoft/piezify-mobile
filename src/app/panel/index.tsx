import { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSession } from '@/features/auth/session';
import { useDashboard, useSales } from '@/features/panel/hooks';
import { formatPrice } from '@/features/storefront/format';
import { StateView } from '@/shared/ui';
import { colors, MIN_TOUCH, radii, spacing, typography } from '@/shared/theme';

const HIDDEN = '••••••';

export default function Home() {
  const { user } = useSession();
  const stats = useDashboard();
  const sales = useSales(30);
  // Como en la web, los importes sensibles se pueden ocultar (p. ej. al mostrar la pantalla).
  const [hidden, setHidden] = useState(false);
  const currency = user?.tenantCurrency;

  if (stats.isPending) return <StateView kind="loading" />;
  if (stats.isError) return <StateView kind="error" error={stats.error} onRetry={() => void stats.refetch()} />;

  const r = stats.data.replacements;
  const o = stats.data.orders;
  const money = (value: number | undefined) => (hidden ? HIDDEN : formatPrice(value ?? 0, currency));
  const salesTotal = sales.data?.reduce((sum, d) => sum + Number(d.total || 0), 0);
  const margin = r.profitMargin;

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
      refreshControl={
        <RefreshControl
          refreshing={stats.isRefetching}
          onRefresh={() => {
            void stats.refetch();
            void sales.refetch();
          }}
        />
      }
    >
      <Pressable
        accessibilityRole="switch"
        accessibilityState={{ checked: hidden }}
        accessibilityLabel="Ocultar importes"
        style={styles.toggle}
        onPress={() => setHidden((v) => !v)}
      >
        <Text style={typography.label}>{hidden ? 'Mostrar importes' : 'Ocultar importes'}</Text>
      </Pressable>
      <Metric label="Ventas de los últimos 30 días" value={sales.data ? money(salesTotal) : sales.isError ? 'No disponible' : '…'} />
      <Metric
        label="Capital invertido"
        value={money(r.capitalInvested)}
        sub={r.withoutCost ? `${r.withoutCost} ${r.withoutCost === 1 ? 'producto' : 'productos'} sin costo` : undefined}
      />
      <Metric label="Valor de ventas" value={money(r.potentialSalesValue)} />
      <Metric
        label="Margen de ganancias"
        value={money(margin?.amount)}
        sub={margin?.percentage == null ? 'Sin costos cargados' : `${margin.percentage.toLocaleString('es-AR', { maximumFractionDigits: 1 })} %`}
      />
      <Metric
        label="Cantidad de artículos"
        value={(r.totalStock ?? 0).toLocaleString('es-AR')}
        sub={`en ${r.total.toLocaleString('es-AR')} ${r.total === 1 ? 'producto' : 'productos'}`}
      />
      <View style={styles.card} accessible>
        <Text style={typography.caption}>Pedidos</Text>
        <Text style={typography.body}>
          {o.pending} pendientes · {o.confirmed} confirmados · {o.fulfilled} facturados · {o.cancelled} cancelados
        </Text>
      </View>
    </ScrollView>
  );
}

function Metric({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <View style={styles.card} accessible accessibilityLabel={[label, value === HIDDEN ? 'oculto' : value, sub].filter(Boolean).join(', ')}>
      <Text style={typography.caption}>{label}</Text>
      <Text style={typography.heading}>{value}</Text>
      {sub ? <Text style={typography.caption}>{sub}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.md },
  card: { backgroundColor: colors.surface, borderRadius: radii.md, padding: spacing.lg, gap: spacing.xs },
  toggle: { alignSelf: 'flex-end', minHeight: MIN_TOUCH, justifyContent: 'center', paddingHorizontal: spacing.sm },
});
