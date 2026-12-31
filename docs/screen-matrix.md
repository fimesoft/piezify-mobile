# Matriz de pantallas — Piezify Mobile (iOS)

Inventario tomado del código de Piezify Web (`repuestito`, Next.js App Router) y de la API compartida (`repuestito-api`, NestJS) en `master`. Roles de la API: `GOD` (la web lo llama `ADMIN`), `MODERATOR`, `SELLER`. "Público" = sin sesión.

Leyenda de fase: **F1** fundaciones · **F2** alta de comercio · **F3** compra pública · **F4** operación y paridad · **F5** TestFlight.
Columna **Verif.**: ✅ activo en código · 🔶 activo en código, requiere confirmar comportamiento en staging/producción · ⛔ fuera de alcance hasta confirmar soporte.

## Acceso

| Flujo | Fuente web | Acceso | Destino iOS | API | Estados UI | Fase | Verif. | Criterio de aceptación |
|---|---|---|---|---|---|---|---|---|
| Login | `app/page.tsx` → `components/features/auth/Login` | Público | `(auth)/login` | `POST /api/auth/login` (cookie `token`, 30 min) → `GET /api/auth/info` | inicial, enviando, credenciales inválidas, throttle (429), sin conexión | F2 | 🔶 | Login, petición autenticada, reinicio de la app, expiración y logout probados en simulador (ver `api-contracts.md`, sesión) |
| Recuperar contraseña | `auth/Forgot` | Público | `(auth)/forgot` | `POST /api/auth/forgot-password` (respuesta genérica) | enviando, enviado, error de envío | F2 | ✅ | Siempre muestra el mensaje genérico; no revela si el correo existe |
| Restablecer con código | `auth/Reset` | Público | `(auth)/reset` | `POST /api/auth/reset-password` `{email, code(6), password}` | código inválido/vencido, contraseña débil | F2 | ✅ | Código de 6 dígitos con teclado numérico y autocompletado de código único |
| Cerrar sesión | `Header` / `AuthUserContext` | Sesión | Más → Cerrar sesión | `POST /api/auth/logout` | — | F2 | ✅ | Cancela queries, limpia caché privada y credenciales locales, vuelve a acceso |

## Alta de comercio (onboarding)

Orden verificado en `components/features/onboarding/OnboardingFlow` (8 pasos + bienvenida y celebración). Un solo `POST /api/onboarding` crea **cuenta (usuario MODERATOR)**, **tienda digital (tenant + subdominio derivado del nombre)** y **primer local físico (branch con el mismo nombre)**.

En mobile vive en `src/features/onboarding` (ruta `/onboarding`). El borrador se guarda en el dispositivo sin contraseña, código ni `emailProof`; al reabrir la app se retoma desde la contraseña, como la web tras recargar. Ante un timeout de `POST /onboarding` no se reintenta: se pide probar el ingreso primero.

| Paso | Campos | API | Estados / errores | Fase | Verif. |
|---|---|---|---|---|---|
| 0 Bienvenida | — | — | — | F2 | ✅ |
| 1 País | ISO alpha-2 | `GET /api/onboarding/countries` | carga, error | F2 | ✅ |
| 2 Nombre personal | `name` ≤100 | — | vacío | F2 | ✅ |
| 3 Nombre de tienda | `storeName` ≤100 | `GET /api/onboarding/store-name?name=` | ocupado (`TENANT_NAME_TAKEN` 409), validando | F2 | ✅ |
| 4 Tipo de comercio | `storeTypeIds` 1..3 | `GET /api/store-types` | sin selección | F2 | ✅ |
| 5 Correo | `email` ≤254 | — | formato inválido | F2 | ✅ |
| 6 Contraseña | `password` (solo memoria) | `POST /api/onboarding/email/send-code` | `EMAIL_ALREADY_REGISTERED` 409, `VERIFICATION_RESEND_TOO_SOON` | F2 | ✅ |
| 7 Verificación | `code` 6 dígitos | `POST /api/onboarding/email/verify` → `emailProof` (30 min) | inválido, vencido, reenviar | F2 | ✅ |
| 8 Datos de contacto | `address?` ≤500, `phone?` ≤50 | `POST /api/onboarding` | `EMAIL_NOT_VERIFIED_FOR_ONBOARDING` → vuelve al paso 5 | F2 | ✅ |
| Celebración → panel | — | cookie emitida | — | F2 | 🔶 |

Persistencia: la web guarda el borrador en `sessionStorage` y la contraseña solo en memoria. iOS: borrador en memoria (opcionalmente persistir pasos 1–5 sin contraseña ni código).

| Flujo | Fuente web | Acceso | Destino iOS | API | Fase | Verif. | Criterio |
|---|---|---|---|---|---|---|---|
| Alta de tiendas adicionales | `/stores` → `tenants/TenantBranchWizard` | MODERATOR, GOD | Más → Locales → Nueva tienda | `POST /api/tenants` | F4 | 🔶 | Confirmar regla de negocio: un MODERATOR crea tenant nuevo o solo sucursales del suyo |
| Alta/edición de locales | `/stores` | MODERATOR, GOD (lectura: sesión) | Más → Locales | `GET/POST/PUT/DELETE /api/branches` | F2/F4 | ✅ | CRUD con ubicación; borrar con confirmación roja |

## Tienda pública

Entrada web por subdominio `{tienda}.piezify.com` (reescrito a `/catalog/[store]`). iOS: enlace universal `https://{tienda}.piezify.com/` y `/p/{slug}` → `store/[store]` y `store/[store]/p/[id]`.

| Flujo | Fuente web | Acceso | Destino iOS | API | Estados UI | Fase | Verif. | Criterio |
|---|---|---|---|---|---|---|---|---|
| Datos de la tienda y tema | `catalog/[store]/layout` | Público | `store/[store]/_layout` | `GET /api/storefront/catalog/:store` | 404 = tienda no disponible (inexistente, inactiva o catálogo apagado) | F3 | ✅ | Tienda no disponible con pantalla propia y vuelta |
| Catálogo + búsqueda + paginación | `catalog/[store]/page.tsx` | Público | `store/[store]/index` | `GET …/:store/products?q&page&limit≤48` | carga, vacío, sin resultados, error, sin conexión | F3 | ✅ | Scroll infinito con `page`; búsqueda con debounce |
| Filtros | — | Público | chips tipo/marca | `productTypeId`, `brandId` en la API | — | F3 | 🔶 | La API los soporta; la web no los muestra. Falta endpoint público para listar opciones |
| Ficha, galería (≤3), variantes, precio | `p/[slug]`, `ProductPurchase`, `ProductDetailModal` | Público | `store/[store]/p/[id]` | `GET …/:store/products/:id` | variante agotada, «Desde» con `maxPrice` | F3 | ✅ | Variantes agotadas visibles y deshabilitadas |
| Disponibilidad | `QuickAddButton` | Público | tarjeta | `GET …/:store/availability?ids=` | — | F3 | ✅ | — |
| Agregar rápido | `QuickAdd`, `QuickAddButton` | Público | tarjeta | local | — | F3 | ✅ | Con variantes abre la ficha |
| Compartir | `ProductShare` | Público | Share sheet nativo | — | — | F3 | ✅ | URL pública del producto |

## Carrito público

| Flujo | Fuente web | Acceso | Destino iOS | API | Estados UI | Fase | Verif. | Criterio |
|---|---|---|---|---|---|---|---|---|
| Carrito (cantidades, quitar, deshacer) | `CartProvider` (localStorage por tienda), `CartView` | Público | `store/[store]/cart` | `POST …/:store/quote` (≤50 líneas, ≤99 u.) | `ok`, `unavailable`, `insufficient_stock` (`available`), precio cambiado, cotizando, error | F3 | ✅ | Quitar con feedback y «Deshacer» que restaura variante y cantidad y recotiza |
| Datos de contacto + WhatsApp | `checkout/contact`, `CartViewUser`, `lib/storefront-whatsapp` | Público, `checkoutMode=whatsapp` | `store/[store]/contact` | `quote` vigente | botón deshabilitado sin cotización vigente o nombre | F3 | ✅ | Avisa que abre WhatsApp; **no** muestra pedido confirmado (no se registra pedido) |
| Modo sin checkout | `checkoutMode=none` | Público | carrito sin acción final | — | — | F3 | 🔶 | La web declara `none` solo desde caché; confirmar si el backend aún lo emite |
| Pago Mercado Pago | `MercadopagoCheckout`, `checkout/result` | Público, `checkoutMode=mercadopago` | — | `POST …/:store/checkout` (`Idempotency-Key`), `GET …/:store/orders/:id?t=` | — | — | ⛔ | Cobros online fuera del alcance inicial; requiere revisar reglas de Apple para bienes físicos (permitido pago externo) y retorno por deep link |

## Panel (sesión de comerciante)

Navegación iOS propuesta: pestañas **Inicio · Pedidos · Productos · Más**, con botón destacado **Vender**.

| Flujo | Fuente web | Acceso | Destino iOS | API | Fase | Verif. | Criterio |
|---|---|---|---|---|---|---|---|
| Dashboard y métricas | `/home`, `OrdersChart`, `SalesChart` | Sesión | Inicio | `GET /api/stats/dashboard`, `GET /api/stats/sales?days=` | F4 | ✅ | Ocultar importes (VisibilityToggle) también en iOS |
| Vender (checkout interno) | `/checkout` `SaleForm`, `/checkout/[id]`, `/checkout/finish` | Sesión (todos los roles) | Vender (modal) | `GET /api/products`, `POST /api/invoices` (+ `GET /api/customers`, `GET /api/document-types`) | F4 | 🔶 | Contrato propio, separado del carrito público. Escritura crítica: sin reintento automático (no hay idempotencia) |
| Pedidos: listado, filtros, detalle | `/orders`, `/orders/[id]` | GOD, MODERATOR, SELLER | Pedidos | `GET /api/orders?status&from&to&page&limit`, `GET /api/orders/:id` | F4 | ✅ | Filtros por estado y fecha |
| Pedidos: acciones por estado | `/orders/[id]` | idem; cancelar facturado: MODERATOR/GOD | Pedidos → detalle | `PATCH :id/confirm`, `POST :id/fulfill`, `PATCH :id/cancel` | F4 | ✅ | `ORDER_CANCEL_REQUIRES_MODERATOR` → permisos insuficientes |
| Operaciones (facturas) | `/billing`, `/billing/[id]` | GOD, MODERATOR | Más → Operaciones | `GET /api/invoices`, `GET /api/invoices/summary`, `GET /api/invoices/:id`, `PATCH :id/cancel` | F4 | ✅ | — |
| Comprobante PDF | `billing/InvoiceDocument` (`@react-pdf/renderer`, en cliente) | GOD, MODERATOR | detalle → Compartir PDF | datos de `GET /api/invoices/:id` | F4 | 🔶 | El PDF se genera en el cliente web; en iOS: `expo-print` desde HTML o endpoint de PDF en servidor (decidir) |
| Productos: listado y detalle | `/products`, `/products/[id]` | Sesión | Productos | `GET /api/products`, `GET /api/products/:id`, `GET /api/products/by-sku` | F4 | ✅ | — |
| Productos: alta/edición, imágenes, variantes, precio, stock | `replacements/*` | GOD, MODERATOR | Productos → editar | `POST/PATCH/DELETE /api/products`, `POST /api/upload` (multipart) | F4 | ✅ | Imagen desde cámara o fototeca |
| Carga masiva | `/products/bulk-upload`, `BulkUploadPreview`, `lib/bulk-upload` | GOD, MODERATOR | Productos → Carga masiva | `POST /api/products/bulk-upload`, `GET …/:jobId/status` | F4 | ✅ | Selector de archivo (`expo-document-picker`), vista previa y errores por fila |
| Mi tienda (diseño + vista previa) | `/store-design`, `StorePreviewBridge` | MODERATOR, GOD | Más → Mi tienda | `GET/PATCH /api/config` (`theme`, `logoUrl`) | F4 | ✅ | Vista previa con el tema del comercio |
| Configuración | `/config` | Lectura: sesión; edición: MODERATOR, GOD | Más → Configuración | `GET/PATCH /api/config`, `PATCH /api/users/me/theme` | F4 | ✅ | Modo de checkout, WhatsApp, catálogo, umbrales de stock |
| Usuarios e invitaciones | `/users` | MODERATOR, GOD | Más → Usuarios | `GET/PATCH/DELETE /api/users`, `POST /api/auth/invite` | F4 | ✅ | Un MODERATOR solo invita a su local y nunca como GOD |
| Países | `/admin/countries` | GOD | Más → Admin | `/api/countries` | F4 | ✅ | — |
| Marcas | `/admin/brands` | GOD | Más → Admin | `/api/brands` | F4 | ✅ | — |
| Tipos de producto | `/admin/product-types` | GOD | Más → Admin | `/api/products-types` (+ `merge`) | F4 | ✅ | — |

## Investigado y fuera del alcance inicial

| Tema | Evidencia | Decisión |
|---|---|---|
| Cobros online (Mercado Pago) | `src/mercadopago/*`, `MercadopagoCheckout` (activo en web) | ⛔ F3 solo WhatsApp/sin checkout; evaluar después |
| Conexión Mercado Pago / Mercado Libre | `marketplace/*` (OAuth con redirect web) | ⛔ Se gestiona desde la web |
| Envíos | `deliveryCabaEnabled` (solo con Mercado Pago) | ⛔ Depende de cobros online |
| Cuentas de comprador | No existe entidad de comprador | ⛔ Sin soporte en API |
| Búsqueda global entre tiendas | No hay endpoint público multi-tienda | ⛔ Sin soporte en API |
