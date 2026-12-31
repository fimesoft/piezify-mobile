# Piezify Mobile

App nativa para iPhone de [Piezify](https://piezify.com), hecha con Expo, Expo Router y TypeScript estricto. Lleva al teléfono los flujos de Piezify Web: comprar en una tienda, dar de alta un comercio y administrarlo.

Usa el mismo backend que la web (`repuestito-api`) y la misma instancia por ambiente, así que comparte con ella los datos, las reglas de negocio y los permisos.

## Requisitos

- Node 22 y npm
- Para el simulador: macOS con Xcode 26 o posterior. También sirve una build en la nube con `npx eas-cli@latest build`.
- Una instancia de `repuestito-api` a la que puedas llegar desde el simulador

## Primeros pasos

```sh
npm ci
cp .env.example .env   # completá EXPO_PUBLIC_API_URL
npx expo run:ios       # genera ios/ (CNG), compila el development build y abre el simulador
```

Después de la primera build, alcanza con `npm start` para levantar Metro.

| Variable | Descripción |
|---|---|
| `EXPO_PUBLIC_API_URL` | URL base de `repuestito-api`, sin `/api` (ej.: `http://localhost:3000`) |
| `EXPO_PUBLIC_STOREFRONT_DOMAIN` | Dominio de las tiendas públicas (ej.: `piezify.com`) |

Las variables `EXPO_PUBLIC_*` quedan dentro del bundle, así que no pongas secretos en ellas.

## Scripts

| Comando | Qué hace |
|---|---|
| `npm run lint` | Oxlint, con las advertencias tratadas como error |
| `npm run typecheck` | `tsc --noEmit` en modo estricto |
| `npm run ios` | Development build en el simulador |
| `npm start` | Metro |

CI (GitHub Actions) corre `lint`, `typecheck` y `bundle-ios` (`expo export --platform ios`) en cada PR.

## Estructura

```
src/
  app/            rutas de Expo Router (solo componen features)
  features/       auth, onboarding, storefront, cart, … (operaciones tipadas + hooks)
  shared/api/     cliente REST único (fetch), errores normalizados, TanStack Query
  shared/storage/ SecureStore (credenciales) y almacenamiento local (carritos)
  shared/theme/   tokens de la identidad Piezify
  shared/ui/      componentes base y estados (carga, vacío, error, sin conexión, permisos)
docs/
  screen-matrix.md  inventario web → iOS por flujo, rol, API, estados y fase
  api-contracts.md  contratos verificados, sesión móvil y dependencias del backend
  design.md         identidad, referencias y accesibilidad
```

## Reglas

- **Servidor como fuente de verdad:** precios, stock y totales siempre vienen del servidor. El carrito solo guarda producto, variante y cantidad, y el pedido requiere una cotización vigente.
- **Secretos:** las contraseñas y los códigos de verificación nunca se guardan. Las credenciales de sesión, si las hay, van solo a SecureStore (Keychain).
- **Datos de ejemplo:** los ejemplos y tests usan datos ficticios.
- **Fuera del repo:** `.env`, el material de firma y las configuraciones MCP con secretos (ver `.gitignore`).

## Etapas

1. Fundaciones e inventario: hecha
2. Alta de comercio y recuperación de contraseña: hechas en código; falta probarlas en simulador y contra staging
3. Compra pública: ficha con variantes y pedido por WhatsApp hechos en código (Mercado Pago sigue en la web)
4. Operación y paridad con la web: panel con Inicio, Pedidos (confirmar, facturar, cancelar) y Productos (lectura) hecho en código; faltan Vender, edición de productos, carga masiva, usuarios, configuración y admin
5. TestFlight

El detalle por flujo está en [`docs/screen-matrix.md`](docs/screen-matrix.md).
