const formatters = new Map<string, Intl.NumberFormat>();

/** Solo formatea; el importe siempre viene del servidor. */
export function formatPrice(amount: number, currency: string | null | undefined) {
  const code = currency || 'ARS';
  let fmt = formatters.get(code);
  if (!fmt) {
    fmt = new Intl.NumberFormat('es-AR', { style: 'currency', currency: code, maximumFractionDigits: 2 });
    formatters.set(code, fmt);
  }
  return fmt.format(amount);
}

const sentenceCase = (text: string) => {
  const lower = text.trim().toLocaleLowerCase();
  return lower.charAt(0).toLocaleUpperCase() + lower.slice(1);
};

/** Como la web: las tallas cortas («m», «xl») van en mayúsculas. */
const optionDisplay = (name: string, value: string) =>
  name === 'talla' && value.trim().length <= 3 ? value.trim().toUpperCase() : sentenceCase(value);

/** Solo los valores («M · Rojo»), para los botones del selector. */
export const optionLabel = (attributes: Record<string, string>) =>
  Object.entries(attributes)
    .map(([name, value]) => optionDisplay(name, value))
    .join(' · ');

/** Nombres de las variaciones («Talla · Color»). */
export const variationNames = (attributes: Record<string, string>) =>
  Object.keys(attributes)
    .map((n) => sentenceCase(n.replace(/_/g, ' ')))
    .join(' · ');
