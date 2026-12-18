# Nail Chic · modo demo y rediseño de usabilidad (diciembre 2026)

Roles: `entaltek_requirements`, `entaltek_ux_researcher`, `entaltek_ui_designer`, `entaltek_frontend_engineer`, `entaltek_backend_engineer` · 2026-12-18 · Rama `rediseno/modo-demo-y-usabilidad`

## Problema

1. La app no se podía probar sin las credenciales de Firebase del proyecto y sin las Cloud Functions desplegadas: todas las secciones salvo Dashboard, Extras y Reportes mostraban "Error cargando datos".
2. En el celular, la tarea del día (cobrar un servicio) quedaba detrás de un menú hamburguesa con 11 secciones, y el botón "Iniciar servicio" quedaba fuera de la pantalla.
3. Un servicio cobrado no aparecía en el Dashboard: el servicio se guarda en la API (`/sesiones`) y el Dashboard lee el registro local (`serviceLogs`), que nadie llenaba. Esto pasaba también con Firebase real.

Usuario: dueña o manicurista del estudio, con el celular a un lado de la mesa.

## Auditoría (OBSERVADO en Chrome, 390 × 844 y 1280 × 800)

| # | Pantalla | Hallazgo |
| --- | --- | --- |
| 1 | Todas | Sin credenciales, 8 de 11 secciones en error |
| 2 | Dashboard | "Alerta: revisa tu estructura de costos" en rojo cuando todavía no hay ningún servicio |
| 3 | Dashboard | Un servicio cobrado no cambia los indicadores |
| 4 | Dashboard | "Utilidad Neta $213.438" (tres decimales que parecen miles) |
| 5 | Categorías, móvil | "Nueva Categoría" se sale de la pantalla (desplazamiento horizontal) |
| 6 | Inventario | "8productos", "8categorías" sin espacio |
| 7 | Toda la app, móvil | Solo menú hamburguesa; tarea principal a dos toques |
| 8 | Servicio en Curso, móvil | "Iniciar servicio" fuera de la pantalla |
| 9 | Menú | "Cerrar sesión" solo cambiaba de página; la sesión de Firebase seguía abierta |

Referencias de la biblioteca: RV-84 (acciones frecuentes al alcance del pulgar), RV-07 (reorganizar en pantalla angosta), RV-61 (acción principal clara y visible). Se conserva la identidad visual existente.

## Cambios

| # | Cambio | Archivos |
| --- | --- | --- |
| 1 | **Modo demo**. Frontend: solo con `VITE_DEMO_MODE=true` y `--mode demo` (`npm run demo:web`) entra un usuario de demostración con token. Backend: con `DEMO_MODE=true` usa un Firestore en memoria con datos de ejemplo y acepta el token demo. Con credenciales reales nada cambia. | `src/config/firebaseConfig.ts`, `src/auth/AuthProvider.tsx`, `src/lib/apiClient.ts`, `functions/src/config/firebase.ts`, `functions/src/config/memoryFirestore.ts`, `functions/src/seeds/demo.seed.ts`, `.env.demo` |
| 2 | Dashboard sin datos: mensaje neutral que invita a registrar el primer servicio | `src/pages/DashboardAvanzado.tsx` |
| 3 | Dashboard y Reportes leen los servicios finalizados del API (`GET /sesiones`); al finalizar un servicio se refrescan | `src/hooks/useServiceLogs.ts`, `src/lib/serviceStats.ts`, `src/pages/{DashboardAvanzado,Reportes,ServicioEnCurso}.tsx`, `functions/src/modules/sesiones/*` |
| 4 | Utilidad con dos decimales en formato es-MX | `src/pages/DashboardAvanzado.tsx` |
| 5 | Botones del encabezado de Categorías se acomodan en varias líneas | `src/pages/GestionCategorias.tsx` |
| 6 | Espacio entre número y texto en los contadores | `src/pages/Inventario2.tsx` |
| 7 | Navegación inferior en móvil (Inicio, Servicio, Clientes, Inventario, Más). "Más" abre el menú completo como diálogo: foco en "Cerrar menú", resto inerte, Escape devuelve el foco | `src/components/layout/{BottomNav,MainLayout,AppSidebar}.tsx` |
| 8 | "Iniciar/Finalizar servicio" fijo sobre la barra inferior en móvil | `src/pages/ServicioEnCurso.tsx` |
| 9 | "Cerrar sesión" cierra la sesión de Firebase | `src/components/layout/AppSidebar.tsx` |

Correcciones del backend encontradas en el camino: `sesiones.repository` y `userPermission.repository` creaban su propia instancia de Firestore en lugar de usar la compartida; la semilla de inventario no ponía `deletedAt: null`, así que sus productos nunca aparecían en el listado.

## Verificado (Chrome sin interfaz)

- Las 11 secciones cargan sin errores de JavaScript ni respuestas de error de la API, en móvil y escritorio.
- Flujo completo en móvil: alta de cliente, iniciar servicio, finalizar, y el Dashboard pasa de "Aún no hay servicios" a Ingresos $250 y Servicios 1.
- Sin desbordamiento horizontal en Categorías, Inventario y Servicio.
- "Iniciar servicio" dentro de la pantalla en móvil (y = 704–772 de 844); en escritorio, igual que antes.
- Menú "Más": foco al abrir en "Cerrar menú"; Escape devuelve el foco a "Más secciones".
- Compilación de frontend y backend sin errores de TypeScript.

## Pendiente

- Lector de pantalla y teléfono real.
- En modo demo la subida de imágenes del Catálogo no tiene almacenamiento (no hay Storage local).
- El Dashboard usa números de ejemplo en la gráfica de cascada cuando no hay datos (`demoRevenue`), sin etiquetarlos.
- Los datos del modo demo se pierden al reiniciar el backend.

## Revisión independiente

| Ronda | Veredicto | Resumen |
| --- | --- | --- |
| 1 | REQUIERE CAMBIOS | Bloqueante: el frontend entraba solo en modo demo si el build salía sin `VITE_FIREBASE_API_KEY`. Más 7 menores |
| 2 | APROBABLE | Bloqueante corregido y comprobado. Menor: pantalla en blanco sin credenciales (corregido: ahora muestra "La app no está configurada") |

Correcciones tras la ronda 1:

| Hallazgo | Corrección | Comprobado |
| --- | --- | --- |
| 1 · Demo automático sin credenciales (bloqueante) | El modo demo exige `VITE_DEMO_MODE=true` **y** `--mode demo`. Sin credenciales fuera de demo, la app no entra y avisa en la consola | Build de producción sin variables: no muestra el Dashboard; aviso en consola. Build demo: flujo completo correcto |
| 3 · Backend demo podría activarse por error | Se niega a arrancar con `DEMO_MODE` si detecta `K_SERVICE`, `FUNCTION_TARGET` o `NODE_ENV=production`; en demo escucha solo en 127.0.0.1 | `NODE_ENV=production DEMO_MODE=true` → error al iniciar |
| 4 · "Cerrar sesión" en demo llevaba a un login que no funciona | En demo se muestra "Modo demo · datos ficticios" en su lugar | Visible en el menú; sin botón de cerrar sesión |
| 6 · Botón fijo vs. barra inferior en iPhone | Se suma `safe-area-inset-bottom` | Solo en código; falta teléfono real |
| 8 · Ruido en el diff | Se restauran los fines de línea CRLF de los archivos originales | `git diff --stat` |

## Seguridad y estructura (después de la revisión)

**Hallazgo 2 · API sin autenticación → corregido.**

- `functions/src/middlewares/auth.ts`: `requireAuth` verifica el token de Firebase en **todas** las rutas (401 sin token o con token inválido) y deja el usuario en `res.locals.user`.
- `requireSuperAdmin` protege `GET /users` (antes cualquiera podía listar todas las cuentas) y `GET`/`PUT /user-permissions` (antes cualquiera podía darse permisos). `GET /user-permissions/:userId` solo para el propio usuario o el super admin.
- **Permisos por módulo en el servidor** (`functions/src/middlewares/permissions.ts`). Antes solo ocultaban el menú. Una cuenta sin módulos asignados recibe 403 en todo, así que quien se registra por su cuenta no ve nada hasta que el super admin le da acceso. Para escribir hace falta el módulo de la sección (p. ej. Servicio puede crear clientas y cerrar servicios, pero no tocar costos ni inventario). Las rutas financieras piden su módulo también para leer.
- El correo del super admin se compara sin distinguir mayúsculas. Backend: `functions/src/config/admin.ts` (`SUPER_ADMIN_EMAIL`). Frontend, solo para mostrar el menú: `VITE_SUPER_ADMIN_EMAIL` en `src/stores/userStore.ts`. Si se cambia, hay que cambiar los dos y usar un correo que ya tenga cuenta (no se revisa `email_verified`).
- `PUT /sesiones/:id/finalizar` valida monto, minutos (hasta 7 días) y método de pago, y guarda los valores ya convertidos a número.
- Frontend: los seis servicios que llamaban al API sin token (`inventory`, `category`, `superCategory`, `service`, `movement`, `costos`) ahora usan `authFetch`, que agrega el token siempre y no rompe las subidas multipart.

**Hallazgo 7 · Dashboard por dispositivo → corregido.** Ya no hay dos fuentes de verdad: el servicio se guarda una vez en `sesiones` (ahora con `costo_material` y `creado_por`) y Dashboard y Reportes lo leen con `GET /sesiones?desde=&hasta=`. Se quitó `serviceLogs`, `addServiceLog` y `getMonthlyStats` del store local. El mes se calcula con la hora local del dispositivo (el servidor corre en UTC).

Revisión independiente de este cambio: ronda 1 REQUIERE CAMBIOS (sin bloqueantes): montos como texto se guardaban sin convertir; el registro abierto daba acceso a todo; mes en UTC; tope de 24 h; correo de super admin duplicado; `useMemo` inútil. Los seis quedaron corregidos.

Comprobado con el API demo: sin token, 401 en todas las rutas; usuario normal, 403 en `/users` y al cambiar permisos; 10 secciones sin respuestas de error; servicio finalizado visible en el Dashboard desde un navegador limpio.

Revisión independiente, ronda 2: **APROBABLE**. Después de la ronda: la app muestra "Tu cuenta aún no tiene acceso" a una cuenta sin módulos (`src/auth/ProtectedLayout.tsx`), Servicio ya no lee los ingresos del mes (`GET /sesiones` solo para Dashboard, Reportes, Costos y Configuración) y el modelo de permisos del backend usa los mismos ids que el frontend.

**Antes de desplegar estos cambios:** toda cuenta que no sea el super admin necesita un documento en `userPermissions` con al menos un módulo en `true`; si no, se queda sin acceso. Revisa en el panel de permisos a cada persona del salón **antes** de publicar. Al quitar permisos, otras instancias de Cloud Functions pueden tardar hasta 30 s en notarlo.

Pendiente de Carlos:

- **Equipo por cuenta, no por salón:** `team-members` se filtra por `ownerId`, así que una empleada que solo tiene Servicio ve la lista de técnicas vacía y no puede iniciar un servicio desde la pantalla. Si varias personas van a usar el mismo salón, el equipo debe ser del salón.

- **Hallazgo 5 · Alerta roja con utilidad positiva:** el semáforo suma los gastos fijos del mes completo y la utilidad no. Hay que decidir qué fórmula muestra la verdad del negocio.
- Los datos (clientas, inventario) no están separados por negocio o dueña: cualquier cuenta con permisos ve los de todo el salón. Está bien para un solo salón; si se vende a varios, hay que agregar un `ownerId` por documento.
- La consulta de `GET /sesiones` filtra solo por `fin`, así que no necesita índice compuesto en Firestore.
