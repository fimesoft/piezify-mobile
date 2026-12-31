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
