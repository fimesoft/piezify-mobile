import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { cartActions, type CartLine, MAX_QTY, useCart } from '@/features/cart/cart-store';
import { useQuote } from '@/features/cart/use-quote';
import { formatPrice } from '@/features/storefront/format';
import { useStoreInfo } from '@/features/storefront/hooks';
import type { QuoteLine } from '@/features/storefront/types';
import { Button, describeError, Screen, StateView } from '@/shared/ui';
import { colors, MIN_TOUCH, radii, spacing, typography } from '@/shared/theme';

const UNDO_MS = 6000;

function lineStatusText(line: QuoteLine | undefined) {
  if (!line) return null;
  if (line.status === 'unavailable') return 'Ya no está disponible';
  if (line.status === 'insufficient_stock') return `Solo quedan ${line.available ?? 0}`;
  return null;
}

export default function Cart() {
  const { store } = useLocalSearchParams<{ store: string }>();
  const lines = useCart(store);
  const info = useStoreInfo(store);
  const quote = useQuote(store, lines);
  const currency = info.data?.currencyCode;
  const [removed, setRemoved] = useState<{ line: CartLine; index: number; name: string } | null>(null);
  const undoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (undoTimer.current) clearTimeout(undoTimer.current);
  }, []);

  const remove = (index: number, name: string) => {
    const result = cartActions.remove(store, index);
    if (!result) return;
    setRemoved({ ...result, name });
    AccessibilityInfo.announceForAccessibility(`${name} quitado del carrito`);
    if (undoTimer.current) clearTimeout(undoTimer.current);
    undoTimer.current = setTimeout(() => setRemoved(null), UNDO_MS);
  };

  const undo = () => {
    if (!removed) return;
    // Restaura variante y cantidad exactas; el cambio de líneas dispara una nueva cotización.
    cartActions.restore(store, removed);
    setRemoved(null);
  };

  if (!lines.length && !removed) {
    return <StateView kind="empty" title="Tu carrito está vacío" message="Agregá productos desde el catálogo." />;
  }

  return (
    <Screen>
      <FlatList
        data={lines}
        keyExtractor={(l) => `${l.id}:${l.variantId ?? ''}`}
        contentContainerStyle={styles.list}
        renderItem={({ item, index }) => {
          // Mientras se recotiza, la cotización mostrada es la del carrito anterior: se busca por producto, no por posición.
          const q = quote.isPlaceholderData
            ? quote.data?.lines.find((l) => l.id === item.id && (item.variantId === undefined || l.variantId === item.variantId))
            : quote.data?.lines[index];
          const name = q?.name ?? `Producto ${item.id}`;
          const warning = lineStatusText(q);
          return (
            <View style={styles.line}>
              <Text style={typography.label}>{name}</Text>
              {q?.attributes ? <Text style={typography.caption}>{Object.values(q.attributes).join(' · ')}</Text> : null}
              {q?.lineTotal !== undefined ? <Text style={typography.body}>{formatPrice(q.lineTotal, currency)}</Text> : null}
              {warning ? <Text style={[typography.caption, styles.warning]}>{warning}</Text> : null}
              <View style={styles.controls}>
                <Stepper
                  label={name}
                  value={item.quantity}
                  onChange={(qty) => cartActions.setQuantity(store, index, qty)}
                />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Quitar ${name}`}
                  style={styles.remove}
                  onPress={() => remove(index, name)}
                >
                  <Text style={[typography.label, styles.warning]}>Quitar</Text>
                </Pressable>
              </View>
            </View>
          );
        }}
      />
      {removed ? (
        <View style={styles.undo} accessibilityLiveRegion="polite">
          <Text style={[typography.body, styles.undoText]} numberOfLines={1}>
            Quitaste {removed.name}
          </Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Deshacer" style={styles.undoButton} onPress={undo}>
            <Text style={[typography.label, styles.undoAction]}>Deshacer</Text>
          </Pressable>
        </View>
      ) : null}
      <View style={styles.footer}>
        {quote.isError ? <Text style={[typography.caption, styles.warning]}>{describeError(quote.error).message}</Text> : null}
        <Text style={typography.heading} accessibilityLiveRegion="polite">
          Total {quote.data ? formatPrice(quote.data.total, currency) : '—'}
          {quote.isFetching ? ' · actualizando' : ''}
        </Text>
        <Button
          label="Continuar"
          disabled={!quote.canCheckout}
          accessibilityHint="Se habilita cuando el precio y el stock están confirmados"
          onPress={() => router.push({ pathname: '/store/[store]/contact', params: { store } })}
        />
      </View>
    </Screen>
  );
}

function Stepper({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <View
      style={styles.stepper}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={`Cantidad de ${label}`}
      accessibilityValue={{ min: 1, max: MAX_QTY, now: value }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => onChange(e.nativeEvent.actionName === 'increment' ? value + 1 : value - 1)}
    >
      <Pressable style={styles.step} onPress={() => onChange(value - 1)} disabled={value <= 1}>
        <Text style={typography.heading}>−</Text>
      </Pressable>
      <Text style={typography.label}>{value}</Text>
      <Pressable style={styles.step} onPress={() => onChange(value + 1)} disabled={value >= MAX_QTY}>
        <Text style={typography.heading}>+</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.md },
  line: { backgroundColor: colors.surface, borderRadius: radii.md, padding: spacing.md, gap: spacing.xs },
  warning: { color: colors.error },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  step: { width: MIN_TOUCH, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center', borderRadius: radii.sm, borderWidth: 1, borderColor: colors.border },
  remove: { minHeight: MIN_TOUCH, justifyContent: 'center', paddingHorizontal: spacing.sm },
  undo: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.text, borderRadius: radii.md, paddingLeft: spacing.md },
  undoText: { flex: 1, color: colors.surface },
  undoButton: { minHeight: MIN_TOUCH, justifyContent: 'center', paddingHorizontal: spacing.md },
  undoAction: { color: colors.primary },
  footer: { gap: spacing.sm },
});
