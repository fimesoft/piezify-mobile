const DEFAULT_INTRO = 'Hola, me interesan estos productos de tu tienda:';

interface WhatsappLine {
  quantity: number;
  name: string;
  brand: string | null;
  lineTotal: string;
}

/** Mismo texto que `lib/storefront-whatsapp.ts` de la web: el saludo es del comercio; productos y total siempre van. */
export function buildWhatsappUrl(
  number: string,
  intro: string | null,
  lines: WhatsappLine[],
  total: string,
  customer: { name: string; comments: string },
) {
  const items = lines.map((l) => `- ${l.quantity} x ${l.name}${l.brand ? ` (${l.brand})` : ''}: ${l.lineTotal}`).join('\n');
  const contact = `\nNombre: ${customer.name}${customer.comments ? `\nComentarios: ${customer.comments}` : ''}`;
  const text = `${intro || DEFAULT_INTRO}\n${items}\nTotal: ${total}${contact}`;
  return `https://wa.me/${number.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`;
}
