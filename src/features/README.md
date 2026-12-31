# Features

Cada feature agrupa sus operaciones tipadas (`api.ts`), hooks de TanStack Query y componentes propios. Las rutas viven en `src/app` y solo componen features.

| Feature | Estado | Fase |
|---|---|---|
| `auth` | Sesión, login, logout, restauración | F1 |
| `storefront` | Contratos y hooks del catálogo público | F1 (pantallas en F3) |
| `cart` | Carrito local por tienda + cotización del servidor | F1 (pantallas en F3) |
| `onboarding` | Contrato de alta de comercio | F1 (pantallas en F2) |
| `dashboard`, `sales`, `orders`, `billing`, `inventory`, `stores`, `store-design`, `users`, `settings`, `admin` | Se crean al implementarse | F4 |

Ver [`docs/screen-matrix.md`](../../docs/screen-matrix.md) para el detalle de cada flujo.
