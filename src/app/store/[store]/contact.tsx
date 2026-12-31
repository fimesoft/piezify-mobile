import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Linking, Text } from 'react-native';
import { cartActions, useCart } from '@/features/cart/cart-store';
import { useQuote } from '@/features/cart/use-quote';
import { formatPrice, optionLabel } from '@/features/storefront/format';
import { useStoreInfo } from '@/features/storefront/hooks';
import { buildWhatsappUrl } from '@/features/storefront/whatsapp';
import { Button, Screen, StateView, TextField } from '@/shared/ui';
import { colors, typography } from '@/shared/theme';

const MIN_NAME_LENGTH = 3;

export default function Contact() {
  const { store } = useLocalSearchParams<{ store: string }>();
  const info = useStoreInfo(store);
  const lines = useCart(store);
  const quote = useQuote(store, lines);
  const [name, setName] = useState('');
  const [touched, setTouched] = useState(false);
  const [comments, setComments] = useState('');
  const [openError, setOpenError] = useState<string | null>(null);

  if (info.isPending) return <StateView kind="loading" />;
  if (info.isError) return <StateView kind="error" error={info.error} onRetry={() => void info.refetch()} />;

  const { checkoutMode, whatsappNumber, whatsappMessage, currencyCode } = info.data;
  if (checkoutMode !== 'whatsapp' || !whatsappNumber) {
    // Mercado Pago queda en la web (docs/screen-matrix.md): se ofrece terminar la compra ahí.
    return (
      <StateView
        kind="empty"
        title={checkoutMode === 'mercadopago' ? 'Terminá la compra en la web' : 'Esta tienda no toma pedidos online'}
        message={checkoutMode === 'mercadopago' ? `Abrí ${store}.piezify.com para pagar con Mercado Pago.` : 'Contactá al comercio para comprar.'}
      />
    );
  }

  const trimmed = name.trim();
  const nameValid = trimmed.length >= MIN_NAME_LENGTH;
  const okLines = quote.data?.lines.filter((l) => l.status === 'ok') ?? [];

  const send = async () => {
    setTouched(true);
    if (!nameValid || !quote.canCheckout || !quote.data) return;
    const url = buildWhatsappUrl(
      whatsappNumber,
      whatsappMessage,
      okLines.map((l) => ({
        quantity: l.quantity,
        name: [l.name ?? '', l.attributes ? optionLabel(l.attributes) : ''].filter(Boolean).join(' - '),
        brand: l.brand ?? null,
        lineTotal: formatPrice(l.lineTotal ?? 0, currencyCode),
      })),
      formatPrice(quote.data.total, currencyCode),
      { name: trimmed, comments: comments.trim() },
    );
    try {
      await Linking.openURL(url);
    } catch {
      setOpenError('No pudimos abrir WhatsApp. Revisá que esté instalado.');
      return;
    }
    // Como en la web: el pedido no queda registrado en Piezify; se vacía el carrito al enviarlo.
    cartActions.clear(store);
    router.dismissTo({ pathname: '/store/[store]', params: { store } });
  };

  return (
    <Screen scroll>
      <TextField
        label="Nombre"
        value={name}
        onChangeText={setName}
        onBlur={() => setTouched(true)}
        autoComplete="name"
        textContentType="name"
        error={touched && !nameValid ? 'Ingresá tu nombre (mínimo 3 letras).' : null}
      />
      <TextField label="Comentarios del pedido (opcional)" value={comments} onChangeText={setComments} multiline maxLength={500} />
      <Text style={typography.heading}>Total {quote.data ? formatPrice(quote.data.total, currencyCode) : '—'}</Text>
      <Text style={[typography.caption, { color: colors.textMuted }]}>
        Se abre WhatsApp con tu pedido para enviárselo al comercio. El comercio confirma precio y disponibilidad.
      </Text>
      {openError ? <Text style={[typography.body, { color: colors.error }]}>{openError}</Text> : null}
      <Button
        label="Pedir por WhatsApp"
        disabled={!quote.canCheckout || !okLines.length}
        accessibilityHint="Abre WhatsApp con el pedido armado"
        onPress={() => void send()}
      />
    </Screen>
  );
}
