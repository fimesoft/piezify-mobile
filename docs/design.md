# Diseño — Piezify Mobile

## Identidad

Se usa la de Piezify Web (`styles/theme.css` y el kit de `public/brand`): naranja `#F2771A`, grafito `#1C2128` y fondo `#F4F5F7`. Los tokens están en `src/shared/theme`. El icono de la app sale de `piezify-app-light.svg`.

- **Contraste:** el blanco sobre `#F2771A` da 2.9:1, así que no llega a AA para texto normal. Los botones primarios llevan texto grafito (`onPrimary`), que da 6.5:1.
- **Errores:** `#C53030` sobre blanco da 5.4:1.

## Referencias Uimami

**Estado: pendiente.** El servidor MCP de Uimami está instalado (`https://mcp.uimami.com/mcp`), pero todavía falta la autorización OAuth de la cuenta. Ninguna decisión de esta etapa sale de una consulta a Uimami. Cuando esté autorizado, se completa esta tabla antes de diseñar F2/F3:

| Patrón | Búsqueda | Referencias | Qué se adopta / descarta |
|---|---|---|---|
| Catálogo y búsqueda | — | — | — |
| Ficha con variantes | — | — | — |
| Carrito con deshacer | — | — | — |
| Alta de tienda (onboarding) | — | — | — |
| Gestión de pedidos | — | — | — |

## Decisiones de esta etapa (sin referencias externas)

- **Navegación:** pila de Expo Router. En F4 el panel pasa a pestañas nativas: Inicio, Pedidos, Productos y Más, con Vender como acción destacada.
- **Carrito:**
  - Cantidad con un *stepper* `adjustable`: VoiceOver lo maneja deslizando hacia arriba o abajo.
  - Al quitar una línea aparece un aviso con «Deshacer» durante 6 s, y VoiceOver anuncia la eliminación.
  - El total muestra «actualizando» mientras se recotiza. «Continuar» queda deshabilitado hasta tener una cotización vigente y con todas las líneas en `ok`.
- **Estados:** `StateView` cubre carga, vacío, error, sin conexión, sesión vencida y sin permisos, con textos en español rioplatense como en la web.

## Accesibilidad

- **Áreas táctiles:** 44 pt como mínimo (`MIN_TOUCH`).
- **Safe areas:** `react-native-safe-area-context` en todas las pantallas.
- **Dynamic Type:** no se desactiva el escalado de fuentes y los textos no usan alturas fijas.
- **VoiceOver:**
  - Los controles llevan `accessibilityRole`, `accessibilityLabel` y `accessibilityHint` cuando la acción no es obvia.
  - Los títulos de pantalla usan `accessibilityRole="header"`.
- **Movimiento reducido:** en esta etapa no hay animaciones propias. Las que se agreguen deben respetar `AccessibilityInfo.isReduceMotionEnabled`.
