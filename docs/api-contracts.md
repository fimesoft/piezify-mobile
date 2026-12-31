# Contratos de API — Piezify Mobile

Backend compartido: `repuestito-api` (NestJS), prefijo global `/api`. Web y mobile usan **la misma instancia por ambiente** y comparten datos, reglas de negocio y permisos. La app iOS llama a la API directamente desde su propio cliente REST (`src/shared/api/`); la web puede seguir usando sus intermediarios de Next.js (`/quote`, `/checkout/pay`).

Errores: la API responde `{ statusCode, code }` con `code` de `src/common/error-codes.ts`. Los errores de validación de class-validator llegan como `{ statusCode: 400, message: string[] }`, donde cada mensaje puede ser un código. El cliente normaliza ambas formas en `ApiError { status, code, messages }`.

## Verificado en código (master)

| Dominio | Operación | Auth | Notas |
|---|---|---|---|
| Auth | `POST /auth/login` `{email, password}` → `{ user }` + cookie `token` | Público | JWT de 30 min, cookie `httpOnly`, `sameSite=strict`, `secure` en producción |
| Auth | `GET /auth/info` → usuario + `tenantCountry`, `tenantCurrency` | Cookie | Sin refresh token |
| Auth | `POST /auth/logout` | Público | Borra la cookie |
| Auth | `POST /auth/forgot-password` `{email}` / `POST /auth/reset-password` `{email, code, password}` | Público | Código de 6 dígitos por correo |
| Onboarding | `GET /onboarding/countries`, `GET /onboarding/store-name?name=`, `POST /onboarding/email/send-code`, `POST /onboarding/email/verify` → `{ emailProof }`, `POST /onboarding` → `{ user }` + cookie | Público | `emailProof` vence a los 30 min |
| Tienda pública | `GET /storefront/catalog/:store`, `…/products?q&productTypeId&brandId&page&limit`, `…/products/:id`, `…/availability?ids=`, `POST …/quote {items:[{id, variantId?, quantity}]}` | Público | `:store` = subdominio; 404 genérico para tienda no disponible |
| Panel | ver `screen-matrix.md` | Cookie + rol | El servidor resuelve tenant y sucursal desde el usuario (`resolveTenantId`/`resolveBranchId`); GOD puede pasar `tenantId` |

## Sesión en iOS (pendiente de prueba en simulador)

Hoy el JWT **solo** se lee de la cookie (`passport-jwt` con un extractor de cookie). En iOS, `fetch` usa `NSURLSession` y el almacén de cookies compartido, así que la cookie `httpOnly` debería guardarse y enviarse sola. Hay que probarlo en el simulador:

1. Login y luego `GET /auth/info`.
2. Persistencia tras matar y reabrir la app. La cookie tiene `maxAge` de 30 min y debería persistir hasta que venza.
3. Expiración: a los 30 min recibe 401, y la app debe volver al acceso sin mostrar datos viejos.
4. Logout: el servidor borra la cookie y la app limpia la caché de TanStack Query.

Limitación: no hay refresh, así que la sesión dura 30 minutos.

### Extensión propuesta (mínima y compatible con la web)

- `JwtStrategy`: aceptar también `Authorization: Bearer <jwt>` con `ExtractJwt.fromExtractors([cookie, fromAuthHeaderAsBearerToken()])`. La web no cambia: sigue con la cookie.
- `POST /auth/login` y `POST /onboarding`: si llega el encabezado `X-Client: piezify-ios`, incluir `token` en el cuerpo además de la cookie. Sin ese encabezado la respuesta queda igual que hoy.
- Opcional, en otra etapa: un refresh token rotativo solo para mobile.
- Mobile guarda el token en Keychain (`expo-secure-store`) y lo manda como `Bearer`. Las contraseñas y los códigos del onboarding quedan solo en memoria.

El cliente REST ya soporta los dos modos (`credentials: 'include'` + `Authorization` opcional). El modo final se decide después de la prueba.

## Dependencias pendientes

| Tema | Estado | Contrato mínimo propuesto |
|---|---|---|
| Ambiente de staging | Solo hay un deploy de producción en los workflows (VPS) | URL de staging para `EXPO_PUBLIC_API_URL`; sin ella no se hacen pruebas de escritura |
| Token explícito para mobile | Propuesto arriba | Bearer + `X-Client` |
| Idempotencia en ventas (`POST /invoices`, `POST /orders`) y en `POST /onboarding` | No existe | Encabezado `Idempotency-Key` como en `POST /storefront/catalog/:store/checkout`. Hasta tenerlo, no hay reintento automático: ante un timeout se consulta el resultado (`GET /invoices`, `GET /auth/info`) antes de repetir |
| Opciones de filtros públicos | La API filtra por `productTypeId`/`brandId`, pero no hay listado público de opciones | `GET /storefront/catalog/:store/filters` → `{ productTypes, brands }` con stock en la sucursal del catálogo |
| Throttling de la tienda pública | El límite por visitante vive en el middleware de Next. Mobile pega directo a la API (límite global `STOREFRONT_THROTTLE_LIMIT`, compartido) | Throttle por IP en la API para los clientes que no pasan por Next |
| Eliminación de cuenta (Apple 5.1.1(v)) | No existe endpoint | `DELETE /users/me` o solicitud de baja, obligatorio para TestFlight/App Store porque la app permite crear cuentas |
| Enlaces universales | Hace falta `apple-app-site-association` en `piezify.com` y `*.piezify.com` | Servirlo desde la web (Next) con `appID` y paths `/`, `/p/*` |
