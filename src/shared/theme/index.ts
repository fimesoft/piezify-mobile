/** Identidad Piezify, tomada de `styles/theme.css` de Piezify Web. Contraste AA verificado sobre `surface`. */
export const colors = {
  primary: '#f2771a',
  primaryPressed: '#d86410',
  primarySubtle: '#fff3e8',
  /** Texto sobre naranja: el blanco no llega a 4.5:1 con #f2771a en tamaño normal. */
  onPrimary: '#1c2128',
  text: '#1c2128',
  textStrong: '#363f4d',
  textMuted: '#5b6472',
  background: '#f4f5f7',
  surface: '#ffffff',
  border: '#dfe2e7',
  error: '#c53030',
  errorSubtle: '#fdecec',
  success: '#276749',
  successSubtle: '#e8f5ee',
} as const;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radii = { sm: 8, md: 12, lg: 16, pill: 999 } as const;

/** Área táctil mínima (Apple HIG). */
export const MIN_TOUCH = 44;

/** Tamaños base; RN escala con Dynamic Type salvo `allowFontScaling={false}`. */
export const typography = {
  title: { fontSize: 28, fontWeight: '700', color: colors.textStrong },
  heading: { fontSize: 20, fontWeight: '700', color: colors.textStrong },
  body: { fontSize: 17, fontWeight: '400', color: colors.text },
  label: { fontSize: 15, fontWeight: '600', color: colors.textStrong },
  caption: { fontSize: 13, fontWeight: '400', color: colors.textMuted },
} as const;
