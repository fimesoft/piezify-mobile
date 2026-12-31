import { useCallback, useSyncExternalStore } from 'react';
import { localStorage } from '@/shared/storage/local';

/** El carrito solo guarda qué y cuánto; precio, stock y total los define la cotización del servidor. */
export interface CartLine {
  id: number;
  variantId?: number;
  quantity: number;
}

export const MAX_QTY = 99;
export const MAX_LINES = 50;

const key = (store: string) => `cart.v1.${store}`;
const carts = new Map<string, CartLine[]>();
const listeners = new Set<() => void>();
const EMPTY: CartLine[] = [];

function isCartLine(value: unknown): value is CartLine {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === 'number' &&
    typeof v.quantity === 'number' &&
    (v.variantId === undefined || typeof v.variantId === 'number')
  );
}

function parseLines(value: unknown): CartLine[] | null {
  return Array.isArray(value) ? value.filter(isCartLine) : null;
}

function read(store: string): CartLine[] {
  let lines = carts.get(store);
  if (!lines) {
    lines = localStorage.getJson(key(store), parseLines) ?? EMPTY;
    carts.set(store, lines);
  }
  return lines;
}

function write(store: string, lines: CartLine[]) {
  carts.set(store, lines);
  if (lines.length) localStorage.setJson(key(store), lines);
  else localStorage.remove(key(store));
  listeners.forEach((l) => l());
}

const sameLine = (a: CartLine, id: number, variantId?: number) => a.id === id && a.variantId === variantId;
const clamp = (qty: number) => Math.max(1, Math.min(MAX_QTY, Math.round(qty)));

export const cartActions = {
  add(store: string, id: number, variantId: number | undefined, quantity = 1) {
    const lines = read(store);
    const existing = lines.find((l) => sameLine(l, id, variantId));
    if (existing) {
      write(store, lines.map((l) => (l === existing ? { ...l, quantity: clamp(l.quantity + quantity) } : l)));
    } else if (lines.length < MAX_LINES) {
      write(store, [...lines, { id, variantId, quantity: clamp(quantity) }]);
    }
  },
  setQuantity(store: string, index: number, quantity: number) {
    write(store, read(store).map((l, i) => (i === index ? { ...l, quantity: clamp(quantity) } : l)));
  },
  /** Devuelve lo necesario para «Deshacer»: la línea exacta (variante y cantidad) y su posición. */
  remove(store: string, index: number): { line: CartLine; index: number } | null {
    const lines = read(store);
    const line = lines[index];
    if (!line) return null;
    write(store, lines.filter((_, i) => i !== index));
    return { line, index };
  },
  restore(store: string, removed: { line: CartLine; index: number }) {
    const lines = [...read(store)];
    lines.splice(Math.min(removed.index, lines.length), 0, removed.line);
    write(store, lines);
  },
  clear(store: string) {
    write(store, EMPTY);
  },
};

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useCart(store: string) {
  const getSnapshot = useCallback(() => read(store), [store]);
  return useSyncExternalStore(subscribe, getSnapshot);
}
