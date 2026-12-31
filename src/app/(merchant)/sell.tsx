import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useDeferredValue, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { canManage } from '@/features/auth/roles';
import { useSession } from '@/features/auth/session';
import { manageApi, type PaymentMethod } from '@/features/manage/api';
import { manageErrorMessage } from '@/features/manage/errors';
import { ApiError } from '@/shared/api/errors';
import { Card, ErrorText, listStyles, Segmented } from '@/features/manage/ui';
import { type Product, toAmount } from '@/features/panel/api';
import { useProducts } from '@/features/panel/hooks';
import { formatPrice, optionLabel } from '@/features/storefront/format';
import { Button, Screen, StateView, TextField } from '@/shared/ui';
import { colors, MIN_TOUCH, radii, spacing, typography } from '@/shared/theme';

interface Line {
  replacementId: string;
  description: string;
  unitPrice: number;
  stock: number;
  quantity: number;
}

const PAYMENT: readonly { value: PaymentMethod; label: string }[] = [
  { value: 'cash', label: 'Efectivo' },
  { value: 'transfer', label: 'Transferencia' },
  { value: 'card', label: 'Tarjeta' },
];

/** Opciones vendibles de un producto: cada variante es una fila de inventario propia. */
function sellables(p: Product) {
  const name = p.globalReplacement.name;
  const variants = p.variants?.filter((v) => v.active && Object.keys(v.attributes).length > 0) ?? [];
  if (!variants.length) return [{ replacementId: p.id, description: name, unitPrice: toAmount(p.price), stock: p.stock }];
  return variants.map((v) => ({
    replacementId: v.id,
    description: `${name} - ${optionLabel(v.attributes)}`,
    unitPrice: toAmount(v.price),
    stock: v.stock,
  }));
}

export default function Sell() {
  const { user } = useSession();
  const queryClient = useQueryClient();
  const currency = user?.tenantCurrency;
  const [search, setSearch] = useState('');
  const q = useDeferredValue(search.trim());
  const products = useProducts(q);
  const [lines, setLines] = useState<Line[]>([]);
  const [buyer, setBuyer] = useState({ name: '', lastname: '', doc: '', phone: '' });
  const [payment, setPayment] = useState<PaymentMethod>('cash');
  const [taxText, setTaxText] = useState('0');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  // La API no es idempotente: una factura nunca se reintenta sola.
  const create = useMutation({
    mutationFn: manageApi.createInvoice,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['panel'] }),
  });

  if (!canManage(user?.role)) {
    return <StateView kind="empty" title="Sin permiso para facturar" message="Pedile a un encargado que emita la factura." />;
  }
  if (!user?.tenantId) {
    return <StateView kind="empty" title="Sin comercio asignado" message="Para facturar, ingresá con un usuario del comercio." />;
  }

  if (create.data) {
    return (
      <Screen scroll>
        <Text accessibilityRole="header" style={typography.title}>
          Venta registrada
        </Text>
        <Text style={typography.body}>
          Factura {create.data.invoiceNumber} por {formatPrice(toAmount(create.data.total), currency)}.
        </Text>
        <Button
          label="Nueva venta"
          onPress={() => {
            create.reset();
            setLines([]);
            setBuyer({ name: '', lastname: '', doc: '', phone: '' });
            setNotes('');
            setPayment('cash');
            setTaxText('0');
          }}
        />
        <Button label="Ver la factura" variant="secondary" onPress={() => router.replace({ pathname: '/invoices/[id]', params: { id: create.data.id } })} />
      </Screen>
    );
  }

  const taxRate = Math.min(100, Math.max(0, Number(taxText.replace(',', '.')) || 0));
  const subtotal = lines.reduce((s, l) => s + l.unitPrice * l.quantity, 0);
  const total = subtotal + (subtotal * taxRate) / 100;
  const results = (products.data?.pages[0]?.data ?? []).flatMap(sellables);

  const setQty = (id: string, quantity: number) =>
    setLines((prev) => (quantity <= 0 ? prev.filter((l) => l.replacementId !== id) : prev.map((l) => (l.replacementId === id ? { ...l, quantity } : l))));

  const add = (item: Omit<Line, 'quantity'>) =>
    setLines((prev) => {
      const found = prev.find((l) => l.replacementId === item.replacementId);
      if (found) return prev.map((l) => (l === found ? { ...l, quantity: Math.min(l.quantity + 1, l.stock) } : l));
      return [...prev, { ...item, quantity: 1 }];
    });

  const submit = () => {
    setError(null);
    Alert.alert('Emitir factura', `Total ${formatPrice(total, currency)}`, [
      { text: 'Volver', style: 'cancel' },
      {
        text: 'Emitir',
        onPress: () =>
          create.mutate(
            {
              buyerName: buyer.name.trim() || undefined,
              buyerLastname: buyer.lastname.trim() || undefined,
              buyerDoc: buyer.doc.trim() || undefined,
              buyerPhone: buyer.phone.trim() || undefined,
              paymentMethod: payment,
              taxRate,
              notes: notes.trim() || undefined,
              items: lines.map(({ replacementId, description, quantity, unitPrice }) => ({ replacementId, description, quantity, unitPrice })),
            },
            {
              onError: (err) =>
                setError(
                  err instanceof ApiError && (err.kind === 'timeout' || err.kind === 'network')
                    ? 'No sabemos si la factura se emitió. Revisá Operaciones antes de volver a emitirla.'
                    : manageErrorMessage(err),
                ),
            },
          ),
      },
    ]);
  };

  return (
    <Screen scroll>
      <TextInput
        accessibilityLabel="Buscar productos para vender"
        placeholder="Buscar producto"
        placeholderTextColor={colors.textMuted}
        value={search}
        onChangeText={setSearch}
        autoCorrect={false}
        clearButtonMode="while-editing"
        style={styles.search}
      />
      {q ? (
        products.isPending ? (
          <Text style={typography.caption}>Buscando…</Text>
        ) : products.isError ? (
          <ErrorText message={manageErrorMessage(products.error)} />
        ) : results.length === 0 ? (
          <Text style={typography.caption}>Sin resultados para «{q}».</Text>
        ) : (
          results.map((r) => (
            <Pressable
              key={r.replacementId}
              accessibilityRole="button"
              accessibilityLabel={`Agregar ${r.description}, ${formatPrice(r.unitPrice, currency)}, stock ${r.stock}`}
              accessibilityState={{ disabled: r.stock <= 0 }}
              disabled={r.stock <= 0}
              style={({ pressed }) => [listStyles.row, pressed && listStyles.pressed, r.stock <= 0 && styles.off]}
              onPress={() => add(r)}
            >
              <Text style={typography.label}>{r.description}</Text>
              <Text style={typography.caption}>
                {formatPrice(r.unitPrice, currency)} · stock {r.stock}
              </Text>
            </Pressable>
          ))
        )
      ) : null}

      <Card>
        <Text accessibilityRole="header" style={typography.label}>
          Carrito
        </Text>
        {lines.length === 0 ? <Text style={typography.caption}>Buscá y tocá un producto para agregarlo.</Text> : null}
        {lines.map((l) => (
          <View key={l.replacementId} style={styles.line}>
            <Text style={[typography.body, styles.flex]}>{l.description}</Text>
            <Stepper
              label={l.description}
              value={l.quantity}
              max={l.stock}
              onChange={(n) => setQty(l.replacementId, n)}
            />
          </View>
        ))}
      </Card>

      <Card>
        <Text accessibilityRole="header" style={typography.label}>
          Comprador (opcional)
        </Text>
        <TextField label="Nombre" value={buyer.name} onChangeText={(name) => setBuyer((b) => ({ ...b, name }))} maxLength={100} />
        <TextField label="Apellido" value={buyer.lastname} onChangeText={(lastname) => setBuyer((b) => ({ ...b, lastname }))} maxLength={100} />
        <TextField label="Documento" value={buyer.doc} onChangeText={(doc) => setBuyer((b) => ({ ...b, doc }))} maxLength={50} />
        <TextField
          label="Teléfono"
          value={buyer.phone}
          onChangeText={(phone) => setBuyer((b) => ({ ...b, phone }))}
          keyboardType="phone-pad"
          maxLength={30}
        />
      </Card>

      <Segmented label="Método de pago" options={PAYMENT} value={payment} onChange={setPayment} />
      <TextField label="IVA (%)" value={taxText} onChangeText={setTaxText} keyboardType="decimal-pad" maxLength={5} />
      <TextField label="Notas (opcional)" value={notes} onChangeText={setNotes} multiline maxLength={500} />

      <Text style={typography.heading}>Total {formatPrice(total, currency)}</Text>
      <ErrorText message={error} />
      <Button label="Emitir factura" disabled={!lines.length} loading={create.isPending} onPress={submit} />
    </Screen>
  );
}

function Stepper({ label, value, max, onChange }: { label: string; value: number; max: number; onChange: (n: number) => void }) {
  return (
    <View style={styles.stepper} accessibilityRole="adjustable" accessibilityLabel={`Cantidad de ${label}`} accessibilityValue={{ now: value, min: 0, max }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => onChange(e.nativeEvent.actionName === 'increment' ? Math.min(value + 1, max) : value - 1)}
    >
      <Pressable accessibilityElementsHidden importantForAccessibility="no" style={styles.stepBtn} onPress={() => onChange(value - 1)}>
        <Text style={typography.heading}>−</Text>
      </Pressable>
      <Text style={typography.label}>{value}</Text>
      <Pressable
        accessibilityElementsHidden
        importantForAccessibility="no"
        disabled={value >= max}
        style={[styles.stepBtn, value >= max && styles.off]}
        onPress={() => onChange(Math.min(value + 1, max))}
      >
        <Text style={typography.heading}>+</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  search: {
    ...typography.body,
    minHeight: MIN_TOUCH,
    paddingHorizontal: spacing.md,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  off: { opacity: 0.5 },
  line: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  flex: { flex: 1 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  stepBtn: { width: MIN_TOUCH, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center', borderRadius: radii.sm, borderWidth: 1, borderColor: colors.border },
});
