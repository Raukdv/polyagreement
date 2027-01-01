# Progreso — bitácora

Entradas más recientes arriba.

## 2027-01-01 — Notas del espacio

- Commits `186e753` (feat) y `3469cb9` (docs); push del usuario, Vercel `success`. **Probado por el usuario en producción: todo funciona.**
- **Pedido del usuario:** herramienta «Notas», interactiva y amigable, con la misma visibilidad que los acuerdos y aviso a quien agregan.
- **Base de datos** (`supabase/migrations/20270127000000_space_notes.sql`, aplicada en producción el 2027-01-01 y verificada):
  - Tablas `space_notes` (texto de hasta 4000 caracteres, visibilidad `space`/`involved`, 6 colores, `pinned`, `edited_at`), `space_note_participants`, `space_note_replies` (hasta 1000 caracteres) y `space_note_agreements`. Todas con RLS y permisos por columna.
  - Reglas:
    - Quien escribe la nota la edita, la fija, cambia el color, suma o quita personas y enlaza acuerdos.
    - La borra quien la escribió, o quien creó el espacio si es para todo el espacio.
    - Quien fue agregado puede salirse.
    - Cada respuesta la borra quien la escribió.
    - Solo se enlazan acuerdos del mismo espacio que quien enlaza puede ver.
    - Límites: 300 notas por espacio, 200 respuestas por nota y 20 enlaces por nota.
  - `toggle_space_note_item(nota, línea, texto, marcado)`: cualquiera que vea la nota marca una casilla. Solo cambia esa línea y rechaza con `note_changed` si el texto cambió entretanto. No marca la nota como editada.
  - Aviso nuevo `note_shared` («X te agregó a una nota en …»): llega solo a quien agregan, con el id de la nota en `detail`. Al salir del espacio, la persona deja de estar en sus notas.
  - Probado en Postgres local: 15 casos.
- **Interfaz** (`/spaces/[id]/notes`, `src/components/notes/`):
  - Tablero tipo notas adhesivas en columnas: primero las fijadas, luego el resto.
  - Filtros «Todas», «Fijadas», «Para mí» y «Mías».
  - Formulario de nota:
    - texto y botón «Agregar casilla»;
    - colores y «Quién la ve»;
    - personas, con aviso;
    - acuerdos enlazados y «Fijar arriba».
  - Tarjeta de nota:
    - casillas que se marcan al instante (optimista) y barra de progreso;
    - acuerdos enlazados como chips;
    - autor, fecha y «editada»;
    - respuestas plegables.
  - Herramientas del espacio: tarjeta «Notas» con contador. Tutorial nuevo `notes`. El texto de «Herramientas» menciona Notas.
- **Búsqueda y PDF:**
  - La búsqueda del espacio encuentra notas por texto y por persona (autor o agregada) y enlaza a `#note-<id>`.
  - El PDF agrega la sección «Notas» con casillas `[x]`/`[ ]`, acuerdos enlazados, a quién va y respuestas.
- La política de privacidad ya cubre «notas (compartidas o privadas)». Las notas no se envían a la IA.

## 2027-01-01 — Categorías modulares por espacio

- Commits `186e753` (feat) y `3469cb9` (docs); push del usuario, Vercel `success`. **Probado por el usuario en producción: todo funciona.**
- **Pedido del usuario:** no todos los espacios necesitan las 4 categorías ni las palabras de seguridad. Cada espacio elige qué usa; lo apagado se oculta y se conserva.
- **Base de datos** (`supabase/migrations/20270126000000_space_modules.sql`, aplicada en producción el 2027-01-01 y verificada; los 2 espacios existentes quedaron con todo activado):
  - `spaces.categories text[]` (1 a 4 categorías, sin repetir; `valid_space_categories`) y `spaces.safe_words_enabled` (solo con Negociables, No negociables o Límites activos).
  - Triggers que rechazan con `category_off` los acuerdos nuevos (o movidos) en una categoría apagada y las propuestas con Negociables apagado. Con `safe_words_off` rechazan palabras de seguridad nuevas y enlaces nuevos a ellas mientras están apagadas.
  - `run_due_reviews`, `round_is_party`, `round_complete` y `start_space_round` solo cuentan las categorías activas. Una fecha de revisión de algo oculto queda pendiente y se procesa al reactivarlo.
  - Probado en Postgres local: 15 casos.
- **Datos:**
  - `getSpace` entrega solo lo activo y cuenta lo oculto (`hiddenCounts`, `hiddenSafeWords`). Los enlaces solo aparecen si ambos extremos se ven.
  - `getSpaces` cuenta solo lo activo.
  - «Pendiente para ti» ignora lo oculto.
  - Las plantillas solo insertan acuerdos de categorías activas.
- **Interfaz:**
  - El asistente tiene 5 pasos; el nuevo paso «Categorías» va después de Etiquetas (`src/components/spaces/modules-field.tsx`).
  - Atajos: «Todo», «Negociables y no negociables», «Solo límites» y «Solo principios». Además hay una casilla por categoría y otra para palabras de seguridad, que se desactiva si solo hay Principios.
  - Siempre queda al menos una categoría.
  - El resumen del asistente muestra las categorías elegidas. Las plantillas del último paso se filtran por ellas.
  - En «Editar espacio» (solo el owner) se ven las mismas casillas y cuántos acuerdos y palabras quedan guardados en lo apagado.
- **Herramientas y páginas que se adaptan:**
  - La página del espacio muestra solo las tarjetas activas.
  - Sin Negociables no aparece «Negociados»; sin Principios no aparece «Valores».
  - Categoría apagada, Negociados, Valores o palabras de seguridad apagados muestran un aviso (`module-off.tsx`) si se llega por un enlace viejo.
  - La navegación entre categorías, la búsqueda, el PDF (resumen, secciones y Negociados), la página de plantillas, la revisión con IA y el repaso usan solo lo activo.
  - Los errores `category_off` y `safe_words_off` se muestran como «Esa parte está apagada en este espacio».
- **Textos:** tutoriales (asistente y cabecera del espacio) y guía («Cómo se relacionan») mencionan que las categorías se eligen y se pueden apagar.

## 2026-12-31 — Búsqueda por categoría y vista de revisión con IA

- **Búsqueda en cada categoría** (pedido del usuario): barra en Principios, Negociables, No negociables y Límites (`src/components/agreements/category-search.tsx`). Busca en título, detalle, «Qué necesito y cómo» y notas; filtra por persona (solo las que aparecen en esa categoría) y, fuera de Principios, por estado. Las tarjetas no se vuelven a pedir: las que no coinciden se ocultan con `hidden` (conservan su estado), el título resalta la coincidencia y, si coincidió en otro texto, la tarjeta lo dice arriba. Filtros en la URL (`?q=&person=&status=`, los mismos nombres que en la página del espacio).
- La lógica de búsqueda pasó a `src/lib/search.ts` (la usan la página del espacio y la de categoría); `Highlight` en `src/components/spaces/search-highlight.tsx`.
- Los chips de valor y de persona externa ahora son de cliente (`src/components/agreements/filter-chip.tsx`) y conservan la búsqueda al cambiar de chip; van debajo de la barra. `?focus=` sigue igual.
- Tutorial de categoría: paso nuevo `categorySearch` (revisión `categoryThree`, quien ya vio el tutorial ve solo lo nuevo).
- **Vista de revisión con IA** (pedido del usuario): cada sugerencia se clasifica en pendiente, «Ya aplicadas» (el texto actual ya es el propuesto, también si se corrigió a mano o con «Corregir este acuerdo») o «Desactualizadas» (su acuerdo se borró o cambió después de la revisión: texto distinto del revisado o, sin corrección directa, `updated_at` posterior). Las dos últimas van plegadas al final. Filtros en la URL (`?category=<slug>&mine=1`): por categoría con contadores y «Solo mis acuerdos»; también filtran los enlaces sugeridos. Botón «Revisar de nuevo» junto a «Hubo cambios…». Si hay acuerdos que no entran en una revisión por el límite de texto, una lista plegable los muestra. Correcciones largas (más de 140 caracteres o con saltos de línea) se ven en dos líneas: «Antes» y «Después». Tutorial: paso `reviewFilters` (revisión `reviewThree`).
- El aviso «Qué se envía» de la revisión decía «títulos, detalles y categorías»; desde que existe «Qué necesito y cómo» también se envía (la política de privacidad ya lo decía). Texto corregido en es/en (aprobado por el usuario).
- «Qué necesito y cómo» ya va a la revisión como contexto; las correcciones directas siguen siendo solo de título y detalle.
- Verificado: `tsc`, `eslint` (sin avisos nuevos) y `next build`; desplegado en Vercel (`1baa7e5`, `15ba0a0`). Probado por el usuario en producción: todo funciona.

## 2026-12-29 — Licencia del código

- Pedido del usuario: permitir usar y compartir el código, pero no ganar dinero con él. Ninguna Creative Commons ni licencia de «código visible» exige permiso previo, y CC no se recomienda para software; elegida **PolyForm Noncommercial 1.0.0** (texto oficial sin cambios, comparado con el repositorio de PolyForm, más la línea `Required Notice: Copyright (c) 2026 Raúl Díaz (https://github.com/Raukdv/polyagreement)`). Permite uso, cambios y distribución con fines no comerciales (incluidas organizaciones sin fines de lucro, educativas y públicas aunque tengan financiamiento); el uso comercial pide licencia aparte por el correo de contacto. Sección «License» en el README y `license` en `package.json`/`package-lock.json` (SPDX `PolyForm-Noncommercial-1.0.0`). Aprobada por el usuario. Los Términos de la app no cambian.

## 2026-12-29 — README y ROADMAP al día

- Pedido del usuario, para GitHub. `README.md` (inglés): funciones agrupadas, stack, instalación con las 35 migraciones en una tabla plegable, SMTP y plantillas de correo, secretos de Vault (`site_url`, `resend_api_key`, `email_from`, `push_secret`), Google, tabla de variables de entorno, Android, seguridad y estructura nueva. `ROADMAP.md` (español): fases 0–6 resumidas y fases nuevas 7–13 con todo lo hecho desde el 2026-12-23; avisos push y Google Play marcados en pausa.

## 2026-12-28 — Avisos push

- Decisiones del usuario: el aviso dice solo de qué se trata (sin nombres de personas, espacios ni acuerdos, porque se ve con la pantalla bloqueada); se envían todos los avisos nuevos de la campana (un aviso agrupado que solo sube el contador no vuelve a enviarse); tarjeta en Perfil + sugerencia descartable en la campana; APK 1.0.1 con delegación de notificaciones.
- Migración `20270125000000_push_notifications.sql`: tabla `push_subscriptions` (endpoint https único, claves con formato, hasta 10 dispositivos por persona; RLS: ver y borrar los propios; escribir solo con `save_push_subscription`, security definer; si otra cuenta entra en el mismo dispositivo, se lo queda). `forget_push_endpoints(secret, endpoints)` para anon, con el secreto de Vault `push_secret`. Trigger por sentencia `notifications_push` (AFTER INSERT con tabla de transición): una sola llamada `net.http_post` a `${site_url}/api/push` con Bearer `push_secret`, solo para personas con dispositivos; manda ids, tipo, idioma, categoría y si es de prueba, nunca títulos ni nombres. Sin `push_secret` en Vault no hace nada; si pg_net falla, la campana sigue igual.
- `POST /api/push` (`src/app/api/push/route.ts`): 503 sin configurar, 401 con otro secreto (comparación de tiempo constante), 400 si no valida (zod, `src/lib/push/messages.ts`); cifra y envía con `web-push` (VAPID, TTL 1 día, urgencia normal); 404/410 → `forget_push_endpoints`. Sin sesión ni lecturas de la BD. Envío y conteo en `deliverPushes` (`src/lib/push/deliver.ts`). El proxy ya no pasa por `api/`.
- Cliente (`src/lib/push/client.ts`): activar (pide permiso, registra el worker si hace falta, se suscribe con la clave pública y guarda con una acción de servidor), desactivar, sincronizar una vez por pestaña (el dispositivo queda en la cuenta con sesión; si la clave cambió, rehace la suscripción) y salir: al cerrar sesión (`LogoutForm`, también en `/consent`) se borra la suscripción del navegador y su fila.
- `public/sw.js`: eventos `push` (título PolyAgreement, el tipo de aviso, ícono y `badge-96.png` blanco, tag = id del aviso) y `notificationclick` (solo mismo origen: enfoca una ventana abierta o abre una).
- UI: tarjeta «Avisos en este dispositivo» en Perfil (activados, desactivados, bloqueados o no disponibles), sugerencia en la campana («Activar» / «Ahora no», que la oculta en ese dispositivo), paso de tutorial `profilePush` (revisión `profileFour`) y frase en el paso de la campana. Textos de los 29 tipos sin nombres (es/en) en `dict.push`.
- Android: `twa-manifest.json` 1.0.1 (código 2), `enableNotifications: true`, `monochromeIconUrl` → `badge-96.png` (también en el manifest web con `purpose: monochrome`); nota en `android/README.md`.
- Privacidad (es/en): datos del dispositivo (dirección de envío y claves; solo el tipo de aviso; se desactiva en Perfil o al cerrar sesión; se borra si el servicio dice que ya no existe), usos, proveedor «servicio de avisos del navegador o del teléfono» (recibe cada aviso cifrado, sin poder leerlo) y plazos (se borra con la cuenta). Aprobada por el usuario. Fecha legal y `CONSENT_VERSION` sin cambios.
- Variables: `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `PUSH_WEBHOOK_SECRET` (`.env.example`); en Vault, `push_secret` con el mismo valor que `PUSH_WEBHOOK_SECRET`. Dependencias: `web-push`, `@types/web-push`.
- Verificado: tsc, eslint (sin avisos nuevos), `next build`; Postgres local con todas las migraciones (sin secreto no llama; una llamada por sentencia; solo personas con dispositivos; sin nombres; un aviso agrupado no reenvía; prueba con detalle nulo; RLS; formatos; anon no guarda ni lee; secreto incorrecto o nulo → 0; tope de 10; un pg_net que falla no rompe `notify`; borrado en cascada); 21 pruebas unitarias (esquema, textos, destinos, conteos y olvido); punta a punta en local con claves desechables, servicio de avisos falso (https) y Supabase falso: 401/400/405, aviso descifrado con `http_ece` correcto y sin nombres, cabeceras TTL/Urgency/aes128gcm/VAPID, `forget` solo con el dispositivo 410; Edge headless con vista previa temporal (borrada): tarjeta y sugerencia con permiso «default», «granted» y «denied», es/en, claro y oscuro. Migración aplicada por el usuario y verificada en solo lectura: columnas, restricciones, índices, RLS con 2 políticas, `authenticated` solo SELECT/DELETE, las 3 funciones security definer con `search_path=""` y cuerpo idéntico al archivo, `forget` para anon y authenticated, `save` solo authenticated, la del trigger para nadie; trigger AFTER INSERT por sentencia con `new_notifications`; `site_url` de Vault = producción; `push_secret` todavía no existe; 0 filas; por la API anónima: tabla y `save_push_subscription` → 42501.
- Desplegado (`1fc4c84`): variables en Vercel antes del build (la ruta responde 401 y no 503), `push_secret` creado por el usuario e igual a `PUSH_WEBHOOK_SECRET` (comprobado sin mostrarlo: 400 con cuerpo vacío y comparación booleana en SQL). Proyecto Android regenerado (`bubblewrap update`: versionCode 2, `POST_NOTIFICATIONS`, `DelegationService` con `SMALL_ICON`), APK 1.0.1 compilada e instalada por el usuario. Su teléfono no tiene Chrome: la app abre como pestaña de Firefox (sin TWA) y la suscripción guardada es la de Firefox (servicio de Mozilla). Sin prueba real de entrega todavía: **en pausa** por decisión del usuario (2026-12-29).

## 2026-12-28 — Subir una foto propia

- Idea 9 (última opción de la foto de perfil). Decisiones del usuario: editor para ajustar antes de guardar (mover y acercar); frase corta en «Uso aceptable» de los Términos.
- **Sin migración**: usa el bucket `avatars`, sus políticas (carpeta propia, máximo 2 archivos) y `profiles.photo_path` de la foto de Google.
- `PhotoUpload` (`src/components/profile/photo-upload.tsx`): elige un archivo (JPEG, PNG, WebP, HEIC/HEIF o AVIF si el navegador lo abre; máximo 20 MB), lo decodifica con la rotación de la foto aplicada (`createImageBitmap` con `imageOrientation: "from-image"`, o `<img>` si falla) y lo reduce a 1024 px de lado corto. En un diálogo: vista cuadrada de 240 px que se arrastra (puntero, `touch-none`), rueda, flechas y teclas + y − para acercar, y un control de zoom (1× a 4×) que acerca alrededor del centro; la imagen siempre cubre el cuadrado. La vista previa y la foto guardada usan el mismo cálculo. Guarda 256×256 WebP (calidad 0,85, o 0,7 si pasa de 200 KB) o JPEG sobre blanco si el navegador no codifica WebP. El archivo original y sus metadatos (ubicación, cámara) no salen del dispositivo.
- La acción `uploadPhoto` se llama directo (no con `useActionState`) y el toast sale de `sonner` en el cliente: la tarjeta del avatar se vuelve a montar al cambiar la foto (key) y el resultado se perdería.
- Servidor: `uploadPhoto` en `actions/profile.ts` (primero la sesión, luego `readUploadedPhoto`: tamaño 1 B a 200 KB y tipo real por los primeros bytes; SVG u otros archivos con etiqueta de imagen se rechazan). `storePhoto` en `photo-storage.ts` reúne el guardado que antes estaba en `copyGooglePhoto` (borra restos, sube con nombre nuevo, actualiza `photo_path`, borra la anterior; si falla la actualización borra la nueva). `PHOTO_MAX_BYTES` y `PHOTO_SIZE` en `photos.ts`.
- Perfil: el bloque «Foto de Google» pasa a «Tu foto» y se ve siempre: «Subir una foto» / «Subir otra foto», «Usar mi foto de Google» si la cuenta tiene una, y «Quitar la foto». Texto del paso `profileAvatar` del tutorial actualizado (es/en).
- Privacidad (es/en): avatar «una foto que subas o tu foto de Google»; párrafo nuevo sobre la foto subida (recorte en el navegador, sin archivo original ni metadatos, Supabase, enlace difícil de adivinar, quitarla cuando quieras); proveedores: «si usas una foto de perfil». Términos (es/en), «Uso aceptable»: no subir como foto de perfil imágenes de otras personas sin su permiso o con contenido sexual o violento. Textos aprobados por el usuario. Fecha legal y `CONSENT_VERSION` sin cambios.
- Verificado: tsc, eslint (sin avisos nuevos), `next build`; 19 pruebas unitarias (`readUploadedPhoto`: WebP/JPEG/PNG, SVG con etiqueta WebP, vacío, tamaño límite; `storePhoto` con cliente simulado: orden borrar restos → subir → actualizar → borrar anterior, y fallos de lectura, listado, subida y actualización sin dejar cambios); Edge headless con vista previa temporal (borrada): diálogo, arrastre, zoom con el control, flechas, foto con EXIF de rotación 6 se ve derecha, modo oscuro, y lo enviado es WebP 256×256 sin EXIF (petición interceptada, sin llegar al servidor); tarjeta del Perfil en 390 y 1280 px.

## 2026-12-28 — PWA y preparación de la app Android

- Idea 7 y app móvil. Decisiones del usuario: TWA (Bubblewrap), APK directo por ahora, página «Sin conexión», compilar en esta PC; package `app.polyagreement` (no `com.lngeneralservices…`, para no ligar la app a LN).
- **PWA**: `src/app/manifest.ts` (`/manifest.webmanifest`: standalone, `id`/`start_url`/`scope` `/`, íconos 192, 512 y maskable 512 en `public/icons/`, generados con sharp desde `icon.svg`). `viewport.themeColor` claro `#ffffff` / oscuro `#100e14` por media query, y `ThemeColorSync` en `ThemeProvider` lo ajusta al tema elegido en la app. `appleWebApp` en los metadatos.
- **Service worker** `public/sw.js`: solo guarda `/offline.html` (bilingüe según la cookie de idioma, con el tema del dispositivo y botón «Reintentar»; se recarga sola al volver la conexión). Ante un fallo de red en una navegación muestra esa página; no guarda páginas, datos ni respuestas. Navigation preload activado. Se registra solo en producción (`ServiceWorkerRegister`, `updateViaCache: 'none'`). Cabeceras de `/sw.js` en `next.config.ts` (sin caché, CSP `'self'`).
- `proxy.ts`: el matcher ya no redirige `sw.js`, `offline.html`, `manifest.webmanifest` ni `/.well-known/` (antes los mandaba a `/es/...`).
- **Android**: Bubblewrap 1.28.1, JDK 17.0.11 (Temurin x64) y Android SDK (cmdline-tools 19.0, build-tools 36.1.0, android-36, platform-tools) en `%LOCALAPPDATA%\bubblewrap-cli`, fuera del repo; descargas comprobadas con checksum. Las cmdline-tools 24 se descartaron: delegan en «Android CLI», que envía métricas de uso por defecto (se ejecutó una vez antes de notarlo; se quitó lo que instaló en `~/.android`). En el repo: `android/twa-manifest.json` (colores claro/oscuro, sin delegación de notificaciones, llave `./android.keystore` alias `polyagreement`, versión 1.0.0 / 1), `android/.gitignore` (proyecto generado, APK/AAB y llaves) y `android/README.md`; `*.keystore` y `*.jks` también en el `.gitignore` raíz.
- Privacidad (es/en), sección «Cookies»: frase nueva sobre lo que se guarda en el dispositivo sin cookies (tema y página «Sin conexión»; ni acuerdos ni datos personales). Aprobada por el usuario. Fecha legal y `CONSENT_VERSION` sin cambios.
- **Después del deploy de la PWA**: proyecto Gradle generado (`bubblewrap update --skipVersionUpgrade`, ignorado por git) y compilación sin firmar probada (`app.polyagreement` 1.0.0, targetSdk 36, sin permisos extra). La primera compilación falló porque al Gradle del proyecto le faltaba build-tools 35.0.0 (AGP lo bajó solo en la siguiente). En la sesión de Claude Code hay que quitar `NoDefaultCurrentDirectoryInExePath` para que corra `gradlew.bat`; en la terminal del usuario no. El usuario creó la llave y compiló firmado en su propia terminal (cmd: `"%LOCALAPPDATA%\bubblewrap-cli\..."`, sin `&` ni `$env:`). Huella SHA-256 del certificado sacada del APK con `apksigner verify --print-certs` (firma v2 y v3 verificadas) → `public/.well-known/assetlinks.json` (servido como JSON, el proxy no lo toca) y `fingerprints` en `twa-manifest.json`.
- Verificado: tsc, eslint, `next build` (`/manifest.webmanifest` estático); `next start` local: manifest, `sw.js` (cabeceras), `offline.html` e íconos sin redirección, etiquetas en el `<head>`; Edge headless: el worker se activa y controla la página, la caché solo tiene `/offline.html`, sin conexión una navegación muestra la página en español y oscuro y en inglés y claro, al volver la conexión carga la página real, las redirecciones (`/es/spaces` → login) siguen bien y el color de la barra sigue al tema elegido; `bubblewrap doctor` OK y `twa-manifest.json` válido.

## 2026-12-28 — Modo oscuro y foto de Google

- Ideas 8 y 9 (foto de Google). Decisiones del usuario: botón sol/luna arriba + selector en Perfil, guardado en el dispositivo; la foto se **copia** (no se enlaza) y se ve en todos lados (en el PDF sigue el animalito).
- **Modo oscuro** (sin migración): `next-themes` (`ThemeProvider` en el layout raíz, clase `dark` antes de pintar, por defecto «Según el sistema»). `ThemeToggle` en la barra pública y en la de la app; `ThemeSelect` (Claro / Oscuro / Según el sistema) en Perfil → Preferencias, fuera del formulario que se guarda. En `globals.css`: tokens oscuros con el tinte violeta de la marca y la escala arcoíris invertida en `.dark` (50 superficie oscura … 700 texto claro), así `bg-rb-x-100 text-rb-x-700` sigue legible sin variantes `dark:`. Avatares y el ícono de la app quedan en pastel en los dos temas (`--color-av-*`, `bg-av-*`, `bg-rainbow-icon`); fondo de `html` = `--background`; número de la campana con variante oscura. PDF y correos siguen en claro.
- **Foto de Google** (migración `20270124000000_profile_photo.sql`): `profiles.photo_path` (solo dentro de la carpeta propia, nombre aleatorio), bucket público `avatars` (200 KB, JPEG/PNG/WebP), políticas de carpeta propia y máximo 2 archivos con `avatars_file_count()` (security definer: una política no puede contar su propia tabla, da recursión). `copyGooglePhoto`: toma la foto de la identidad de Google (solo `lh3-6.googleusercontent.com`, https), la pide a 256 px, descarga con tope de tamaño, sin redirecciones y verificando los primeros bytes, la sube, actualiza el perfil y borra la anterior. `removePhoto` vuelve al animalito; `deleteAccount` vacía la carpeta antes de borrar la cuenta. Se muestra en `AvatarTile`/`PersonAvatar` (todas las vistas), en el mapa (tarjetas y red, recortada en círculo) y en el Perfil («Usar mi foto de Google», «Actualizar desde Google», «Quitar la foto»). La copia de datos incluye `photo_path`.
- Privacidad (es/en): datos de la cuenta, frase de Google, proveedores (Supabase almacena la copia), permisos de Google y plazos (la copia se borra con la cuenta). Aprobado por el usuario.
- Verificado: tsc, eslint, `next build`; capturas en claro y oscuro (portada, Guía, componentes de la app, Perfil); consola sin avisos y botón que alterna y guarda; Postgres local con `storage` simulado (18 casos: carpeta propia, máximo 2 archivos, rutas ajenas, anidadas o en la raíz, otra persona no ve ni borra); 22 pruebas de los ayudantes de la foto (hosts, tamaños, formatos, redirecciones) y una descarga real de la imagen genérica de Google sin redirección; en producción, solo lectura: `postgres` salta RLS, puede leer `storage.objects` y crear buckets, sin políticas previas. Migración aplicada por el usuario y verificada (solo lectura): columna y restricción, bucket público con límites, función security definer con `search_path=""` y cuerpo idéntico, solo `authenticated` la ejecuta, 3 políticas; archivo inexistente → «not found» y listado anónimo vacío.

## 2026-12-26 — Descargar mis datos

- Idea 6. Decisiones del usuario: solo lo suyo (sin nombres, correos ni ids de otras personas), JSON, tarjeta en el Perfil.
- Ruta `GET /[lang]/profile/data` (`src/app/[lang]/(app)/profile/data/route.ts`): JSON con `Content-Disposition: attachment` (`polyagreement-mis-datos-AAAA-MM-DD.json` / `my-data`), `Cache-Control: private, no-store`; sin sesión, el proxy manda al login; si falla una consulta, 500 sin detalles.
- `src/lib/data-export.ts` (`buildDataExport`): todas las lecturas con la sesión de la persona (RLS), paginadas de a 1000. Incluye perfil, métodos de acceso, tutoriales, espacios (descripción y tipos solo si los creó), acuerdos que escribió (texto, «Qué necesito y cómo», estado con `agreementStatus`, prueba, fecha de revisión, valores, palabras de seguridad, cuántas personas involucradas), notas, confirmaciones, posturas, propuestas, votos, respuestas y repasos iniciados, palabras de seguridad, valores propios, recordatorios, personas externas, vínculos (solo tipos, etiqueta y el nombre que puso ella), enlaces, resultados de IA, cambios del historial que hizo (sin nombres de personas externas) e invitaciones enviadas (sin el correo invitado). Los acuerdos de otras personas aparecen solo por título, como contexto. `agreementStatus` acepta ahora un tipo estructural.
- Perfil: tarjeta «Copia de tus datos» (descarga con `fetch` + blob para mostrar error si falla), aviso en el diálogo de «Eliminar mi cuenta», paso de tutorial `profileData`.
- Tutoriales: `TOUR_REVISIONS` pasa a una cadena por sección (`tourAutoStart`): quien vio `profileTwo` ve solo el paso nuevo (`profileThree`); quien vio `profile`, todos los agregados; las novedades siguen el orden del tutorial.
- Privacidad («Tus derechos», es/en): «Llevártelos» menciona «Descargar mis datos» (aprobado por el usuario).
- Verificado: tsc, eslint, `next build`; prueba de `buildDataExport` con cliente falso y datos inventados (22 comprobaciones: paginación de 2500 filas, estados, valores, sin ids ni nombres de otras personas); prueba de `tourAutoStart` (9 casos); en producción, solo lectura, una sola FK por cada relación incrustada; ruta sin sesión → 307 al login; vista previa a 390 px de la tarjeta y del diálogo.

## 2026-12-26 — Revisión de los tours y la Guía

- Idea 10, pedido del usuario: que los tutoriales y la Guía cubran todo lo nuevo. Decisiones: quien ya vio el tutorial de una sección ve solo las novedades, una vez; tarjeta propia de palabras de seguridad en la Guía.
- Novedades sin migración: `TOUR_REVISIONS` en `types.ts` (por sección: `key` nueva, `previous` y los pasos nuevos). Quien vio una versión anterior ve «Novedades en esta sección» y solo esos pasos; quien nunca lo vio, el completo; el botón (?) siempre el completo. Se guarda como visto con la clave nueva (`spacesTwo`, `spaceTwo`, `categoryTwo`, `reviewTwo`, `profileTwo`; solo letras, como pide la base). Si ningún paso nuevo está en pantalla, no sale ni se marca (vuelve a intentarlo en otra visita). `markTourSeen` acepta `TOUR_KEYS`.
- Pasos nuevos o reescritos (es/en): Espacios «Pendiente para ti»; Espacio: búsqueda («Qué necesito y cómo», «Me falta confirmar», «Para revisar»), categorías (avisos de color), tarjeta «Palabras de seguridad», Herramientas (con Repaso de acuerdos); Categoría: acuerdo («Qué necesito y cómo», «Ver más»), Estado, Fecha de revisión, Historial, Preparar la conversación, Relaciones (con palabras de seguridad) y Nuevo acuerdo (fecha y «de prueba»); Revisión con IA: enlaces sugeridos; Perfil: avatar, crear contraseña con Google y Eliminar cuenta.
- Tutoriales nuevos: Repaso de acuerdos (`round`: empezar, repaso abierto, tus respuestas, resumen, anteriores) y Palabras de seguridad (`safeWords`: lista y agregar).
- Marcas `data-tour` nuevas: `spacesPending`, `spaceSafeWords`, `agreementStatus` y `agreementReviewDate` (envoltorios con `empty:hidden`), `agreementHistory`, `agreementTalk`, `profileDelete`, `roundStart/Status/Stepper/Summary/Past`, `safeWordsList/New`.
- Guía (es/en): Negociables («de prueba»), tarjeta nueva «Quién está de acuerdo» (estado, confirmar de nuevo, historial), «Cómo escribir un buen acuerdo» («Qué necesito y cómo», fecha de revisión), «Revisiones periódicas» (fecha, repaso de acuerdos, preparar la conversación) y tarjeta nueva «Palabras de seguridad» en Comunicación y cuidado (qué son, semáforo, también para discusiones, parar sin discutir, consentimiento, uso en la app; sin estadísticas ni fuentes).
- Verificado: tsc, eslint y `next build`; vista previa temporal con el proveedor de tutoriales y estado inventado: visto `category` → novedades (6 pasos, se saltan los que no están en pantalla), visto `categoryTwo` → nada, sin ver → completo (7 pasos); tarjetas de acuerdo sin cambios de diseño con los envoltorios nuevos.

## 2026-12-26 — El acuerdo enlazado se muestra primero

- Pedido del usuario: al pulsar una relación que lleva a otra categoría, que ese acuerdo aparezca primero en la lista (no en su lugar por fecha de creación).
- `agreementHref(spaceHref, categoría, id)` en `types.ts` arma `/<categoría>?focus=<id>#agreement-<id>`. La página de la categoría pone ese acuerdo arriba y lo resalta (mismo anillo que `:target`) mientras `?focus` siga en la dirección.
- Se usa en todos los enlaces que llevan a un acuerdo desde otra página: relaciones a otra categoría, avisos de la campana, «Pendiente para ti», búsqueda del espacio, tarjetas de categoría, enlaces entre acuerdos, Negociados, revisión con IA, repaso de acuerdos (página y resumen), Valores y palabras de seguridad («Se usa en»). Las relaciones dentro de la misma categoría siguen siendo un ancla simple (solo bajan hasta el acuerdo).
- Verificado: tsc, eslint y `next build`. Sin migración.

## 2026-12-26 — Palabras de seguridad

- Pedido del usuario: «Palabras de seguridad» en la página del espacio, enlazables desde «Relaciones» en Negociables y No negociables (después también en Límites, decisión del usuario 2026-12-26; nunca en Principios); cada una con la palabra y un detalle corto. Decisiones: tarjeta junto a las 4 categorías + página propia; cualquier miembro agrega, edita quien la escribió, borra quien la escribió o el dueño del espacio; borrar una quita sus enlaces; PDF sí, IA no.
- Migración `20270122000000_safe_words.sql` (aplicada y verificada en producción 2026-12-26, ya con Límites: 2 tablas y `agreement_history.safe_word_id`, detalle obligatorio, checks, índices, 5 triggers, las 4 funciones con `security definer`, `search_path` vacío, código idéntico al archivo y sin `execute` para anon ni authenticated, RLS y 7 políticas, permisos por columna, checks de historial y avisos con los tipos nuevos; 0 palabras):
  - `safe_words` (palabra 1–60, detalle 1–300 obligatorio, ambos sin espacios sobrantes; única por espacio sin importar mayúsculas; `created_by` se borra con la cuenta) y `agreement_safe_words` (clave acuerdo + palabra).
  - `guard_safe_word` (máximo 20 por espacio, `54000`), `notify_safe_word_added` (aviso a las demás personas del espacio, sin el texto de la palabra), `guard_agreement_safe_word` (Negociables, No negociables y Límites, nunca Principios, y del mismo espacio), `agreement_history_on_safe_word` (historial «enlazó / quitó la palabra de seguridad»). Todas `security definer` con `search_path` vacío y sin `execute` para la app.
  - RLS: ver las del espacio (miembros); agregar como uno mismo; editar solo quien la escribió; borrar quien la escribió o el dueño. Enlazar: quien gestiona el acuerdo (`can_link_agreement`); quitar: quien gestiona el acuerdo o quien la enlazó. Permisos por columna.
  - `agreement_history.safe_word_id`; tipos nuevos de historial y de aviso.
- App: tarjeta «Palabras de seguridad · N» (ancho completo, verde azulado, ícono `OctagonPause`) con las 3 primeras y «Ver las N»; página `/spaces/[id]/safe-words` (lista con detalle, quién la agregó, «Se usa en» con enlaces a los acuerdos, editar y eliminar; formulario a la derecha con «N de 20»; nota «Solo las ven las personas del espacio. No se envían a la IA.»). En cada Negociable, No negociable y Límite, «Relaciones» muestra la fila «Palabras de seguridad» con etiquetas como las de las personas involucradas (palabra; el detalle al pasar el cursor y en su página; quitar). Al enlazar, se elige entre «Otro acuerdo» y «Palabras de seguridad»; en palabras se pueden marcar varias a la vez («Enlazar (N)», todas o ninguna). Aviso en la campana (lleva a la página). PDF: recuadro «Palabras de seguridad (N)» en la portada y línea por acuerdo.
- IA: no se envían (ni revisión ni «Preparar la conversación»).
- Pedido del usuario en la misma tanda: en Negociables, No negociables y Límites, los textos largos se doblan con «Ver más / Ver menos» (Detalles hasta 240 caracteres o 4 líneas; «Qué necesito y cómo» hasta 120 o 2 líneas; no se dobla si quedan menos de 40 caracteres ocultos). Principios se ven siempre completos.
- Privacidad («Lo que escribes», es/en): agrega «palabras de seguridad»; aprobado por el usuario.
- `database.types.ts` editado a mano.
- Verificado: pruebas en Postgres local (agregar, duplicado sin importar mayúsculas, detalle con espacios o largo, otro espacio, `created_by` falso, aviso sin texto, editar la de otra persona, enlazar en Negociable, rechazo en Principios (tras sumar Límites: Negociable, No negociable y Límite aceptan, con historial; Principio `22023`), otra palabra de otro espacio, enlazar sin gestionar el acuerdo, quitar sin permiso, borrar la palabra borra enlaces e historial, límite 20, borrar la cuenta, anon sin acceso; tras hacer obligatorio el detalle: sin detalle `23502`, con detalle ok, enlace e historial ok); tsc, eslint y `next build`; vista previa temporal a 390 y 1280 px (tarjeta con y sin palabras, etiquetas en Relaciones, selector con varias marcadas, formulario, «Ver más / Ver menos»); PDF de prueba con datos inventados (es).

## 2026-12-26 — Campo «Qué necesito y cómo» en los acuerdos

- Pedido del usuario: un campo nuevo debajo de Detalles en Negociables, No negociables y Límites (no en Principios), que también use la IA y salga en el PDF. Decisiones: un texto por acuerdo (lo escribe y edita quien escribió el acuerdo); las propuestas de cambio también pueden cambiarlo; opcional.
- Migración `20270121000000_agreement_needs.sql` (aplicada y verificada en producción 2026-12-26: 6 columnas, 3 checks, las 7 funciones con `security definer`, `search_path` vacío y código idéntico al archivo, solo la firma nueva de `propose_negotiation`, permisos correctos):
  - `agreements.needs` (hasta 2000 caracteres; check: nunca en Principios), `negotiation_requests.proposed_needs`, `negotiation_log.old_needs/new_needs`, `agreement_history.needs/old_needs`.
  - Redefine `agreement_history_on_insert`/`_on_update` (historial y vuelve a pedir confirmación si cambia), `restore_agreement_version` (lo restaura), `guard_agreement_negotiation` (bloqueado con una propuesta abierta), `notify_agreement_updated` (avisa), `settle_negotiation` (lo aplica al aceptar) y `propose_negotiation` (nuevo argumento `p_needs`; se borra la firma vieja y se vuelven a dar los permisos).
- App: campo en el formulario nuevo (con etiqueta, ayuda y ejemplo), en la edición y en la propuesta (con etiqueta pequeña); bloque en la tarjeta del acuerdo; comparación antes/después en propuestas, historial y Negociados; historial («ver versión»); búsqueda («En qué necesito y cómo»); repaso de acuerdos; PDF (tarjetas y Negociados).
- IA: la revisión del espacio lo recibe como contexto (nunca lo corrige; `PROMPT_VERSION` 5) y «Preparar la conversación» lo recibe en el acuerdo y en la propuesta (`CONVERSATION_PROMPT_VERSION` 2). Cortado a 500 caracteres como los detalles.
- Privacidad («Funciones con IA», es/en): agrega «Qué necesito y cómo» a lo que se envía a Groq; aprobado por el usuario.
- `database.types.ts` editado a mano.
- Verificado: 23 pruebas en Postgres local (Principios rechazado, largo máximo, historial al crear y editar, confirmaciones reiniciadas, aviso, no se puede pasar a Principios con el campo, restaurar y «ya es la versión actual», propuesta sin cambios rechazada, propuesta solo del campo, bloqueo con propuesta abierta, aceptar aplica, registro de negociados, historial «negotiated», confirmaciones de quienes aceptaron, propuesta que lo vacía, firma vieja borrada, permisos, `security definer` y `search_path` en las 7 funciones); tsc, eslint y `next build`; vista previa temporal a 390 y 1280 px (tarjeta, propuesta con comparación, edición y formulario nuevo).

## 2026-12-26 — Avatares de animalitos

- Idea 9 (opción íconos), pedido del usuario: animalitos con el mismo esquema de dibujo que el ícono de la app.
- Diseño: cuadrado redondeado (23 %, como el ícono) con fondo pastel `rb-<tono>-200`, borde negro al 6 % y el animal de Lucide en línea negra (trazo 2). 14 animales (gato, perro, conejo, panda, ardilla, pájaro, pato, tortuga, pez, caracol, camarón, insecto, gusano, rata) × 7 tonos del arcoíris.
- Migración `20270120000000_profile_avatar.sql` (aplicada y verificada en producción 2026-12-26: columna, check idéntico al archivo, comentario, RLS y políticas sin cambios, anon sin permisos): `profiles.avatar text` con check `animal:tono` (o null). Escribe cada persona la suya con el permiso y la política `profiles_update_self` que ya existían; la ven las personas con las que comparte espacio, como el nombre. Sin imágenes ni Storage.
- Sin elección (null): la app deriva el animal del id y el tono de `hueFor` (los colores de siempre no cambian). El tono elegido pasa a ser el color de la persona en toda la app (mapa, chips, Personas).
- `src/lib/avatars.ts` (lista, `parseAvatar`, `avatarKey`, `personLook`), `src/components/person-avatar.tsx` (`AvatarTile`, `PersonAvatar`, `ANIMAL_ICONS`).
- Perfil: tarjeta «Tu avatar» arriba (vista previa, 14 animales en el tono elegido, 7 colores, «Guardar avatar», «Usar el automático»); acción `updateAvatar`; paso nuevo del tour de Perfil (`profileAvatar`).
- Se ve en: encabezado (en lugar del ícono de usuario), Personas (tarjetas, filas de vínculos y resumen del espacio), chips de personas en los acuerdos, notas, resumen del repaso, mapa (tarjetas y red) y el mapa de ejemplo de la portada. Las personas externas siguen con inicial.
- Privacidad: «Tu cuenta» agrega «el avatar que elijas (uno de los animalitos de la app)» (es/en), aprobado por el usuario.
- `database.types.ts` editado a mano (`profiles.avatar`).
- Verificado: 12 pruebas en Postgres local (válidas, inválidas, mayúsculas, sufijo extra, null, solo la propia fila, la sincronización con auth no lo pisa, anon sin acceso, 98 combinaciones válidas); tsc, eslint y `next build`; vista previa temporal a 390 y 1280 px (selector, chips, mapa en tarjetas y red, portada).

## 2026-12-26 — Repaso de acuerdos (revisión guiada del espacio)

- Idea 5 de la lista nueva. Decisiones del usuario: ronda compartida; respuestas con nombre; nada cambia solo (el resumen ofrece atajos); cualquier miembro empieza, la cierra quien la empezó o el dueño, y se cierra sola cuando todas las personas respondieron todo.
- Migración `20270119000000_space_rounds.sql` (aplicada y verificada en producción 2026-12-26: tablas, RLS, permisos, `security definer` y código de las 7 funciones idéntico al archivo):
  - `space_rounds` (una abierta por espacio, índice único parcial) y `round_answers` («works» / «talk» / «obsolete» + comentario opcional de hasta 300 caracteres). Solo lectura para la app; todo se escribe con funciones.
  - `start_space_round`, `answer_space_round` (guarda o cambia la respuesta; la última cierra la ronda y avisa), `close_space_round`. Internas: `round_is_party` (principios: todos los miembros; el resto: autor y personas del acuerdo), `round_complete`, `notify_round`, `prune_space_rounds` (deja las 5 últimas cerradas, al cerrar).
  - RLS: rondas para los miembros; cada respuesta solo para quien puede ver ese acuerdo (`can_see_agreement`).
  - Avisos nuevos: `round_started`, `round_closed`.
  - Probado en Postgres local: 17 comprobaciones (ronda doble, espacio vacío, no miembro, acuerdo ajeno, respuesta o comentario inválidos, cambio de respuesta, visibilidad de acuerdos «solo involucrados», cierre automático y avisos, cerrar sin permiso, límite de 5, borrado en cascada, permisos).
- App:
  - Página `/spaces/[id]/round` («Repaso de acuerdos»): empezar; un acuerdo a la vez con «Sigue sirviendo / Hay que hablarlo / Ya no aplica» + comentario, progreso, saltar, anterior y la lista «Tus respuestas» para cambiarlas; resumen agrupado (hablarlo, ya no aplica, sigue sirviendo, sin respuestas) con nombres, comentarios, quién falta y atajos (proponer cambio / editar / ver; eliminar para quien puede); repasos anteriores plegados.
  - Página del espacio: el repaso es la primera herramienta, en una fila ancha con su descripción y «Te faltan N» si hay uno en curso. «Pendiente para ti»: grupo «Repaso de acuerdos». Campana: avisos que llevan a la página del repaso.
  - Privacidad (es/en): «Lo que escribes» suma «respuestas y comentarios de los repasos de acuerdos» (aprobado por el usuario 2026-12-26; sin pedir nueva aceptación).
- `database.types.ts` editado a mano (tablas y funciones nuevas).
- Verificado: tsc, eslint, `next build`; vista previa temporal a 390 y 1280 px con datos de ejemplo (herramientas, pasos, lista de respuestas, cambiar respuesta, resumen). Ruta temporal borrada.

## 2026-12-26 — Preparar la conversación con IA (+ corrección de la Privacidad)

- Idea 4 de la lista nueva. Decisiones del usuario: solo en acuerdos con propuesta de cambio abierta o con la fecha de revisión cumplida; las preguntas solo las ve quien las pide; se envía el texto actual y el propuesto, y solo título y categoría de los acuerdos enlazados (nunca el motivo de la propuesta, los votos, nombres ni notas).
- Migración `20270118000000_conversation_prep.sql` (aplicada y verificada en producción 2026-12-26): `space_reviews.kind` acepta `conversation`. Misma cuota (5 por persona en 24 h, 200 en la app), misma RLS (solo quien la pidió) y mismo borrado a los 90 días.
- `src/lib/ai/review.ts`: `buildConversationInput` (hash con acuerdo, textos, modo, modelo e idioma: mismo texto → se reutiliza sin gastar cuota) y `runConversationPrep` (3–4 preguntas abiertas y un resumen neutral; sin juzgar, sin tomar partido, sin decir si aceptar o dejar; si vuelven menos de 2 preguntas, cuenta como fallo y no se descuenta).
- `prepareConversation` en `actions/reviews.ts`; `getMyConversationPreps` en el DAL; `conversationMode()` en `types.ts` (propuesta / revisión / fin de la prueba).
- UI: botón «Preparar la conversación» junto a «Historial» en esos acuerdos; panel con las preguntas, «Copiar», fecha y aviso; si el acuerdo o la propuesta cambiaron, avisa y ofrece «Generar de nuevo». La nota de qué se envía aparece junto al botón de generar.
- Privacidad y Términos (es/en; texto aprobado por el usuario 2026-12-26, sin pedir nueva aceptación: `CONSENT_VERSION` sigue en 2026-12-24): la sección pasa a «Funciones con IA» y nombra revisar, comparar valores y preparar una conversación; agrega que «Comparar valores» envía posturas y comentarios sin nombres (ya se enviaban y la Privacidad no lo decía), el texto propuesto, que el resultado solo lo ve quien lo pidió y que si nadie del espacio usa estas funciones no se envía nada de ese espacio. Fecha de actualización: 26 de diciembre de 2026.
- Verificado: tsc, eslint, `next build`; vista previa temporal con preguntas de ejemplo (panel, estados sin preguntas / sin cuota, botón dentro de un acuerdo) y lo que se envía (sin motivo ni nombres). **Groq responde 403 «Access denied. Please check your network settings» desde el equipo local** (bloqueo de red o región): la calidad de las preguntas solo se puede probar en producción.

## 2026-12-26 — Fecha de revisión y acuerdos de prueba

- Idea 3 de la lista nueva. Decisiones del usuario: al llegar la fecha se vuelve a pedir confirmación; aviso solo en la campana (sin correo, sin tocar la Privacidad); fecha en todas las categorías y «de prueba» solo en Negociables; la fecha la pone, cambia o quita quien escribió el acuerdo.
- Migración `20270117000000_review_dates.sql` (pendiente de aplicar en producción):
  - `agreements`: `review_on date`, `is_trial`, `review_pending` (este último solo lo cambia la base de datos). Índice para el trabajo diario.
  - `guard_agreement_review` (security definer): fecha entre hoy y 2 años; cambiar la fecha quita la marca «Para revisar»; «de prueba» se apaga fuera de Negociables o sin fecha.
  - Historial: `review_set`, `review_cleared`, `review_due`, `reviewed` (con fecha y si es prueba). Avisos: `review_set`, `review_cleared`, `review_due` a quienes ven el acuerdo (principios: todo el espacio; resto: autor + involucrados).
  - `run_due_reviews()` en pg_cron `polyagreement-daily-reviews` (13:00 UTC): marca «Para revisar», borra las confirmaciones si hay 2+ personas (vuelve a Propuesto) y avisa. Al confirmar todas, la revisión queda hecha y se quita la fecha.
  - `mark_agreement_reviewed()`: para principios y acuerdos de una sola persona, quien lo escribió lo marca como revisado.
  - Probado en Postgres local: 12 comprobaciones (fechas fuera de rango, escritura directa de la marca, no autor, trabajo diario dos veces, confirmaciones, marcar, quitar fecha, permisos).
- App:
  - Formulario de acuerdo nuevo: «Fecha de revisión» (sin fecha, 1/3/6 meses, 1 año, otra fecha) y «Es de prueba» en Negociables.
  - En cada acuerdo: etiqueta «Revisar el…», «De prueba hasta el…» o «Para revisar» / «Terminó la prueba»; para quien lo escribió abre un editor (guardar, quitar fecha) y, si toca, «Marcar como revisado».
  - Tarjeta de categoría: «N para revisar» y marca en la lista. Búsqueda: filtro «Para revisar». «Pendiente para ti»: grupo «Toca revisar» (acuerdos propios sin confirmaciones). Campana e historial con fecha. PDF: línea con la fecha o «Para revisar».
- `database.types.ts` editado a mano esta vez (columnas nuevas y `mark_agreement_reviewed`): regenerarlo con la CLI la próxima vez que haya token.
- Producción: migración aplicada (2026-12-26). La primera aplicación dejó `guard_agreement_review` sin `security definer` (copia anterior a la corrección), lo que bloqueaba crear o editar acuerdos; se corrigió con `alter function … security definer` y se verificó (nadie había editado en ese rato). Lección: tras aplicar, comprobar siempre `prosecdef` de las funciones de trigger.
- Verificado: tsc, eslint, `next build`; vista previa temporal a 390 y 1280 px (etiquetas, editor con «Otra fecha» min mañana / máx +729 días, opción «En 3 meses», casilla de prueba solo en Negociables). Ruta temporal borrada.

## 2026-12-26 — Búsqueda y filtros en el espacio

- Idea 2 de la lista nueva (la eligió el usuario). Sin migración: filtra en el navegador lo que `getSpace` ya trae con la sesión (RLS), así que no muestra nada que la persona no pudiera ver.
- `src/components/spaces/space-search.tsx` (cliente), en la página del espacio bajo «Acuerdos», envolviendo las tarjetas de categoría:
  - Texto: títulos, detalles y notas legibles; sin distinguir tildes ni mayúsculas («dialogo» encuentra «Diálogo»). La coincidencia se resalta; si está en los detalles o en una nota, se muestra un fragmento («En una nota: …»).
  - Filtros: persona (miembros, y personas externas a las que afecta), estado (Me falta confirmar, Propuesto, Aceptado, En revisión) y valor (solo los que usa algún principio; el selector no aparece si no hay).
  - Con algo escrito o elegido, las tarjetas se cambian por los resultados agrupados por categoría (con su estado) y un botón «Limpiar»; sin coincidencias, un aviso.
  - Los filtros viven en la URL (`?q=&person=&status=&value=`) con `history.replaceState` (Next lo integra), así que al volver de un acuerdo siguen puestos.
- `searchData()` en la página arma los datos en el servidor (estado y «me falta confirmar» con `agreementStatus`/`agreementParties`). `STATUS_TONES` exportado de `agreement-status.tsx` para usar los mismos colores.
- Diccionario `search` es/en y paso del tour `spaceSearch`.
- Verificado: tsc, eslint, `next build`; vista previa con datos falsos (ruta temporal, ya borrada) a 390 y 1280 px: búsqueda sin tilde, filtros combinados, estado leído de la URL al recargar, «Limpiar» y sin resultados.

## 2026-12-26 — PDF al día con estado, valores y posturas

- Pedido del usuario: «ajusta el PDF para que vaya acorde con lo nuevo». El PDF (`src/lib/pdf/space-pdf.tsx`) no se tocaba desde la visibilidad; le faltaban el estado del historial y los valores de los principios.
- Cada acuerdo con 2 o más personas lleva una pastilla de estado con los colores de la app (Propuesto amarillo, Aceptado verde, En revisión azul) y una línea: «2 de 3 · Confirmaron: … · Falta: …», «Confirmaron: …» o «Hay una propuesta de cambio abierta.». Principios y acuerdos de una sola persona, sin estado (igual que en la app).
- Principios: «Valores: …» (catálogo traducido o etiqueta propia del espacio) y bloque «Posturas» con el nombre, la postura en su color (verde, amarillo o rojo) y el comentario entre comillas; «Sin postura: …» con los miembros que faltan. Solo si al menos una persona marcó postura.
- Resumen de la portada: filas por estado (Aceptado, Propuesto, En revisión) bajo «Estado», si hay alguno.
- Diccionario: `pdf.status`, `pdf.confirmedBy` (es/en); el resto reutiliza `history.*` y `values.*`.
- Verificado: tsc, eslint, `next build`; PDF de prueba es/en con datos falsos (ruta temporal, ya borrada) revisado página por página.

## 2026-12-26 — Página del espacio más ordenada

- Pedido del usuario (captura de la página de un espacio: «¿se puede mejorar el UI/UX?»). Aplicadas las 4 mejoras propuestas. Sin migración.
- **Tarjetas de categoría** (`category-card.tsx`, ahora sin componente cliente): sin el desplegable «Ver N más» (competía con «Ver acuerdos»); un solo enlace «Ver los N» (o «Ver acuerdos» si hay 3 o menos). Hasta 3 títulos en 2 líneas cada uno (antes se cortaban en 1). Con menos de 3 acuerdos, un botón «+ Nuevo acuerdo» (o «Agrega el primero») que lleva a `#new-agreement` de la categoría y llena el hueco. Aviso verde «N por confirmar» (mis acuerdos en estado Propuesto que no confirmé) junto al amarillo «N por revisar». Borrado `category-preview-list.tsx`.
- **Herramientas** (`spaces/space-tools.tsx`): las 6 tarjetas grandes pasan a accesos compactos (icono, nombre y número en pastilla), 2 columnas en teléfono y 3 desde `sm`. La descripción queda como tooltip y para lectores de pantalla. Borrados los 6 `*-link.tsx` (solo se usaban aquí).
- **Recordatorio** plegado: una fila «Recordatorio · Apagado · Configurar»; el formulario se abre al pulsar, con «Cancelar», y el foco pasa a la frecuencia elegida. Activo se ve igual que antes.
- **Títulos de sección** «Acuerdos» y «Herramientas» (h2; los títulos de las tarjetas pasan a h3). La barra lateral baja `lg:pt-7` para alinearse con las tarjetas.
- Diccionario: `agreements.openAll/toConfirm/toConfirmOne` (quitados `showMore/showLess`), `spaces.sectionAgreements/sectionTools`, `reminders.off/setUp`; el tour nombra «Relaciones entre acuerdos» como en la tarjeta.
- Verificado: tsc, eslint, `next build`; vista previa con datos falsos a 390 y 1280 px y prueba de «Configurar» (ruta temporal, ya borrada).

## 2026-12-26 — «Pendiente para ti»

- Idea 1 de la lista nueva (la eligió el usuario). Sin migración: usa tablas y permisos que ya existen.
- `getPendingForMe` en `src/lib/dal.ts`: 4 consultas en paralelo (acuerdos que escribí, acuerdos donde participo, propuestas abiertas con sus votos, avisos `note_added` sin leer). Tres listas, más recientes primero:
  - **Confirmar**: acuerdos no base con 2 o más personas (autor + participantes), sin propuesta abierta, que yo no confirmé.
  - **Votar**: propuestas abiertas de acuerdos que veo y donde no voté (quien propone vota al proponer).
  - **Notas nuevas**: avisos de nota sin leer, con su contador.
- `src/components/spaces/pending-panel.tsx`: tarjeta en `/spaces` debajo de las invitaciones; se oculta si no hay nada. Hasta 4 filas por grupo y «y N más»; cada fila lleva al acuerdo (`#agreement-<id>`). Al abrir una nota, el aviso se marca leído.
- Diccionario `pending` es/en. Tipos `PendingItem`, `PendingNotes`, `PendingForMe` en `src/lib/types.ts`.
- Verificado: tsc, eslint, `next build`; las 4 consultas resuelven sus relaciones en PostgREST de producción (sin sesión dan 42501, no PGRST200); vista previa con datos falsos a 390 y 1280 px (ruta temporal, ya borrada).

## 2026-12-26 — Tipos de Supabase

- Pedido del usuario (pendiente de la lista). Sin Docker ni CLI instalada: el usuario creó un token personal **limitado al proyecto, solo lectura y con caducidad de 7 días**, en `.env.local` (`SUPABASE_ACCESS_TOKEN`, nunca en el chat ni en el repo).
- `src/lib/supabase/database.types.ts` generado con `npx supabase@latest gen types typescript` desde el esquema de producción (sin datos: solo tablas, columnas, relaciones y funciones; escaneado antes de copiarlo).
- `src/lib/supabase/types.ts`: `AppDatabase` = los tipos generados más lo que el generador no sabe: `space_id` es opcional al insertar en las 7 tablas donde lo rellena un trigger (participantes, notas, valores, posturas, personas externas en acuerdos, vínculos externos, enlaces).
- Clientes tipados: `createServerClient<AppDatabase>` en `lib/supabase/server.ts` y en `proxy.ts`. Ahora TypeScript revisa nombres de columnas, filas leídas y argumentos de las funciones.
- Lo que salió al tiparlo (sin cambio de comportamiento): `set_member_bond` y `propose_negotiation` reciben `undefined` en vez de `null` en los parámetros opcionales (se usa el valor por defecto de SQL, que es null; comprobado que PostgREST encuentra la función sin ellos); la corrección de la IA actualiza `title` o `description` con un objeto explícito; la negociación convierte `status` y `decision` (texto con check) al tipo de la app; fuera los casts de los conteos de espacios.
- Los casts de texto a uniones (categoría, tipo de espacio, etc.) siguen: en la base son `text` con un check, así que el generador los da como `string`.
- La CLI deja `supabase/.temp/` (proyecto enlazado): borrada y agregada a `.gitignore`.
- tsc, eslint y `next build` correctos.

## 2026-12-26 — Aviso al nuevo dueño de un espacio

- Pedido del usuario (pendiente de la lista): cuando alguien elimina su cuenta y un espacio pasa a otra persona, esa persona recibe un aviso.
- Migración `20270116000000_space_transferred_notice.sql`: tipo de aviso `space_transferred` y `delete_my_account()` recreada igual que antes, más `notify(heredero, 'space_transferred', espacio, null, quien borra)` tras el traspaso. El aviso se escribe mientras el perfil aún existe; su autor queda nulo al borrarse.
- App: texto «Ahora gestionas el espacio «X»: la persona que lo creó eliminó su cuenta» (es/en), icono de llave; el diálogo de «Eliminar mi cuenta» dice que a quien hereda le llega un aviso.
- Probado en Postgres local: el espacio compartido pasa a B y B recibe el aviso (lo ve por RLS), C no; el espacio sin nadie más se borra; autor nulo; `delete_my_account` sigue solo para `authenticated`. tsc, eslint y `next build` correctos.
- **El código no depende de la migración** (solo un tipo de aviso nuevo), pero el aviso solo se crea cuando esté aplicada.
- Migración aplicada por el usuario y verificada en solo lectura: `space_transferred` permitido en el check; `delete_my_account` con el aviso, security definer, `search_path` vacío, solo `authenticated`.

## 2026-12-26 — Datos de los estudios en la Guía y acuerdos nuevos en plantillas

- Pedido del usuario (opción elegida): la parte que faltaba de los estudios revisados el 2026-12-24. Solo texto, sin migración.
- Fuentes comprobadas otra vez antes de escribir: resumen de Warren 2012 en Europe PMC; resumen de Séguin 2017 en OpenAlex, y volumen y páginas en Crossref (PubMed, SAGE y ResearchGate no dejan leer de forma automática).
- Guía (es/en):
  - «Cómo escribir un buen acuerdo»: en 434 parejas jóvenes, solo la mitad coincidía en tener un acuerdo explícito de monogamia (remite a «La monogamia también se acuerda»). Fuente Warren 2012.
  - «Salud sexual»: las parejas que más hablaban de cuidar su salud tenían más a menudo un acuerdo de monogamia y se hacían más la prueba del VIH (asociación del resumen). Fuente Warren 2012.
  - «¿Funcionan igual de bien?»: Canadá, 3463 personas de distintas orientaciones; monógamas, abiertas y poliamorosas con calidad y equidad altas y sin diferencias. Fuente nueva `seguin2017` (Sexualities 20(1–2), 86–104).
- Plantillas (es/en), un acuerdo nuevo en 6 (ninguna pasa de 10):
  - Pareja: «Hablamos de qué es exclusivo entre nosotros» (negociable; lo sexual, lo afectivo, lo que pasa en línea, y hablar de la atracción sin culpa).
  - Relación abierta y Poliamor: «Si rompemos un acuerdo, lo contamos pronto y lo revisamos» (negociable).
  - Equipo de trabajo, Socios y Cliente y proveedor: «Decimos lo que esperamos, aunque parezca obvio» (principio).
- tsc, eslint y `next build` correctos; los textos nuevos están en `/es/guide` y `/en/guide` generadas.

## 2026-12-25 — Enlaces sugeridos por la IA

- Pedido del usuario (opción elegida): que la revisión con IA proponga enlaces entre acuerdos y se acepten o descarten uno por uno. Sin migración: las sugerencias van dentro del resultado de la revisión (`space_reviews.result.links`), con la misma cuota (5 cada 24 h).
- Prompt v4 (`src/lib/ai/review.ts`): además de los problemas, hasta 12 enlaces `origin` (nace de), `conditions` (condiciona a) o `related`, con un motivo corto; solo conexiones claras, nunca entre duplicados o contradicciones. Guía de categorías según NOTES.md → «Enlaces entre acuerdos».
- **Privacidad:** a Groq se sigue enviando solo título, detalles y categoría (lo que dicen la página de revisión y la política). Los enlaces que ya existen no se envían: las sugerencias repetidas se quitan después, en el servidor.
- Validación: solo ids enviados, nunca el mismo acuerdo, cada par una vez, sin pares ya enlazados, tipo válido, máximo 8; si la dirección va al revés según el rango de categorías (principio → no negociable → límite → negociable), se gira.
- Página de revisión: sección «Enlaces sugeridos» con los dos acuerdos (enlaces a cada uno), la relación, el motivo, «Enlazar» (la acción `addLink` de siempre, con las reglas de RLS) y «Descartar» (guardado solo en este navegador, por revisión, con «Volver a mostrar los descartados»). Si ya están enlazados: «Enlazados». Si la persona no participa en ninguno: nota «Solo quien participa…». `canManageLinks` y `areLinked` pasan a `lib/links.ts` (los usa también la sección de enlaces de cada acuerdo).
- Groq bloquea las conexiones desde Venezuela (403), así que el prompt real no se pudo probar en local: se probó el parseo con una respuesta simulada (válido, al revés en `origin` y `conditions`, par repetido, par ya enlazado, id desconocido, mismo acuerdo, tipo inválido) y la UI a 390 px (ruta temporal, borrada). tsc, eslint y `next build` correctos.
- Las revisiones anteriores no tienen enlaces; al cambiar la versión del prompt aparecen como «Hubo cambios» y una nueva revisión los trae.

## 2026-12-25 — Historial y estado de los acuerdos

- Pedido del usuario: historial de cada acuerdo y estado propuesto / aceptado / en revisión. Decisiones: el estado lo confirman las personas («Estoy de acuerdo»); se guarda todo; quien escribió el acuerdo puede volver a una versión anterior; los acuerdos que ya existían quedan aceptados por quienes están hoy.
- Migración `20270115000000_agreement_history.sql`:
  - `agreement_confirmations` (quién confirmó el texto actual) y `agreement_history` (eventos: creado, editado, negociado, restaurado, visibilidad, personas que entran o salen, personas externas, enlaces, valores, confirmaciones, aceptado). Solo los escriben triggers; se leen con `can_see_agreement`.
  - Si cambia el título, los detalles o la categoría, las confirmaciones se reinician (queda el autor; en un cambio negociado, quienes lo aceptaron). Si sale la última persona que faltaba, queda aceptado.
  - RPC `confirm_agreement` (avisa con la notificación nueva `agreement_accepted` cuando todas confirman) y `restore_agreement_version` (solo el autor, no con una propuesta abierta; la categoría no cambia).
  - Los eventos de una persona externa se borran con ella (no queda su nombre). Al borrar una cuenta, sus eventos quedan sin autor («Alguien»).
  - Datos existentes: cambios negociados del `negotiation_log` con su fecha, un evento «Empieza el historial completo» y confirmaciones del autor y las personas involucradas.
  - Probada en Postgres local: backfill, reinicio de confirmaciones, confirmar (sin duplicados, no-partes y principios rechazados), aviso, entrar y salir, visibilidad, restaurar (permisos, «ya es la versión actual», GUC limpio), negociación, enlaces en ambos lados, externos, valores, RLS (involucrado vs. espacio, anon), borrado en cascada y `delete_my_account`.
- UI: en cada acuerdo, estado con «1 de 3» y «Falta: …», botón «Estoy de acuerdo» y «Historial» (se carga al abrir y se recarga tras cada cambio) con comparación antes/después, cambio de categoría, «Versión actual» y «Volver a esta versión». Sin estado en principios ni en acuerdos de una sola persona. Los enlaces con acuerdos que la persona no puede ver no aparecen.
- tsc, eslint y `next build` correctos; vista previa a 390 px (es) y 360 px (en) con datos de prueba (ruta temporal, borrada).
- **El código necesita la migración** (la consulta del espacio lee `agreement_confirmations`): aplicarla antes del push.
- Migración aplicada por el usuario y verificada en solo lectura: RLS y una política SELECT en las dos tablas, solo `authenticated` lee; 6 triggers; funciones security definer con `search_path` vacío (triggers y `agreement_all_confirmed` sin permiso de ejecución; las 2 RPC solo `authenticated`); aviso `agreement_accepted` permitido. Backfill: 44 acuerdos con evento inicial, 2 negociados (= `negotiation_log`), 48 confirmaciones (= autor + personas), todos aceptados. PostgREST resuelve los embeds nuevos (anon recibe 42501).

## 2026-12-24 — Seguridad de cuentas: solo Google y correo sin confirmar

- Pedido del usuario (opción elegida): con Google abierto a todos, activar «Confirm email» y que quien entra solo con Google pueda crear una contraseña o cambiar su correo.
- Migración `20270114000000_has_password.sql`: `my_account_has_password()` (security definer, solo `authenticated`) responde sí o no para la propia cuenta (`auth.users.encrypted_password`, que la app no puede leer). Probada en Postgres local: con contraseña → true; vacía o nula (Google) → false; sin sesión → false; anon sin permiso; `authenticated` sigue sin leer `auth.users`.
- Perfil: si la cuenta no tiene contraseña, «Crear contraseña» en vez de «Cambiar contraseña». Pide haber entrado con Google en los últimos 10 minutos (claim `amr` con método `oauth`, firmado); si no, muestra «Volver a entrar con Google», que vuelve a Perfil (`signInWithGoogle` ahora acepta `next=/[lang]/profile`). Acción `createPassword`: vuelve a comprobar todo en el servidor, cierra las otras sesiones. El cambio de correo de una cuenta sin contraseña muestra «primero crea una contraseña» (y el servidor lo rechaza).
- Login con la contraseña correcta pero el correo sin confirmar (`email_not_confirmed`): reenvía el enlace de confirmación (Supabase limita la frecuencia) y lo dice.
- Antes de la migración nadie cambia de vista (la comprobación responde «tiene contraseña»). tsc, eslint y `next build` correctos; vista previa a 390 px de los tres estados (ruta temporal, borrada).
- En producción (solo lectura): 3 usuarios, todos confirmados y con contraseña → activar «Confirm email» no deja a nadie fuera.
- Textos en inglés: comillas inglesas “…” en lugar de «…».

## 2026-12-24 — Google publicado y consentimiento en producción

- Push de privacidad, términos y consentimiento; migración `20270113000000_consent.sql` aplicada y verificada en solo lectura. Páginas legales y pie comprobados en producción; casilla obligatoria en el registro (texto del DOM, sin captura).
- Google Auth Platform: Branding con página principal, `/en/privacy`, `/en/terms`, dominios autorizados (lngeneralservices.com y el de Supabase), sin logo; **app publicada «En producción»** con usuarios externos. La marca queda sin verificar a propósito (pediría probar en Search Console la propiedad de lngeneralservices.com, que es de LN): la pantalla de Google muestra el dominio, no el nombre. Verificar cuando haya dominio propio.
- `NEXT_PUBLIC_GOOGLE_SIGNIN=true` en Vercel y redeploy: botón con logo en login y registro es/en; el clic llega a la pantalla de Google con el callback de Supabase.
- Prueba del usuario con su cuenta principal: `/consent?next=/es/spaces` → aceptar → «Mis espacios». En la BD: 1 perfil con la versión 2026-12-24 y fecha del servidor, 2 sin aceptar todavía; sin cuentas duplicadas.

## 2026-12-24 — Privacidad, términos y consentimiento

- Pedido del usuario: política de privacidad con su nombre y correo, que deje claro que es el desarrollador independiente y que LN General Services solo presta el subdominio; casilla de consentimiento en el registro.
- Páginas públicas `/[lang]/privacy` y `/[lang]/terms` (es/en), textos en `src/content/legal/` con marcas `{email}`, `{privacy}`, `{terms}`, `{guide}` que se vuelven enlaces (`components/legal/legal-document.tsx`, `lib/rich-text.tsx`). Contenido según NOTES.md → «Legal»: responsable Raúl Díaz (Venezuela), LN sin participación ni acceso a los datos, datos que se guardan, datos íntimos o de salud con consentimiento explícito, revisión con IA (Groq), proveedores en EE. UU., plazos reales (avisos 30/90 días, revisiones IA 90 días, invitaciones 7 días), derechos con respuesta en 20 días hábiles, personas externas, 18+, cookies, datos de Google (uso limitado), ley venezolana sin quitar protecciones del país de cada persona.
- Pie de página en todo el sitio (`components/site-footer.tsx`): «PolyAgreement es un proyecto independiente de Raúl Díaz», Guía, Privacidad, Términos, Contacto (mailto).
- Consentimiento: `lib/consent.ts` (`CONSENT_VERSION = "2026-12-24"`; cambiarla vuelve a pedir aceptar a todas las cuentas). Casilla obligatoria en el registro (18+, términos, privacidad, datos íntimos o de salud; el servidor la vuelve a comprobar) que viaja como `consent_version` en los metadatos. Quien no aceptó la versión actual (Google, cuentas anteriores) va a `/[lang]/consent`: al entrar con contraseña, al volver de Google (con `next`, así no se pierde una invitación) y, como respaldo, desde el layout de la app. En `/consent`: resumen, casilla, «Aceptar y continuar», cerrar sesión o eliminar la cuenta.
- Migración `20270113000000_consent.sql`: `profiles.consent_version` y `consented_at`; trigger `profiles_stamp_consent` (la fecha la pone siempre la base de datos, la del cliente se ignora); `handle_new_user` copia el consentimiento del registro. Probada en Postgres local con todas las migraciones: registro con y sin consentimiento, versión larga recortada, aceptar desde `authenticated` con fecha del servidor, fecha falsa ignorada, otro perfil intocable (RLS), check de longitud, retirar borra la fecha.
- Si la migración aún no está, `needsConsent` no bloquea a nadie. tsc, eslint y `next build` correctos (privacidad y términos estáticos). Revisión visual a 390 px de privacidad, pie y `/consent` (ruta de vista previa temporal, borrada); registro comprobado solo por el texto.
- Borrador de autorización de uso gratuito del subdominio entre Raúl Díaz y LN General Services en `Downloads/autorizacion-subdominio-BORRADOR.md`, fuera del repo (pedido del usuario: no subirlo a la app).

## 2026-12-24 — Eliminar mi cuenta

- Pedido del usuario (para la política de privacidad: el derecho a borrar). Decidido: los espacios que la persona creó y tienen más miembros pasan al miembro que entró primero; los espacios donde está sola se borran; sus acuerdos, notas, propuestas y votos se borran en todos lados. Confirmación escribiendo ELIMINAR / DELETE (sirve para cuentas solo de Google, sin contraseña).
- Migración `20270112000000_delete_account.sql`: `delete_my_account()` (security definer, solo `authenticated`). Traspasa espacios y borra de forma explícita y en orden (espacios propios sin más miembros, acuerdos propios, participaciones, notas) mientras el perfil existe, y al final borra el usuario de `auth.users` (cascada al resto). Hacerlo solo por cascada fallaría: los triggers de «salió del acuerdo» escriben avisos que apuntan a un perfil ya borrado.
- Probado en Postgres local con todas las migraciones: anon sin permiso; sin sesión «not signed in»; espacio compartido pasa al miembro más antiguo (rol owner); espacio solo borrado; acuerdos, notas, propuestas e invitaciones de la persona borrados; acuerdos de otras personas intactos sin ella; avisos a otras personas con actor nulo. En producción, `postgres` tiene DELETE sobre `auth.users`.
- App: tarjeta «Eliminar mi cuenta» al final de Perfil (`components/profile/delete-account.tsx`) con diálogo que explica qué se borra; la acción `deleteAccount` comprueba la palabra en el servidor, llama a la función, cierra la sesión local y lleva a `/login?deleted=1`, que muestra «Tu cuenta se eliminó». Visto a 390 px con una página temporal (borrada); sin sesión lleva al login sin tocar la BD. tsc, eslint y `next build` correctos.

## 2026-12-24 — Guía: 3 tarjetas a partir de estudios académicos

- Pedido del usuario: revisar 9 estudios sobre acuerdos. Verificadas las 9 citas (6 tenían errores) y leídos resumen o texto completo; detalle en NOTES.md → «Estudios académicos revisados».
- El usuario eligió solo tarjetas nuevas. Añadidas en es/en: «La monogamia también se acuerda» (Acuerdos: lo básico), «Expectativas no dichas» (Acuerdos profesionales) y «Cuando un acuerdo se rompe» (Comunicación y cuidado). 7 fuentes nuevas en `content/guide/sources.ts`, en el orden en que aparecen.
- Cada cifra se comprobó contra el resumen publicado (Europe PMC, Crossref, OpenAlex) o el texto completo. tsc, eslint y `next build` correctos; `/es/guide` y `/en/guide` muestran las tarjetas y las fuentes.

## 2026-12-24 — Entrar con Google y analíticas de Vercel

- Pedido del usuario: login con terceros (Google) sin costo, y Vercel Analytics en todo el sitio.
- Costo: Google no cobra por «Sign in with Google» con los permisos básicos (openid, email, profile); Supabase Free incluye el login social dentro de sus 50.000 usuarios activos al mes. Sin logo en la pantalla de Google no hace falta la verificación de marca.
- Botón «Continuar con Google» arriba de los formularios de login y registro, con separador «o con tu correo» (`components/auth/google-sign-in.tsx`, logo «G» oficial). Server action `signInWithGoogle`: `signInWithOAuth` con PKCE (el verificador va en una cookie), `prompt=select_account`, y vuelve a `/auth/callback?next=…&via=google`; conserva el enlace de invitación.
- Callback: con `via=google` y sin código (la persona canceló o Supabase falló) → login con «No se pudo entrar con Google». En la primera entrada con Google la cuenta toma el idioma de la página de origen (Google no manda idioma). Los errores de los enlaces de correo siguen con su aviso.
- Migración `20270111000000_profile_names_from_provider.sql`: `handle_new_user` toma el nombre de Google (`full_name` / `name`, que Supabase sí pasa; nombre y apellido por separado no llegan): primera palabra = nombre, resto = apellido, recortados a 80. El registro con correo no cambia. Probada en Postgres local con 8 casos.
- Si el correo de Google coincide con una cuenta existente, Supabase las une (misma cuenta, sin duplicados).
- Interruptor `NEXT_PUBLIC_GOOGLE_SIGNIN` (`lib/auth/google-enabled.ts`): solo con `true` se muestra el botón y la acción acepta la petición. Así el código se puede subir antes de publicar la app de Google (en «Testing» solo entran los usuarios de prueba). Documentado en `.env.example`. Probado: con `false` no hay botón y el formulario de correo sigue igual; con `true` aparece. `next build` correcto.
- Configuración del usuario (2026-12-24): proyecto de Google Cloud reutilizado sin facturación (costo 0), cliente OAuth nuevo «PolyAgreement web» (el viejo era de SpacetimeAuth y no se reutiliza), permisos openid/email/profile, 3 usuarios de prueba; Google activado en Supabase. Prueba real en local: entrada correcta, Google unido a la cuenta existente (siguen 3 cuentas), perfil e idioma intactos.
- Probado en local (servidor propio en el 3001): botón en es/en, el clic lleva a `/auth/v1/authorize?provider=google` con PKCE y `redirect_to` correcto (Supabase responde «provider is not enabled» hasta que el usuario lo active), invitación conservada, avisos de cancelación y de enlace de correo. tsc, eslint y build OK.
- Analíticas: `@vercel/analytics` 2.0.1 en el layout raíz (`components/web-analytics.tsx`, sin cookies). Antes de enviar, `beforeSend` quita la consulta y el `#` de la URL y cambia tokens de invitación e ids por `[token]` / `[id]`. Además, `referrer: strict-origin` en todo el sitio (las páginas con token siguen con `no-referrer`), para que un `next` o una invitación no viajen en el referrer.

## 2026-12-24 — Vínculos: hasta 4 tipos y combinaciones éticas

- Pedido del usuario (a raíz de un comentario): subir el máximo de tipos por vínculo y que un vínculo sexual o romántico no se pueda marcar a la vez como parentesco (supondría incesto). Decidido: máximo 4, bloqueo y una nota discreta.
- Reglas (`src/lib/types.ts`): 14 tipos íntimos (pareja, matrimonio, sexoafectivo, romántico, sexual, casual, explorando, ex pareja, amistad íntima, amigos con derechos…) no se combinan con 5 de parentesco o tutela (padres e hijos, hermanos, abuelos y nietos, familia extendida, tutela). Sí se combinan con familia política, familia elegida, coparentalidad, convivencia, trabajo, etc. (p. ej. «ex pareja + coparentalidad»).
- Nota discreta (no bloquea): si un tipo íntimo va con uno de poder (relación laboral, mentoría, cuidados), el editor muestra «Cuando una persona tiene poder sobre la otra… conviene hablarlo y dejarlo claro».
- Editor de vínculos: los chips que chocarían se deshabilitan con el motivo en el `title` y aparece una línea bajo el contador explicando la regla. El servidor (`setBond`, `setExternalBond`) rechaza la combinación aunque llegue a mano.
- Base de datos: migración `20270110000000_bond_combinations.sql` con la función `bond_types_ok` (1–4 tipos, del catálogo, sin íntimo + parentesco) usada por los `check` de `member_bonds` y `external_bonds`. Antes de escribirla: en producción ningún vínculo combinaba íntimo y parentesco. Probada en Postgres local: 7 casos válidos aceptados y 8 inválidos rechazados (incluye 5 tipos, vacío, tipo desconocido y un `update`).
- Probado el editor en una página temporal (ya borrada) en Edge headless a 360 px. tsc, eslint y build OK.
- Plantillas de correo de Auth con el diseño de la app (pedido del usuario): logo, franja arcoíris, tarjeta blanca sobre fondo lila suave y botón violeta (`--primary`), en español arriba e inglés abajo, enlace de respaldo y texto de vista previa. HTML con tablas y estilos en línea (Gmail, Outlook, móvil). Se generan las tres desde `supabase/email-templates/build.py`; revisadas en Edge a 640 y 360 px.
- Registro de errores de Auth (`src/lib/auth/log-error.ts`): registro, recuperar contraseña y cambio de correo escriben en los logs del servidor (Vercel) el estado, el código y el mensaje, con cualquier correo tapado. La página sigue con su mensaje genérico. Motivo: tras configurar el SMTP no llegaba ningún correo y la app decía «enviado» (a propósito, para no revelar qué correos tienen cuenta).
- Diagnóstico del SMTP (solo lectura): ninguna cuenta con `recovery_sent_at` ni tokens pendientes → Supabase no logra enviar. En Resend el dominio verificado es el subdominio `poly.…` y la única API key no se usó desde hace 2 días → la contraseña del SMTP no es una key válida o el remitente no es de ese subdominio.
- SMTP propio con Resend funcionando (17:54 UTC): el correo de cambio llegó con el diseño y desde el subdominio verificado. Las pruebas anteriores «no enviaban» porque se pidió recuperar contraseña con el correo viejo de la cuenta: Supabase responde 200 sin enviar si no hay cuenta (los logs no mostraban `mail.send` ni error).
- Correos de Supabase: llegaron con la plantilla por defecto en inglés. Causa: los proyectos Free creados después del 2026-06-03 con el proveedor de correo de Supabase no pueden usar plantillas propias; hace falta SMTP propio (Resend). Ver TODO.

## 2026-12-24 — Página «Confirmar» para los enlaces de correo

- Nueva página `/[lang]/confirm?token_hash=…&type=…`: no verifica nada al abrirla; el botón llama a `verifyOtp` con `token_hash` (server action `confirmEmailLink`). Así el enlace funciona en cualquier navegador o dispositivo (sin la cookie PKCE) y un filtro de correo que lo abra no lo gasta.
- Tipos: `email_change`, `recovery`, `signup`, `email`. Destino: `next` o el `next` dentro del `redirect_to` que manda Supabase (solo rutas internas); por defecto perfil, restablecer contraseña o espacios. Llegando del correo se muestra en el idioma en que se pidió; si la persona cambia de idioma, gana el suyo.
- Seguridad: `Referrer-Policy: no-referrer` y `noindex` (el token va en la URL); token y tipo validados; `next` externo o `//…` se descarta. Error de Supabase → login con «el enlace ya se usó o venció» (`otp_expired`) o el aviso genérico.
- El selector ES/EN conserva la consulta de la URL (antes la perdía: token, filtro por valor, `next` de invitación).
- Plantillas de correo bilingües (español neutro primero, inglés debajo) en `supabase/email-templates/` (cambio de correo, recuperar contraseña, confirmar cuenta). Las pega el usuario en Supabase → Authentication → Email Templates. Texto del perfil: el enlace llega solo al correo nuevo.
- Pedido del usuario: confirmar solo en el correo nuevo → desactivar *Secure email change* en Supabase (lo hace el usuario en el panel).
- Probado en local: enlace inválido, idioma desde `redirect_to`, ruta sin idioma, `next` malicioso ignorado, cambio de idioma con el token intacto, botón con token falso → login con el aviso de enlace vencido. tsc, eslint y build OK.

## 2026-12-24 — Error «No se pudo validar el enlace» al abrir un correo de Supabase

- Captura del usuario: `/es/login?error=callback#error=access_denied&error_code=otp_expired`. No era un enlace de invitación (no hubo invitaciones en 3 días): era el enlace del correo de **cambio de correo** de una cuenta.
- Revisión solo lectura en producción (sin correos ni IDs): el flujo PKCE `email_change` se creó a las 16:19 UTC y el enlace se verificó a las 16:20:47 (código emitido pero nunca canjeado). El cambio de correo sí se aplicó y `profiles` quedó igual que Auth. El clic que vio el usuario llegó después, con el token ya usado → `otp_expired`.
- Causas típicas: abrir el enlace dos veces, abrirlo en otro navegador o dispositivo (PKCE necesita la cookie del navegador donde se pidió), o que el filtro del correo lo abra antes.
- Arreglado: el login lee el `#` que deja Supabase. `otp_expired` → «El enlace ya se usó o venció» con qué hacer (entrar con el correo nuevo o pedir otro enlace); `#message` (primer paso del cambio de correo seguro) → aviso de éxito para abrir el otro enlace; luego limpia la URL. Probado en local (sin capturas en el login).

## 2026-12-24 — Plantillas contrastadas con fuentes

- Pedido del usuario: comprobar que las plantillas y los ejemplos sean prácticos y estén bien matizados. Se contrastaron con guías de Gottman, Atlassian, Harvard (startups), Freelancers Union, plantillas universitarias de mentoría, convivencia y grupos de estudio, guías de coparentalidad (extensión de Missouri, Gobierno de Canadá, HelpGuide), AARP / Family Caregiver Alliance, Seeds for Change y mediación vecinal. Fuentes en NOTES.md.
- Todo coincide en lo esencial. Matices agregados (es/en): pausa de al menos 20 min y retomar en ≤ 24 h (pareja); cómo desempatamos (socios); cambios de alcance por escrito, la entrega se corre si el feedback llega tarde, recargos por retraso y contrato (cliente y proveedor); confidencialidad con permiso de ambas partes (mentoría); canal escrito y «si hay un convenio o resolución judicial, manda lo que diga» (coparentalidad); repartir según cercanía y tiempo (familia que cuida); revisar acuerdos al entrar gente nueva (colectivo); reglas de colaboración del curso (grupo de estudio); mediación antes de escalar y normas locales de ruido (vecindad); veto alineado con la guía: nada que afecte a alguien sin que lo sepa y pueda opinar (poliamor).

## 2026-12-24 — Matiz de alcance: no solo relaciones

- Objetivo (pedido del usuario): que se note, sin forzarlo, que PolyAgreement también sirve para trabajo, convivencia y comunidad, no solo para no monogamias éticas o monogamia.
- Portada: subtítulo «En pareja, en casa, en el trabajo o en un colectivo…»; paso 1 «Uno por relación, casa, equipo o colectivo»; los ejemplos de las 4 categorías llevan contexto y son de ámbitos distintos (Equipo de trabajo, Casa compartida, Relación abierta, Familia); enlace a la guía «buenos acuerdos, trabajo en equipo y no monogamias éticas»; descripción (meta) con los distintos ámbitos. El mapa de la portada ya tenía un vínculo profesional (socios): sin cambios.
- Ejemplos de cada categoría (globo (i), tarjeta y página de la categoría) según el tipo del espacio: relación, profesional u otro (`agreements.categories.*.examples`).
- Nuevo espacio: el nombre de ejemplo cambia con el tipo (relación, equipo, huerto del barrio); paso 2 «¿Qué describe mejor al espacio?» (antes «¿Qué tipo de relación es?»); pistas de tipo con convivencia y colectivos; el campo de etiquetas se llama «Etiquetas». Textos de la lista de espacios más amplios.
- Guía: la sección «Acuerdos profesionales» va antes de «No monogamias éticas»; ejemplo del no negociable de trabajo (el de protección sigue en «Cómo se relacionan»); «la relación o el proyecto»; «Muchas relaciones y equipos…».
- Tutoriales y personas externas: ejemplos que incluyen convivencia, trabajo, comunidad y clientes.
- IA: el contexto del prompt pasa de «una pareja o un grupo» a «una pareja, una familia, una casa, un equipo de trabajo o un grupo comunitario».

## 2026-12-24 — Plantillas de acuerdos por tipo de espacio

- 14 plantillas en 4 grupos (contenido en `src/content/templates/`: `catalog.ts` sin textos, `es.ts`/`en.ts` con títulos y detalles):
  - Relaciones: pareja (monógama o no), relación abierta, poliamor / polícula, amistad.
  - Profesional: equipo de trabajo, socios y cofundadores, cliente y proveedor, mentoría.
  - Convivencia y familia: compañeros de casa, coparentalidad, familia que cuida a alguien.
  - Comunidad: colectivo o voluntariado, grupo de estudio, vecindad.
- Cada una con 7–9 acuerdos repartidos en las 4 categorías, en «nosotros» (los límites en primera persona), cortos y con un detalle de una línea. Sin reglas sobre terceros (nada de vetos).
- Sugerencias: según las etiquetas del espacio (3 puntos por etiqueta) y su tipo (1 punto); máx. 3.
- Nuevo espacio: 4.º paso opcional «¿Empezar con una plantilla?» → lista para marcar (todo marcado), el botón pasa a «Crear con N acuerdos». En el móvil la barra de pasos muestra solo las barras (el texto queda para lectores de pantalla).
- En el espacio: tarjeta «Plantillas» en las herramientas → `/spaces/[id]/templates`. Los acuerdos que ya están en el espacio (mismo título) salen desmarcados con «Ya está en el espacio». Cualquier miembro puede agregar.
- Los acuerdos se agregan a nombre de quien los agrega, visibles para todo el espacio y sin personas involucradas; después se editan o se borran como cualquier otro. Sin migración (inserta con la política de siempre). Al agregar principios en un espacio con más miembros, el aviso de «principio nuevo» llega por cada uno.
- Tutorial nuevo `templates` (intro, lista, lista para marcar); textos del tutorial de nuevo espacio y de herramientas actualizados.
- Revisado en local con una ruta temporal (sin sesión): paso 4 y página del espacio a 360 y 1280, es/en, sin desbordes. Falta probar con sesión: crear un espacio con plantilla y agregar una plantilla a un espacio existente.

## 2026-12-24 — Español neutro latinoamericano

- Diccionario `es.ts` y guía `src/content/guide/es.ts` pasados de español de España a neutro: «vosotros/os/vuestro» → «ustedes/su» (y verbos: escriban, pongan, reserven, hagan, retomen, acuerden, comparten, coinciden…); añadir → agregar (botones, avisos y textos); caduca → vence; pulsa → presiona/selecciona; rellena → completa; «le llama» → «le dice»; compañeros de piso → de casa; «Amistad con derecho» → «con derechos»; «has creado/ha dado/han aceptado» → pretérito simple; móviles → teléfonos; «contacta con» → «comunícate con»; «ajustes» → «configuración»; números de la guía en formato RAE (24 500, 3500).
- IA (revisión y comparación de valores): se pide «neutral Latin American Spanish (tú and ustedes, never vosotros)» en vez de «Spanish».
- El correo del recordatorio (SQL) ya era neutro. Las comillas «» se mantienen.

## 2026-12-24 — Revisión visual en móvil (2): páginas de la app

- Cuenta de prueba creada por el usuario; espacio de ejemplo con datos inventados (9 acuerdos en las 4 categorías, uno largo; una persona externa con vínculo y marcada como «afecta a»; un enlace entre acuerdos; valores y postura en un principio). Sin usar la IA.
- La ventana con sesión iba minimizada y Edge no revelaba el contenido en streaming: la sesión se copió por CDP al Edge headless del scratchpad (se borra al terminar).
- Revisadas a 360/390/430 (es, y en a 360): lista de espacios, nuevo espacio, portada del espacio, las 4 categorías, negociados, personas, mapa (tarjetas y red), enlaces, valores, revisión con IA, invitaciones y perfil; tutoriales de espacio, categoría y mapa paso a paso. Ningún desborde horizontal.
- Arreglado:
  - Cabecera del espacio: en el móvil el título quedaba en 3 líneas y etiquetas/descripción en ~150 px por los botones PDF/editar/borrar → grid: avatar y botones arriba, título, etiquetas y descripción debajo a todo el ancho (desde `sm` igual que antes).
  - Cabecera de Personas: «Ver mapa» bajo la descripción en el móvil.
  - Mapa (tarjetas) y Relaciones entre acuerdos: en pantallas < 640 px el diseño va de arriba abajo (dagre `TB`, asas arriba/abajo en enlaces), antes las tarjetas quedaban a ~5 px reales; en el mapa, zoom inicial máx. 1 para que las líneas entre tarjetas apiladas no se salgan.
  - Mapa (red): en el móvil el `viewBox` se ajusta a las personas dibujadas y los textos crecen 1,3× (antes ~5–7 px reales).
  - Botones «Quitar» de chips (valores, enlaces, personas, externas, etiquetas): siguen viéndose de 20 px pero su zona táctil es de 26 px (pseudo-elemento `after:-inset-1`); enlaces de relaciones y «Ver negociados» a 24 px de alto sin mover nada.
- Aceptado tal cual: radios de visibilidad de 16 px (la etiqueta entera es pulsable), «Ver acuerdos» (enlace que cubre la tarjeta), títulos-enlace de 20 px en Enlaces y Valores (separados), atribución de React Flow, etiquetas auxiliares de 11 px.

## 2026-12-24 — Revisión visual en móvil (1): páginas públicas

- Script de revisión (scratchpad `mobile-audit.mjs`, Edge headless por CDP, emulación móvil a 360/390/430 px, «reducir movimiento»): desbordes horizontales (elementos fuera del ancho, sin contar contenedores con scroll propio), objetivos táctiles < 24 px (WCAG 2.5.8; se excluyen enlaces dentro de un párrafo), texto < 12 px y captura completa.
- Portada, guía, login, registro, recuperar/restablecer contraseña, login con invitación y 404 (es/en): ningún desborde.
- Arreglado: selector ES/EN (30×20 → 32×24 px, también en la cabecera de la app); «¿Olvidaste tu contraseña?», «Volver a iniciar sesión», «Leer más»/«Volver arriba» de la guía y «Leer más en la guía» de la portada con 24 px de alto; etiqueta «EJEMPLO» de 11,2 a 12 px; mapa de la portada: el SVG se encoge en el móvil y los textos quedaban en ~8 px reales → tamaños por CSS (`.hm-name`, `.hm-label`) que crecen bajo 30rem, y la etiqueta larga «Vínculo romántico» desplazada hacia Río para no pisar «Alex».
- Queda: las fuentes de la guía miden 20 px pero tienen 8 px de separación (cumple la excepción de espaciado).

## 2026-12-23 — Tutorial paso a paso por sección (walkthrough)

- Decisiones del usuario: estado guardado en la cuenta; cada sección sale sola la primera vez y al terminarla o cerrarla ya no vuelve allí; casilla «No mostrar más tutoriales» que los apaga todos; en Perfil se reactivan; botón (?) en la cabecera para repetir el de la sección; librería driver.js (MIT, sin dependencias).
- Migración `20270109000000_user_tours.sql` (aplicada por el usuario y verificada, solo lectura; la API pública la rechaza sin sesión): tabla `user_tours` aparte de `profiles` (los miembros de un espacio leen los perfiles de los demás y esto no es de nadie más); cada quien lee solo su fila; sin escritura directa: `mark_tour_seen(tour, turn_off)` y `set_tours_enabled(enabled)` (validan el id, tope de 40). Probada en local (10 casos: sin duplicar, id inválido, apagar, reactivar borra lo visto, otro miembro no ve la fila, sin insert/update/delete, tope 40, anon denegado, sin sesión, cascada al borrar la cuenta).
- App: `TourProvider` en el layout de la app (estado del servidor en Suspense → `TourHydrator`); cada página declara su tutorial con `SectionTour` dentro de su Suspense (arranca 0,7 s después de cargar); pasos con `data-tour="clave"` en los elementos; los pasos sin elemento visible se saltan (listas vacías, permisos); los textos y el orden salen del diccionario (`tours.sections.<sección>`; claves `intro*`/`done*` sin elemento). 12 secciones, 60 pasos, es/en. Si leer el estado falla (p. ej. antes de la migración) cuentan como apagados, para no salir en cada visita.
- Perfil: tarjeta «Tutoriales» (volver a mostrar todos / no mostrar).
- Cabecera: en el móvil se desbordaba (467 px en 390, ya antes del botón nuevo); ahora el logo va sin el nombre en pantallas pequeñas (`Brand compact`); comprobado a 360/390/430.
- Probado con una página temporal (borrada): arranque solo, 5 de 6 pasos (salta el que no está), casilla que se mantiene entre pasos, Escape, repetir con (?) sin segundo arranque, móvil y «reducir movimiento». tsc, lint y build OK.

## 2026-12-23 — Invitaciones a espacios

- Decisiones del usuario: invitar por email a cuentas existentes + enlace de un solo uso que caduca en 7 días; invita cualquier miembro; el creador ve todas las pendientes y puede cancelarlas; commit junto con el arreglo de la portada.
- Antes: el creador añadía por email y la persona entraba sin aceptar; la respuesta «no hay cuenta con ese correo» revelaba quién estaba registrado.
- Migraciones:
  - `20270107000000_space_invitations.sql` (ya aplicada por el usuario y verificada, solo lectura): tabla `space_invitations` (email o enlace; del enlace solo se guarda el hash SHA-256; lectura por columnas sin el hash; RLS: quien invita ve las suyas y el creador todas; sin escritura directa); funciones definer: `invite_to_space_by_email` (respuesta igual haya cuenta o no; `self`, `already_member`, `already_invited`, renueva una caducada), `create_space_invite_link` (devuelve el token una sola vez), `cancel_space_invitation`, `my_space_invitations`, `respond_space_invitation`, `get_space_invite_link`, `respond_space_invite_link`; límites 30 pendientes por espacio y 30 nuevas por persona y día; salir del espacio cancela las invitaciones que enviaste (con guarda para cascadas); avisos `invitation_accepted` (a quien invitó y al creador) e `invitation_declined` (a quien invitó, con el correo que escribió; en enlaces «alguien»); se elimina `add_space_member`.
  - `20270108000000_invitations_existing_accounts.sql` (aplicada por el usuario y verificada, solo lectura): en producción *Confirm email* está desactivado, así que una invitación por email ya no se busca por correo al leerla (cualquiera podría registrar un correo ajeno y quedársela): se ata a la cuenta que tenía ese correo al invitar (`invitee_id`, no legible desde la API). Sin cuenta: queda pendiente hasta caducar; a esa persona se le manda un enlace.
- App: botón «Invitar» para todo miembro en Personas (por correo, o crear enlace con copiar y fecha de caducidad; el enlace solo se muestra al crearlo); lista «Invitaciones pendientes» con cancelar; página `/invitations` con aceptar y entrar / rechazar y aviso de qué verán los demás; página `/invite/[token]` (estado válido, caducada, usada, cancelada, ya eres miembro; `referrer: no-referrer`); aviso de invitaciones en «Espacios» y fila propia en la campana (el contador las suma); el proxy protege `/invitations` y `/invite/*` y manda al login con `next`; login y registro solo aceptan `next` de enlaces de invitación y lo conservan entre sí y en el correo de confirmación. Eliminados `addMember`, `AddMemberPopover` y los textos de añadir directo.
- Pruebas: clúster Postgres local con las 19 migraciones; 12 escenarios (email uniforme, aceptar/rechazar, tabla y hash no legibles, enlaces de un uso, cancelar, caducar y renovar, registro posterior sin acceso hasta reinvitar, salir cancela, límites, anon sin acceso, cascadas). Redirecciones del proxy y `next` en login/registro comprobados en Edge (válido se conserva; externos, `//`, otras rutas o segmentos extra se ignoran). tsc, lint y `next build` OK. Pendiente: prueba con 2 cuentas en producción.

## 2026-12-23 — Nueva portada

- Decisiones del usuario: mantener el estilo del inicio y las tarjetas de categorías; imagen animada = mini mapa de vínculos; movimiento sutil; secciones = «Cómo funciona» + categorías (más inicio y llamada final).
- `src/app/[lang]/page.tsx`: inicio en dos columnas (texto + `HeroMap`), «Cómo funciona» (3 pasos: crear espacio, escribir acuerdos con a quién afectan y quién los ve, revisar/renegociar con votos, recordatorios y PDF), «Cuatro tipos de acuerdo» (cada tarjeta con ejemplo y enlace a su tarjeta en la guía, `#guide-<categoría>`; anclas nuevas en `guide/page.tsx`) y llamada final (Crear cuenta / Leer la guía). Sigue estática (○).
- `components/landing/`: `hero-map.tsx` (SVG del servidor con personas inventadas Alex, Sam, Kai, Río y Noa sin cuenta; mismo aspecto que el mapa real: inicial en círculo de color, persona externa punteada, color de línea por grupo con `GROUP_COLOR`, etiquetas de `dict.bonds.labels`, leyenda; `role="img"` con descripción completa), `reveal.tsx` (aparece al hacer scroll con IntersectionObserver; solo oculta lo que empieza bajo el pliegue y solo tras hidratar, así nada queda oculto si falla el JS), `parallax-backdrop.tsx` (4 manchas de color con velocidad propia `--depth`; un listener pasivo + rAF escribe `--parallax`).
- `globals.css`: bloque «Landing motion»; todo lo que se mueve va dentro de `prefers-reduced-motion: no-preference` (entrada del inicio, reveal, parallax, deriva de manchas, mapa: nodos aparecen y flotan, líneas se dibujan, etiquetas aparecen).
- Textos nuevos `landing.*` en es/en.
- Pruebas: tsc, lint y `next build` OK; capturas con Edge headless a 1280 px y 390 px (iframe, porque headless no baja de 496 px): sin desbordes; con «reducir movimiento» todo estático y visible; por CDP: al cargar 6 bloques bajo el pliegue ocultos, tras bajar 0 ocultos y `--parallax` actualizado, sin scroll horizontal; con «reducir movimiento» nada se oculta ni hay parallax.
- Arreglo (visto por el usuario en Firefox): al volver atrás tras navegar dentro de la app, bloques de la portada quedaban ocultos (Next conserva la página en `<Activity>` y vuelve a ejecutar el efecto sin remontar; la salida temprana no limpiaba el estado). `Reveal` ahora vuelve al estado neutro visible en la limpieza y en cualquier salida sin animar. Reproducido y verificado con Firefox headless por WebDriver BiDi (pantalla 125 %): atrás por navegación de la app 5–6 bloques atascados → 0; recarga a media página y atrás con bfcache OK; Edge sin regresiones.

## 2026-12-23 — Guía pública (bloque E)

- Decisiones del usuario: página «Guía» + enlaces en contexto; pública; todos los temas; tarjetas con «Leer más» y fuentes al final. Pidió investigar con cuidado y usar información lo más aceptada posible.
- Investigación (resumen y fuentes en NOTES.md → «Guía: investigación»): definiciones de no monogamia consensuada (comité de la División 44 de la APA), prevalencia (Haupert et al. 2017: ~1 de cada 5 personas adultas solteras de EE. UU., experiencia en la vida), satisfacción (metaanálisis Anderson et al. 2025: sin diferencias significativas), compersión y celos (Balzarini et al. 2021), sexo más seguro (Conley et al. 2012), acuerdos explícitos (Hoff et al. 2010), pruebas de ITS (CDC), consentimiento FRIES (Planned Parenthood), check-ins (Gottman, RADAR de Multiamory), CNV (Rosenberg), negociación por intereses (Harvard PON), seguridad psicológica (Edmondson 1999), working agreements (Atlassian), límites vs reglas (Simply Psychology, Cleveland Clinic). Términos de comunidad (mesa de cocina/paralelo, ERN, escalera relacional, anarquía relacional, unicornios) citados como tales.
- Contenido en `src/content/guide/` (`es.ts`, `en.ts`, `sources.ts` con 24 fuentes numeradas, `types.ts`), fuera de los diccionarios: solo lo carga la página. 4 secciones y 26 tarjetas: acuerdos (las 4 categorías con su color, límite/regla/acuerdo, cómo se relacionan, cómo escribir un buen acuerdo), no monogamias éticas (qué son, satisfacción, estilos, jerarquía y veto, mesa de cocina/paralelo, celos y compersión, ERN, errores comunes), acuerdos profesionales (qué acordar, las categorías en el trabajo, negociar por intereses, seguridad psicológica, no es un contrato) y comunicación y cuidado (revisiones, temas difíciles, consentimiento, salud sexual, privacidad de terceros, cuándo pedir ayuda). Aviso «no sustituye atención profesional».
- `/[lang]/guide`: estática (○ en el build), pública (no está en rutas protegidas ni solo-invitados); índice con anclas, tarjetas con `<details>` nativo, citas [n] que llevan a la lista de fuentes (enlaces externos con `noopener`), «Volver arriba», llamada a «Ir a mis espacios».
- Enlaces: «Guía» en la cabecera pública y en la de la app (`GuideLink`), «Más en la guía» en el (i) de cada categoría, enlace según el tipo en el paso 1 de «Nuevo espacio» (relación → no monogamias, profesional → profesional, otro → básico; abre en otra pestaña) y en la portada.
- Pruebas: es/en con la misma estructura y las 24 fuentes citadas (script jiti); `next start` local: `/es/guide` y `/en/guide` 200 sin sesión, `/guide` → 307 a `/es/guide`, 4 secciones, 26 tarjetas, 24 fuentes; tsc, lint y `next build` OK. Pendiente: revisión del contenido por el usuario.

## 2026-12-23 — Visibilidad de acuerdos y avisos de interacción (bloque D)

- Decisiones del usuario: opción «Solo personas involucradas» por acuerdo (por defecto «Todo el espacio»; principios siempre de todo el espacio); el creador del espacio **no** ve un acuerdo restringido si no está involucrado; el autor decide quién lo ve (en restringidos solo él añade personas); los 4 grupos de avisos nuevos, y todo aviso solo a quien puede ver el acuerdo.
- Auditoría previa (solo lectura): acuerdos visibles a todo el espacio; notas, propuestas y votos solo involucrados; historial de negociados a todo el espacio. Huecos: nadie se enteraba de salidas, altas hechas por otra persona, expulsiones, ediciones directas del autor, borrados del creador, cambios de «afecta a»/valores ni propuestas retiradas.
- Migración `20270106000000_agreement_visibility.sql` (sin ejecutar): columna `agreements.visibility` (`space`/`involved`, check principios = `space` + trigger que lo fuerza); helpers `user_can_see_agreement` (interno) y `can_see_agreement`; `can_manage_agreement` y `can_link_agreement` ya no dan poder al creador del espacio sobre restringidos; `can_add_agreement_people` (restringido → solo autor); RLS actualizada en agreements (ver/borrar), agreement_participants (ver/añadir), agreement_external_people (ver), agreement_links (ver/crear/borrar exigen ver ambos extremos) y negotiation_log (ver). Avisos nuevos: `participant_added` (a quienes ya estaban; no entre los añadidos en la misma sentencia), `participant_left`, `participant_removed` (con título, sin enlace), `agreement_updated` (no si viene de una propuesta aceptada), `agreement_deleted` (con título), `note_deleted`, `externals_changed`, `values_changed`, `negotiation_withdrawn`. `agreement_linked` solo a autores que ven ambos extremos. Al restringir un acuerdo se borran los avisos de quien deja de verlo. Nada se dispara al borrar el acuerdo o el espacio en cascada.
- App: selector «¿Quién lo ve?» con explicación al crear y editar (no en principios); insignia de visibilidad (globo/candado) en la fila de personas con la regla completa al pasar el ratón; línea «Las notas las ven…» en el panel de notas; aviso «Esta persona podrá ver el acuerdo» al añadir en restringidos; permisos de la UI alineados (borrar/gestionar del creador solo en acuerdos de todo el espacio); campana con 9 tipos nuevos (iconos y textos «_many» genéricos); línea «Visible para» en el PDF.
- Pruebas: clúster Postgres local temporal con stubs de Supabase (auth/cron/net/vault): las 17 migraciones aplican; escenario con 4 usuarios OK (creador no ve ni borra un restringido, participante no puede añadir, cada aviso llega a quien toca, aceptar propuesta no duplica con «editó», borrar acuerdo/espacio sin errores ni avisos falsos). Textos de los 19 tipos en es/en OK. tsc, lint y `next build` OK. Pendiente: prueba con 2–3 cuentas.
- 2026-12-23: migración aplicada por el usuario y verificada (solo lectura): columna `visibility` (default `space`, 35 acuerdos en `space`), 2 checks, 14 políticas con los nombres nuevos, 10 triggers, 16 funciones definer con `search_path=''` (helpers de RLS solo authenticated; internas sin execute), check de avisos con los 19 tipos. Como anon: embeds del DAL con `visibility` resuelven (42501, sin PGRST201) y `can_see_agreement` denegado.

## 2026-12-23 — Enlaces entre acuerdos (bloque C)

- Decisiones del usuario: tres tipos («nace de», «condiciona a», «relacionado»), cualquier categoría con cualquiera, crea o quita quien gestiona alguno de los dos acuerdos, y diagrama propio.
- Investigación (NOTES.md → «Enlaces entre acuerdos»): los valores dan forma a los límites; los no negociables funcionan como límites duros; los límites enmarcan lo negociable. Respalda «nace de» desde principios y no negociables.
- Migración `20270105000000_agreement_links.sql` (sin ejecutar): tabla `agreement_links` (from → to + `kind`, un enlace por par en cualquier sentido, `space_id` puesto por trigger y misma comprobación de espacio), helper `can_link_agreement`, RLS (ver: miembros; crear: gestor de alguno de los dos; borrar: eso o quien lo creó), grants por columna, aviso `agreement_linked` a los autores que siguen en el espacio. PK solo `id` → sin embed ambiguo; se embebe bajo `spaces`, nunca bajo `agreements` (dos FK).
- App: `lib/links.ts` (lectura desde cada lado, relación → fila, sugerencia por par de categorías: principio da origen a todo, no negociable da origen a límites, no negociables y límites condicionan negociables); acciones `addLink`/`removeLink`; `AgreementLinks` en cada acuerdo (agrupado por relación, chips con color de categoría que llevan al acuerdo, formulario con relación sugerida y acuerdos agrupados por categoría); página `/spaces/[id]/links` (tarjetas React Flow por categoría, flechas de color por tipo, etiquetas solo alrededor del acuerdo elegido, filtros por tipo, «mostrar acuerdos sin enlaces», panel lateral, lista accesible de todos los enlaces); tarjeta en el espacio; línea «Relaciones» en el PDF; icono y textos de la campana.
- Pruebas: ida y vuelta de las 5 relaciones y simetría de las 16 sugerencias OK; tsc, lint y `next build` OK. Pendiente: migración, sondeo de embeds y prueba del usuario.
- Mapa: «Tarjetas» pasa a ser la vista por defecto y la primera del selector (pedido del usuario); se carga solo en el navegador (`ssr: false`).
- 2026-12-23: tras el primer aviso del usuario la tabla no existía (migración sin aplicar o revertida); re-ejecutada. Verificado: RLS, 3 políticas, solo SELECT/DELETE + INSERT por columna (from_id, to_id, kind), 2 triggers, funciones definer con `search_path=''` (internas sin execute; `can_link_agreement` solo authenticated), índices, check `agreement_linked`. Como anon: todos los embeds del DAL resuelven (42501, sin PGRST201), insert y helper denegados.

## 2026-12-23 — Personas: página propia y resumen en el espacio

- Pedido del usuario: el panel Personas de la columna lateral era estrecho e incómodo (chips en columna, formulario siempre visible). Mismo enfoque que «Nuevo espacio».
- `/spaces/[id]/people`: tarjetas en rejilla (1/2/3 columnas) para las personas del espacio (tú primero, luego el creador) y para las externas (borde discontinuo). Cada tarjeta lista **todos** los vínculos de esa persona (los tuyos primero, resaltados «contigo»), con etiqueta, tipos y «X le llama…». Acciones en la cabecera de cada tarjeta: vínculo (`BondEditor`), quitar/salir, editar/borrar externa. «Añadir persona» (solo creador, popover por correo) y «Añadir persona externa» arriba de cada sección; botón «Ver mapa».
- En el espacio, `PeopleSummary` sustituye a los dos paneles: lista compacta con tu vínculo con cada persona (primer tipo +N), número de externas y enlace «Ver vínculos y gestionar». Borrados `members-panel.tsx` y `external-people-panel.tsx`.
- Helper `bondRowsBySpace` (`components/people/bond-rows.ts`): vínculos de cada persona vistos desde cada lado.
- tsc, lint, `next build` OK; `/people` → 307 sin sesión. Pendiente: prueba del usuario.

## 2026-12-23 — Lista de espacios en rejilla y «Nuevo espacio» por pasos

- Decisiones del usuario: página propia por pasos y lista en rejilla a todo el ancho.
- `/spaces`: cabecera con botón «Nuevo espacio»; tarjetas en 1/2/3 columnas (inicial, nombre, tipo, etiquetas, descripción, contadores) y una tarjeta discontinua «+ Nuevo espacio» al final; estado vacío con botón.
- `/spaces/new` (`NewSpaceWizard` en `create-space-form.tsx`): 3 pasos en un solo formulario (los pasos ocultos solo se esconden con `hidden`, así el último envía todo): 1) nombre (obligatorio, aviso accesible) + tipo en tarjetas con icono y explicación; 2) etiquetas, opcionales («Seguir sin etiquetas»); 3) descripción + resumen. Barra de progreso, foco al título de cada paso, Enter avanza en vez de crear. Al crear, la acción ya redirige al espacio.
- `RelationshipTypesField` (también en editar espacio): buscador sin acentos que mira en todos los grupos, contador «n de 5 elegidas» y `onChange` para el resumen.
- tsc, lint, `next build` OK; `/spaces/new` → 307 sin sesión. Pendiente: prueba del usuario.

## 2026-12-23 — Mapa: vista «Tarjetas» (React Flow)

- Pedido del usuario: probar el estilo del Schema Visualizer de Supabase. Cambio de vista «Red | Tarjetas» en `/spaces/[id]/map`; «Red» sigue por defecto (mejor en móvil y con pocas personas).
- Tarjetas: `src/components/map/cards-map.tsx` con `@xyflow/react` 12 + `@dagrejs/dagre` 3 (MIT). Cada persona (o externa, borde discontinuo) es una tarjeta con una fila por vínculo; la línea sale de la fila por el lado que mira a la otra tarjeta (4 handles ocultos por fila), en escalones (`smoothstep`), color por grupo, discontinua para externas. Arrastrar, zoom, minimapa (oculto en móvil), botón «Ordenar» (re-calcula con dagre LR). Selección compartida con el panel lateral; los filtros de la leyenda remontan la vista con distribución nueva. Sin guardar posiciones (no hay tabla; se reordena al volver).
- Carga diferida con `next/dynamic` (doc de Next: lo que aparece tras una interacción): chunk aparte de ~75 KB gz, solo al abrir «Tarjetas». CSS de la librería importado en el componente (permitido en App Router).
- Prueba de distribución (1–6 miembros, 0–30 externas): sin solapes. tsc, lint, `next build` OK. Pendiente: prueba del usuario.

## 2026-12-23 — Mapa de relaciones (prueba de UI/UX)

- Página `/spaces/[id]/map` + tarjeta «Mapa de relaciones» en el espacio. SVG propio, sin dependencias ni migración.
- Distribución determinista: miembros en anillo interior, personas externas en anillo exterior cerca de las personas con las que tienen vínculo (media circular + huecos uniformes). Línea continua = vínculo entre miembros, discontinua = con persona externa; color por grupo del primer tipo (afectivo rojo, amistad naranja, familia verde, convivencia teal, profesional azul).
- Interacción: tocar una persona resalta sus vínculos y abre el panel lateral (tipos, nombre del vínculo, «X le llama…», navegar a la otra persona); leyenda que oculta grupos; botón para ocultar personas externas; etiquetas en las líneas si hay ≤ 10; accesible por teclado; lista de todos los vínculos debajo (útil en móvil).
- `@theme static` en la paleta arcoíris de `globals.css`: Tailwind 4 solo emitía las variables usadas en clases y el SVG necesita cualquier tono por `var(--color-rb-…)`.
- Prueba de distribución con datos simulados (1–6 miembros, 0–30 externas): todo dentro del lienzo; con muchas externas se acortan sus nombres. tsc, lint, `next build` OK; `/map` → 307 sin sesión. Pendiente: prueba del usuario.

## 2026-12-23 — Personas externas (sin cuenta)

- Decisiones del usuario: cualquier miembro las añade; editar/borrar quien la añadió o el creador del espacio; cada miembro define su propio vínculo con la externa (mismo catálogo de 40, hasta 3 + cómo le llama); en negociables, no negociables y límites se marca «Afecta a» (informativo) con filtro por persona; se guarda solo nombre o alias (40) + nota opcional (200), visible para todo el espacio.
- Migración `20270104000000_external_people.sql`: `external_people` (máx. 30 por espacio, nombre único sin mayúsculas, `created_by` → set null), `external_bonds` (PK externa+miembro, FK compuesta a `space_members` → al salir se borran, check de tipos = catálogo de `member_bonds`), `agreement_external_people` (no en principios; al pasar un acuerdo a principios se borran). Triggers definer sin execute. RLS: todo el espacio ve; insert/update/delete con permisos por columna; «Afecta a» lo gestionan autor, creador o involucrados (`can_manage_agreement` / `is_agreement_participant`).
- App: `ExternalPeoplePanel` bajo Personas (añadir, editar, borrar, mi vínculo con `BondEditor` generalizado `target: member | external`); `AgreementExternals` en cada acuerdo (chips + añadir con select); filtro `?external=<id>` en categorías; PDF con vínculos entre miembros, caja de personas externas y «Afecta a». Nada de esto se envía a la IA.
- tsc, lint, `next build` OK. **Orden de despliegue: ejecutar la migración antes del push** (getSpace lee las tablas nuevas).
- Migración ejecutada y verificada (RLS en las 3 tablas, permisos por columna, 11 políticas, 6 triggers definer sin execute, índices). Todas las consultas con embeds del DAL (incluida la nueva) se resuelven sin ambigüedad. Pendiente: prueba del usuario.

## 2026-12-23 — Fix: `/spaces` y el espacio caían en producción (PGRST201)

- Tras desplegar los vínculos, `member_bonds` (PK con `space_id` + `user_a/b` y FK compuestas a `space_members`) dio a PostgREST una relación muchos-a-muchos `spaces ↔ space_members`; el embed `space_members(...)` quedó ambiguo y la app fallaba con sesión. Visto en Vercel → Logs ("Could not embed because more than one relationship was found").
- Arreglo (commit `04c3a79`): `space_members!space_members_space_id_fkey` en `getSpaces` y `getSpace`. Ver NOTES → «PostgREST: embeds ambiguos».

## 2026-12-23 — Vínculos entre miembros del espacio

- Decisiones del usuario: tipo neutro del catálogo + cómo llama cada persona a la otra (evita suponer género); cualquiera de las dos personas del vínculo lo define o cambia; lo ve todo el espacio; hasta 3 tipos por vínculo + nombre del vínculo opcional; aviso en la campana; se gestiona en el panel Personas. Catálogo de 40 aprobado (afectivo-sexual 13, amistad 6, familia 8, convivencia y cuidados 3, profesional 10).
- Migración `20270103000000_member_bonds.sql`: tabla `member_bonds` (par guardado como `user_a < user_b`, FK compuestas a `space_members` → al salir del espacio se borran sus vínculos), check de tipos contra el catálogo, `name_by_a`/`name_by_b`. Escritura solo por RPC definer `set_member_bond` / `remove_member_bond` (comprueban que ambas personas son miembros; cada quien cambia solo su propio nombre para la otra; avisan con `bond_updated`). Clientes solo leen (RLS: miembros del espacio).
- App: `getSpace` trae `bonds`; acciones `src/lib/actions/bonds.ts`; `BondEditor` (popover con chips por grupo, máx. 3, nombre del vínculo, «cómo le llamas», quitar) en cada persona del panel; chips y «Le llamas / Te llama»; plegable «Entre otras personas». Icono de la campana para `bond_updated`. Claves app = BD (40/40).
- tsc, lint, `next build` OK. **Orden de despliegue: ejecutar la migración antes del push** (getSpace lee la tabla nueva).
- Migración ejecutada y verificada (RLS, solo SELECT para authenticated, 1 política, RPC definer sin permiso para anon, `bond_updated` en el check, constraints; embeds reconocidos por la API). Favicon: producción sirve los iconos; para la tarjeta de Vercel, subir el avatar a mano en Settings (caché de Vercel). Pendiente: prueba del usuario.

## 2026-12-23 — Tipos de relación del espacio (etiquetas)

- Pedido del usuario: al elegir el tipo de espacio, un listado de tipos de relación como etiquetas. Investigado (Psychology Today, Healthline, Feeld, PinkNews; Adecco, PayFit, Indeed). Catálogo de 37 aprobado por el usuario: Relación (Monogamia 2 · No monogamia ética 11 · Otros vínculos 6), Profesional 12, Otro 6.
- Decisiones: hasta 5 etiquetas por espacio, de ellas hasta 3 propias (texto libre, 40 caracteres); se muestran primero las del tipo elegido y «Ver más tipos» abre el resto (se puede mezclar).
- Migración `20270102000000_space_relationship_types.sql`: `spaces.relationship_types text[]` (check contra el catálogo y total ≤ 5) + `custom_relationship_types text[]` (≤ 3); trigger que normaliza (recorta, sin vacíos ni duplicados sin mayúsculas, conserva el orden). Edita solo el dueño (política existente).
- App: `RelationshipTypesField` en crear/editar espacio; chips en la lista de espacios, en la cabecera del espacio y en el PDF. Claves app = BD verificado (37/37).
- tsc, lint, `next build` OK. Migración ejecutada y verificada (columnas, check con 37 claves, trigger, permisos). Pendiente: prueba del usuario.

## 2026-12-23 — Punto A: valores en Principios y comparación de posturas

- Decisiones del usuario: etiquetas = catálogo fijo (12, traducido) + propias por espacio; cualquier miembro etiqueta; cada persona marca su postura por principio (Lo comparto / Con matices / No lo comparto + comentario); la comparación con IA usa la misma cuota (5/día).
- Migración `20270101000000_principle_values.sql`: `space_value_tags` (máx. 30 por espacio, único por nombre sin mayúsculas), `agreement_value_tags` (catálogo o propia, máx. 6 por principio), `principle_stances` (PK acuerdo+persona, FK compuesta a `space_members` → al salir del espacio se borran). Triggers: solo `base`, `space_id` desde el acuerdo, límites; al salir de `base` se borran etiquetas y posturas. RLS: todo el espacio ve; insertar/quitar etiquetas cualquier miembro; borrar etiqueta propia su creador o el dueño; postura solo la propia. `space_reviews.kind` admite `values`.
- App: `PrincipleValues` en cada principio (chips + «Añadir valor» en popover con catálogo, del espacio y crear nueva; postura propia y de los demás, pendientes). Filtro por valor en Principios (`?value=honesty` o `?value=c-<id>`). Página `/spaces/[id]/values`: resumen (coinciden / para conversar / faltan posturas), valores más presentes, tabla principio × persona, «Comparar con IA» (personas como A, B…; solo títulos, valores y posturas con comentario), gestión de etiquetas propias. Tarjeta «Valores» en el espacio.
- Postura: actualizar y, si no existe, insertar (un upsert intentaría actualizar `agreement_id`, sin permiso).
- tsc, lint, `next build` OK; prueba simulada de la IA (excluye ex-miembros, descarta ids inventados); rutas nuevas → 307 sin sesión. **Orden de despliegue: ejecutar la migración antes del push** (getSpace lee las tablas nuevas). Migración ejecutada y verificada (RLS, permisos por columna, 10 políticas, triggers, `kind` values; embeds reconocidos por la API). Pendiente: prueba del usuario.

## 2026-12-23 — «Acuerdos base» → «Principios»

- Análisis pedido por el usuario: «Acuerdos base» se cruzaba con Negociables y No negociables (mezcla «a quién aplica» con «si se puede cambiar»). En los datos: base = valores sin detalles + decisiones de estructura de la relación; varios duplicados entre base y No negociables, y una contradicción entre un acuerdo base y un negociable. (No anotar títulos ni contenido de acuerdos aquí: el repo es público.)
- Decisión: la categoría `base` se muestra como **Principios / Principles** (valores compartidos; no se negocian). Clave interna y URL sin cambios. Textos es/en (label, hint, concept, example, landing, `wholeSpaceHint`, aviso `base_added`), prompt de la IA (`PROMPT_VERSION` 3), README, ROADMAP, CONTEXT.
- Datos: script de un solo uso **fuera de git** (`backups/2026-12-23_move_principles.sql`, por id y sin títulos: el repo es público) que mueve 2 acuerdos (uno a Negociables, otro a No negociables) y añade al resto del espacio como involucrado. Ejecutado y verificado (categorías nuevas, 2 partes cada uno).
- Revisión de repeticiones (pedido del usuario): 5 fusiones de duplicados y 3 acuerdos mal clasificados (1 negociable → No negociables; 2 → Principios). Script de un solo uso fuera de git (`backups/2026-12-23_merge_and_move.sql`, por id): pega título+detalles del absorbido bajo el destino, suma sus partes, mueve su historial de negociación (requests + log) al destino y lo borra; a Principios se les quitan involucrados (sus notas pasan a verlas todos). Ejecutado y verificado en la BD: base 14, negotiable 9, non_negotiable 11, boundary 1; 5 absorbidos borrados; historial de negociación conservado (2 entradas de log, sin huérfanas).
- Pauta de formato propuesta (no aplicada): Principios = valor corto; Negociables = el acuerdo + «hoy / se puede hablar»; No negociables = «Necesito…»; Límites = «No…» en primera persona.
- tsc y lint OK.

## 2026-12-22 — Negociación: propuesta sin cambios y visibilidad de lo pendiente

- Reporte: una persona propuso un cambio en un negociable con 2 partes y a la otra no le llegó aviso ni recuadro. Causa (confirmada en la BD: 0 filas en `negotiation_requests`; el acuerdo tiene 2 partes): el formulario viene prellenado con el texto actual; enviarlo sin cambiar título/detalles da el error «La propuesta no cambia el acuerdo» y no se crea nada (la cuenta A seguía viendo «Proponer cambio" = sin solicitud abierta). La BD (propose_negotiation, notify, constraint de tipos) está bien.
- Formulario: «Enviar propuesta» desactivado hasta que cambie título o detalles (misma normalización que la BD) + pista `changeHint`. Mensaje `noChange` suavizado.
- `openTitle` → «Propuesta en revisión» / "Proposal under review".
- Tarjeta de categoría: insignia «N por revisar» (partes sin voto en solicitudes abiertas) y etiqueta «En revisión» junto al acuerdo en la vista previa. `CategoryCard` recibe `currentUserId`.
- «Propuesta de tú» → `yourProposal` («Tu propuesta») cuando quien mira propuso.
- tsc, lint, `next build` OK. **Probado en producción con 2 cuentas** (verificado en la BD): la cuenta B propone → la cuenta A recibe `negotiation_requested`; la cuenta A acepta → solicitud `accepted` (2 votos), acuerdo renombrado, entrada en `negotiation_log`, la cuenta B recibe `negotiation_accepted`.
- Aviso `negotiation_requested` sin leer tras votar → migración `20261231000000_negotiation_notifications_read.sql`: trigger en `negotiation_votes` (marca leído el aviso de quien vota) y en `negotiation_requests` al cerrarse (marca leídos todos los de ese acuerdo si no hay otra abierta) + limpieza única. Ejecutada y verificada en la BD (2 triggers, funciones definer sin execute para anon/authenticated, aviso de la cuenta A ya leído).

## 2026-12-22 — Favicon con el logo

- Pedido del usuario: el logo de la cabecera (cuadro redondeado con arcoíris suave + `Handshake` de lucide) como icono general.
- `src/app/icon.svg` (degradado `bg-rainbow-soft` a 135° en hex, trazos de lucide), `src/app/favicon.ico` (reemplaza el de Next; PNG 16/32/48 dentro del ICO, generado con sharp), `src/app/apple-icon.png` (180×180, a sangre: iOS redondea). Next añade los `<link>` solos (verificado con `next start`: favicon.ico, icon.svg `sizes="any"`, apple-touch-icon).

## 2026-12-22 — Bug: trigger de recordatorios desplegado era un borrador antiguo

- Al probar el correo, `run_due_reminders()` devolvía 0 aunque se forzaba `next_run_on = current_date`. Causa (verificado en la BD con `pg_get_functiondef`): el `schedule_space_reminder` desplegado era una versión anterior que en todo UPDATE restauraba `next_run_on` y `last_sent_at` antiguos. Efecto latente grave: el job no podía reprogramar → un recordatorio vencido se enviaría **cada día**.
- Migración `20261230000000_fix_reminder_trigger.sql`: recrea el trigger como en el repo (solo programa al insertar o cambiar frecuencia). Seguro porque los grants por columna ya impiden a clientes tocar `next_run_on`, `last_sent_at`, `space_id`, `user_id` (verificado).
- Revisión de deriva de otras funciones (marcas clave): `run_due_reminders` (lote Resend, máx/ejecución), `notify` 6 args (sin la de 5), `start_space_review` 4 args, `settle_negotiation`, guard 55006 y los 2 cron jobs: coinciden.
- Vault verificado (sin leer la key): `resend_api_key` con formato real (`re_`, 36), `site_url` = dominio propio, `email_from` con el dominio. Migración ejecutada; envío forzado: `run_due_reminders()` = 1, Resend 200, **correo recibido** (Recibidos, no spam), aviso en la campana, `next_run_on` reprogramado a +7 días y `last_sent_at` guardado (verificado en BD). Fase 4 probada de punta a punta.

## 2026-12-22 — Involucrados pueden sumar personas a un acuerdo

- Situación previa (comprobada en RLS): cualquier miembro ya crea sus propios acuerdos y al crearlos puede involucrar a cualquier otro miembro; después solo autor o creador del espacio añadían/quitaban; cada quien puede salirse.
- Decisiones del usuario: (1) también las personas ya involucradas en un acuerdo pueden sumar a otros miembros; quitar a otros sigue siendo del autor/creador; (2) al espacio solo añade su creador (sin cambios); (3) **sin aceptar/rechazar**: se añade directo, aviso en la campana, puede salirse (coherente con "espacio para documentar lo ya hablado").
- Migración `20261229000000_participants_add_by_involved.sql`: helper `is_agreement_participant()` (definer, la política lee su propia tabla) y política de insert `can_manage_agreement OR is_agreement_participant`. Los acuerdos base siguen sin involucrados (trigger existente); la FK compuesta exige que sea miembro.
- UI: `AgreementParticipants` separa `canAdd` (autor, creador o involucrado → botón +) de `canManage` (quitar a otros).
- `tsc`, `lint`, `next build` OK. Pendiente: ejecutar migración y prueba con 2 cuentas.

## 2026-12-22 — Contador de caracteres en los detalles (límite de la IA)

- Pedido del usuario: contador en el formulario de los acuerdos que avise del límite útil para la IA. Aclarado: el umbral que cuesta una revisión extra es **500** (la revisión del espacio envía detalles completos solo hasta ahí); 4000 es el máximo.
- `DetailsField` (`src/components/agreements/details-field.tsx`): textarea + contador `n / 500`; desde 400 muestra la pista "Hasta 500…"; pasado 500 se pone amarillo ("Detalle largo: si la IA sugiere cambios aquí, aplicarlos costará 1 revisión adicional («Corregir este acuerdo»)") y cuenta `n / 4000`; desde 3800 añade "Máximo 4000". Se reinicia con el `reset` del formulario. Usado en crear, editar y proponer negociación.
- Constantes compartidas en `types.ts`: `AGREEMENT_DETAILS_MAX = 4000`, `AI_DETAILS_LIMIT = 500`; las usan la IA (`review.ts`) y las acciones de acuerdos y negociaciones.
- `tsc`, `lint`, `next build` OK. Pendiente: revisión visual del usuario.

## 2026-12-22 — Diff: puntuación aparte y Unicode normalizado

- Probado por el usuario: "Corregir este acuerdo" funciona en producción (detalle largo de un negociable corregido con diff y "Aplicar").
- El diff mostraba falsos "repetidos" ("actualmente" → "actualmente,"): la puntuación iba pegada a la palabra. `tokenize` separa palabras, espacios y puntuación; ahora solo se resalta la coma. Además NFC en `diffWords` y en `normalizeText` (una "ó" guardada como o + tilde combinada ya no sale como cambio). `MAX_CELLS` 400k → 2,5M para que dos textos de 4000 caracteres sigan comparándose palabra a palabra. Afecta también a Negociados (mejor).

## 2026-12-22 — "Corregir este acuerdo" + explicación + diff legible

- Probado por el usuario en producción: "Aplicar" funciona (insignias "Aplicada"). Las sugerencias sin botón eran detalles > 500 caracteres (se envían recortados).
- Explicación en esas tarjetas: detalle largo revisado en parte (`partialNote`) o cambio demasiado grande (`manualNote`).
- Botón "Corregir este acuerdo" (solo el autor; gasta 1 de las 5 revisiones): `fixAgreement` envía ese acuerdo completo (título + detalles hasta 4000) con un prompt propio (ortografía: solo errores; claridad: solo lo confuso), valida cada campo como en la revisión (Levenshtein en ortografía) y guarda `{ agreementId, type, fixes[] }`. Caché por hash (texto + tipo + modelo): mismo texto → sin coste. La página muestra cada corrección con diff y "Aplicar"; también la encuentra después de aplicada (texto actual = corrección) para mostrar "Aplicada" y no volver a ofrecer el botón.
- Migración `20261228000000_agreement_fixes.sql`: `space_reviews.kind` ('space' | 'agreement', por defecto 'space'); `start_space_review` recreada con `p_kind` (default) y misma cuota compartida. "Última revisión" filtra `kind = 'space'`. **Hay que ejecutarla antes de desplegar** (el código filtra por `kind`).
- `applyReviewFix` admite las dos fuentes (issue de revisión o campo de corrección de acuerdo). Acciones refactorizadas con `reserve()` / `release()`.
- Diff inline: margen entre lo tachado y lo añadido (antes "estaestá").
- Probado con respuestas simuladas (detalle de 783 caracteres enviado completo con saltos de línea; reescritura como ortografía rechazada; claridad aceptada; forma inválida → 0 correcciones). `tsc`, `lint`, `next build` OK.

## 2026-12-22 — Revisión con IA: respuestas cortadas y diagnóstico

- En producción la primera revisión v2 falló con "failed" (sin detalle: no había log). Causa probable: la salida v2 (campo completo por corrección) supera `max_completion_tokens` y el JSON llega cortado (en modo JSON Groq responde 400 `json_validate_failed` con `failed_generation`).
- Cambios en `src/lib/ai/review.ts`: `reasoning_effort: "low"` solo para `openai/gpt-oss*`; salida 3000 → 4000 tokens; máx. 20 problemas; `extractJson` rescata respuestas cortadas (cierra la lista tras el último problema completo), también desde `failed_generation`; logs en Vercel solo con códigos (`AI review: Groq answered 400 (json_validate_failed)`, `unreadable reply (finish length, tokens in/out)`, `reply did not match the expected shape`), nunca mensajes ni contenido.
- Probado con respuestas simuladas (corte en 200 y en 400, 404, corte temprano, modelo llama sin `reasoning_effort`). `lint` y `next build` OK. Pendiente: prueba del usuario; si falla, mirar Vercel → Logs, buscar "AI review".

## 2026-12-22 — "Aplicar sugerencia" en la revisión con IA

- Prompt v2 (invalida la caché: la siguiente revisión gasta 1): en `spelling` y `clarity` el modelo devuelve `field` (title/details) y `fixed` = el campo COMPLETO corregido, un issue por campo. Los textos se envían tal cual (saltos de línea conservados, `\r\n` → `\n`, trim) para poder reemplazar el campo entero.
- Validación en servidor (`toFix`): un solo acuerdo, campo enviado completo (detalles > 500 caracteres recortados → sin botón), texto distinto, dentro de los límites (título 200, detalles 4000), y en ortografía una edición pequeña (Levenshtein ≤ máx(3, 25 % de caracteres)); el criterio por palabras se descartó porque rechazaba títulos cortos. Si no pasa, se muestra como sugerencia normal. `ReviewIssue.fix = { field, original, text }` (opcional: revisiones viejas no lo tienen).
- Acción `applyReviewFix(reviewId, index)`: lee la revisión propia (RLS), comprueba que el acuerdo sigue en el mismo espacio, que lo escribió quien aplica (RLS de update = autor), que el campo sigue igual que al revisar, y escribe con compare-and-set (`.eq(columna, valor_actual)`); 55006 → negociación abierta. Sin migración: "Aplicada" se deduce comparando el texto actual con la corrección.
- UI: cada corrección muestra el diff por palabras (tachado/añadido, `TextDiff side="both"`) y según el estado: botón "Aplicar" (diálogo con el diff; `ConfirmAction` admite contenido y variante), insignia "Aplicada", o aviso (solo el autor / negociación abierta / el acuerdo cambió).
- Probado con salidas simuladas (títulos y detalles multilínea aceptados; fragmentos, reescrituras marcadas como ortografía, varios ids y detalles recortados rechazados). `tsc`, `lint`, `next build` OK. Pendiente: prueba del usuario.

## 2026-12-22 — Asistente de revisión con IA (Fase 6 del roadmap)

- Decisiones del usuario: **Groq, todo en uno** (un modelo revisa ortografía, claridad, duplicados, contradicciones y categoría) y **5 revisiones por persona cada 24 h**.
- Docs de Groq devuelven 403 a fetch automático: límites exactos del plan gratuito sin verificar. Diseño conservador: modelo por env `GROQ_MODEL` (por defecto `openai/gpt-oss-120b`), `response_format: json_object`, `max_completion_tokens` 3000, entrada ≤ ~9.000 caracteres (detalles recortados a 500; si no cabe todo se revisa parcial y se avisa "X de Y"), timeout 45 s, JSON extraído de forma tolerante.
- Migración `20261227000000_ai_reviews.sql`: tabla `space_reviews` (FK compuesta a `space_members`, `status` pending/done/failed, `result jsonb` ≤ 64 KB). Solo `select` propio para clientes; escritura vía RPC definer: `start_space_review` (lock por persona, cuota 5/24 h sin contar fallidas, tope global 200/24 h, pending > 5 min pasa a failed), `finish_space_review` (solo si sigue pending; null → failed, no cuenta), `space_reviews_left()`. `prune_space_reviews()` + job `polyagreement-prune-reviews` 14:00 UTC (fallidas > 1 día, todo > 90 días).
- `src/lib/ai/review.ts` (server-only): ids cortos a1..aN (nunca ids reales, nombres, correos ni notas), hash sha256 (versión de prompt + modelo + idioma + items) para no repetir si nada cambió, prompt con defensa ante instrucciones en los datos, validación zod (tipos desconocidos e ids no enviados se descartan, máx. 25 issues). Errores: `not_configured`, `busy` (429/5xx/red), `failed`.
- Acción `reviewSpace`: sin key → aviso sin reservar; espacio vacío → aviso; mismo hash que la última → "Nada cambió" sin gastar; si no, reserva → Groq → guarda. Falla → se libera (no cuenta).
- UI: tarjeta "Revisión con IA" (naranja) junto a Negociados en el espacio; página `/[lang]/spaces/[spaceId]/review` con aviso de privacidad (qué se envía), revisiones restantes, botón, resumen, problemas agrupados por tipo con chips enlazados a cada acuerdo, aviso "al día / hubo cambios" y descargo "la IA puede equivocarse".
- `.env.example` y README (paso 7, Vercel) con `GROQ_API_KEY`/`GROQ_MODEL` (solo servidor). ROADMAP: Fase 6 en pruebas.
- Verificado: módulo probado con `fetch` simulado (mapeo de ids, descartes, 429 → busy, 400 → failed, sin JSON → failed); `tsc`, `lint`, `next build` OK; la key/URL/prompt de Groq no aparecen en `.next/static`; `/es|en/spaces/<uuid>/review` sin sesión → 307 login. Migración ejecutada y verificada. **Probado en producción (2026-12-22, Vercel → Groq, modelo por defecto): funciona**; detecta faltas de acentos, concordancia y redacción confusa con sugerencias útiles.

## 2026-12-22 — Exportar a PDF (Fase 5 del roadmap)

- `@react-pdf/renderer` 4.9.2 (Next 16.5 ya lo trata como `serverExternalPackages`; sin cambios en `next.config`). Sin Chromium.
- Ruta `GET /[lang]/spaces/[spaceId]/pdf` (`route.ts`, estática → gana a `[category]`): `requireUser` + `getSpace` + `getNegotiationLog` con la sesión (RLS decide qué entra), `renderToBuffer`, descarga `"<espacio>-acuerdos-AAAA-MM-DD.pdf"` (slug ASCII), `Cache-Control: private, no-store`. Sin sesión: el proxy redirige a login (probado con `next start`).
- Documento `src/lib/pdf/space-pdf.tsx`: portada (barra arcoíris, nombre, tipo, fecha, descripción, personas en píldoras de color, resumen por categoría), una sección por categoría (concepto, tarjetas con color de la categoría, autor, involucrados, notas compartidas) y "Negociados" con antes/después y diff por palabras (tachado rojo / verde). **Nunca incluye notas privadas**, ni las propias. Pie fijo "Generado para {nombre}…". Paleta en hex (react-pdf no entiende OKLCH). Helvetica integrada cubre acentos (WinAnsi).
- Gotcha react-pdf 4.9: un `Text` con `render` (número de página) y posición absoluta no se dibuja; se quitó el número de página. Los elementos `fixed` van al principio del `Page`.
- Botón "Descargar PDF" (`<a download>`, no `Link`) en la cabecera del espacio para todos los miembros.
- Verificado renderizando datos de prueba es/en (acentos, «», nota privada excluida, diff). `tsc`, `lint`, `next build` OK. Pendiente: prueba del usuario con datos reales.

## 2026-12-22 — Correo de recordatorios con Resend (Fase 4 del roadmap)

- Cambio del usuario: **Resend** en vez de Sender. Tiene dominio propio. Alcance de esta fase: solo correos de recordatorios (Auth sigue con el correo de Supabase).
- Resend free (docs oficiales, 2026-12): 100/día, 3.000/mes, 3 dominios; cuota compartida con otros proyectos del usuario; 429 si se pasa (no reintenta).
- Migración `20261226000000_reminder_emails.sql`: `pg_net`; `run_due_reminders()` recreada: máx. 50 recordatorios por ejecución (el resto sigue vencido para el día siguiente), notificación + reprogramación por fila, y **un solo** `net.http_post` a `https://api.resend.com/emails/batch` con todos los correos. Secretos en **Supabase Vault** (`resend_api_key`, `email_from`, `site_url`); si faltan, solo notificación. Correo bilingüe por `profiles.preferred_language` (`reminder_email()`, HTML con estilos inline + texto plano, `html_escape()` para nombres/títulos). Log `reminder_email_batches` (sin acceso de clientes); respuesta de Resend en `net._http_response` (~6 h).
- Se eligió `pg_net` directo (no Edge Function como en la guía de InfoManager): menos piezas, sin tokens internos, la key nunca sale de la BD salvo hacia Resend.
- App: texto del panel "Llega como aviso en la campana y a tu correo". README: paso 6 (Vault).
- `tsc` y `lint` OK (sin cambios de rutas). Migración verificada por REST como anon (log/funciones bloqueados, `net`/`vault` no expuestos). Dominio `poly.lngeneralservices.com` verificado en Resend; envío real aún sin probar (al revisar, Vault estaba vacío: lo que funcionó fue solo la notificación). El mismo dominio quedó como dominio de producción en Vercel (SSL OK). ROADMAP: Fase 4 hecha, Fase 5 (PDF) siguiente; enlace de la demo al dominio propio.

## 2026-12-22 — Recordatorios (Fase 3 del roadmap)

- Decisiones del usuario: sección en el espacio; personales (cada miembro activa el suyo); frecuencias fijas 7/15/30 días para no saturar Supabase/Sender (el usuario tiene otros proyectos demo con reminders); título «Revisar acuerdos» por defecto + propio opcional (≤80). Correo: cuando se conecte Sender (Fase 4), en el mismo job.
- Migración `20261225000000_reminders.sql`: `space_reminders` (PK space+user, FK compuesta a `space_members` → se borra al salir). Trigger calcula `next_run_on` = hoy + frecuencia al activar o cambiar frecuencia. Grants por columna: el cliente solo escribe `space_id` (insert), `frequency_days`, `title`. `notify()` recreada con `p_detail` opcional (se borró la firma de 5 args para evitar ambigüedad) + columna `notifications.detail` + tipo `reminder`. `run_due_reminders()` (sin execute para clientes) avisa a los vencidos y reprograma (no acumula días perdidos). `pg_cron`: job `polyagreement-daily-reminders` a las 13:00 UTC (9:00 VE, 14:00 ES).
- App: `getMyReminder`, acciones `saveReminder` (update o insert) / `deleteReminder`, `ReminderPanel` bajo Personas en el espacio (frecuencia en chips, título opcional, próximo envío, editar/desactivar). Campana: icono despertador, mensaje con el título.
- `tsc`, `lint`, `next build` OK. Migración ejecutada y verificada por REST como anon. Probado por el usuario: OK. ROADMAP: Fase 3 hecha, Fase 4 (correo) siguiente.

## 2026-12-22 — Negociación + "Negociados" (Fase 2 del roadmap)

- Decisiones del usuario: solo Negociables; un rechazo cierra la petición y cualquiera de las partes puede contraproponer; no caducan; una petición abierta por acuerdo.
- Migración `20261224000000_negotiations.sql`: `negotiation_requests` (índice único parcial: 1 abierta por acuerdo; `parent_id` = contrapropuesta), `negotiation_votes` (PK request+user), `negotiation_log` (antes/después, `accepted_by uuid[]`). Partes = autor + participantes (`agreement_parties`), mínimo 2. Escritura solo por RPC `propose_negotiation`, `vote_negotiation`, `withdraw_negotiation` (security definer); `settle_negotiation` aplica el cambio cuando todas las partes actuales aceptaron (cierra la petición antes de actualizar para pasar el guard). Trigger `guard_agreement_negotiation` bloquea editar título/detalles/categoría con petición abierta (errcode 55006). Si sale una parte: se re-evalúa (si era quien propuso → retirada); se salta si el acuerdo o el espacio se están borrando. Quien entra con petición abierta recibe aviso. Notificaciones nuevas: `negotiation_requested/accepted/rejected`. RLS: peticiones y votos → partes (`is_agreement_involved`); log → todo el espacio.
- App: `getSpace` trae la última petición por acuerdo (`limit 1` en la tabla embebida). `getNegotiationLog`. Acciones `src/lib/actions/negotiations.ts` (errores BD → mensajes). `AgreementNegotiation` en cada negociable para las partes: proponer (precargado), panel abierto con comparación Actual/Propuesta, estado de cada parte, Aceptar/Rechazar con comentario, Retirar; tras rechazo muestra quién y "Contraproponer". Botón editar oculto con petición abierta. Diff por palabras propio (`src/lib/diff.ts`, LCS, tope 400k celdas) + `ChangeComparison`/`TextDiff`. Página `/spaces/[id]/negotiated` (ruta estática, gana a `[category]`) + card "Negociados · n" en el espacio + enlace en Negociables.
- `tsc`, `lint`, `next build` OK; diff verificado (reconstruye ambos textos). Migración ejecutada y verificada por REST como anon. Probado por el usuario con 2 cuentas: OK. ROADMAP: Fase 2 hecha, Fase 3 siguiente.

## 2026-12-22 — Globos informativos + notificaciones (Fase 1 del roadmap)

- `src/components/ui/popover.tsx` (Base UI Popover, estilo shadcn). `CategoryInfo` (i) junto al nombre de la categoría en las cards del espacio y en la vista de categoría: concepto + ejemplo (`agreements.categories.*.concept/example`, es/en). Se abre con toque (móvil) y teclado; `relative z-10` para quedar sobre el stretched link de la card.
- Migración `20261223000000_notifications.sql`: tabla `notifications` (user_id, type, space_id, agreement_id, actor_id, count, read_at). Solo la crean triggers `security definer` vía `public.notify()` (sin execute para clientes). Eventos: `space_added`, `agreement_added`, `base_added` (todo el espacio), `note_added` (nota compartida → quien puede leerla). Nunca avisa al autor de la acción. Anti-duplicado: si hay una no leída igual (usuario+tipo+espacio+acuerdo) se suma `count` y se actualiza actor/fecha. Limpieza al crear: leídas >30 días, todas >90 días. Al salir de un espacio/acuerdo se borran sus notificaciones. RLS: cada uno ve/borra las suyas; `update` solo de la columna `read_at`.
- DAL `getNotifications()` (embed `profiles!notifications_actor_id_fkey`, porque la tabla tiene 2 FK a profiles). Acciones `fetchNotifications`, `markNotificationRead`, `markAllNotificationsRead` (`src/lib/actions/notifications.ts`).
- `NotificationsBell` en la cabecera: contador (9+), lista de 20, iconos por tipo, tiempo relativo (`Intl.RelativeTimeFormat`), "Marcar todas como leídas". Se marca leída al hacer clic (navega al espacio o a `#agreement-id` en su categoría). Refresco: render inicial en servidor + cada 60 s con la pestaña visible + al volver a la pestaña + al abrir.
- `tsc`, `lint`, `next build` OK. Migración ejecutada y verificada por REST como anon (tabla 42501, RPC `notify` denegada, embed de notificaciones y de `getSpace` sin PGRST201). Probado por el usuario con 2 cuentas: OK. ROADMAP: Fase 1 hecha, Fase 2 siguiente.

## 2026-12-22 — ROADMAP.md

- Creado `ROADMAP.md` (raíz, público, en español) a partir del backlog del 2026-12-21: Fase 0 MVP hecho; fases 1–6 (globos + notificaciones, negociación + Negociados, recordatorios, correo Sender, PDF, IA); "Más adelante"; decisiones pendientes; diferenciación frente a competencia. Enlazado desde README.md.
- Si cambia el orden o el alcance del backlog, actualizar también ROADMAP.md.

## 2026-12-21 — Estudio rápido de competencia

- Búsqueda web de apps/webs con el mismo concepto en EE. UU., Europa, Latinoamérica y Venezuela (+ Brasil y herramientas profesionales). Resultado en NOTES.md → "Competencia / mercado".
- Lo más cercano: NeuroRelate, PolyLife, Blend (inglés). En español/Latinoamérica/Venezuela no se encontró app dedicada.

## 2026-12-21 — Backlog nuevo + investigación inicial

- Usuario hizo push. Pidió anotar para mañana: agente IA gratis, PDF, correo con Sender, globos informativos, notificaciones, negociación + "Negociados", recordatorios.
- Investigación inicial (proveedores IA gratis y privacidad, embeddings en Supabase, PDF en Vercel, Sender SMTP) → NOTES.md "Backlog". Lista y preguntas abiertas → TODO.md.

## 2026-12-21 — Deploy en Vercel Hobby

- Usuario desplegó desde el panel de Vercel: https://polyagreement.vercel.app (región `iad1`, HTTPS + HSTS).
- Verificado con curl: `/`→`/es`; portada, login, signup y forgot-password 200; `/es/spaces` y `/es/profile` sin sesión → login; `/es/nope` 404; `/en/reset-password` sin sesión muestra "enlace no válido"; `/auth/callback` sin código → login con error. Versión con la paleta arcoíris (última).
- Variables y URLs de Auth en Supabase las configuró el usuario (no verificables desde fuera).

## 2026-12-21 — Repo en GitHub revisado

- Remoto `origin` = github.com/Raukdv/polyagreement, **público**, rama `main`. El usuario ya había subido todo: local y remoto iguales (`9222eb2`).
- Historial completo escaneado: sin keys, sin ref del proyecto Supabase, sin `.env.local`. Único dato personal: el correo del autor de los commits (config de git del usuario), visible en repo público.
- Siguiente: deploy en Vercel Hobby (no hay CLI de Vercel instalada → por el panel web).

## 2026-12-21 — Paleta arcoíris pastel

- Paleta de 7 tonos con misma luminosidad/croma, utilidades `bg-rainbow`/`bg-rainbow-soft`, mapa `src/lib/rainbow.ts` (detalle en NOTES.md → Paleta).
- Aplicada en: categorías (azul/amarillo/rojo/violeta), logo, línea bajo la cabecera, portada (halo + bordes de color en las 4 categorías), lista y cabecera de espacios (inicial con color propio), avatares de personas y puntos en participantes, 404, avisos amarillos.
- `tsc`, `lint`, `next build` OK; clases verificadas en el CSS generado; contraste AA calculado. Revisado por el usuario: funciona.

## 2026-12-21 — Contraseña: cambio y recuperación

- Cambio (perfil, `PasswordForm`): contraseña actual + nueva ×2 → `changePassword` (`src/lib/actions/profile.ts`) re-verifica la actual con `signInWithPassword`, `updateUser({ password })` y `signOut({ scope: "others" })`.
- Recuperación:
  - Login: enlace "¿Olvidaste tu contraseña?" → `/[lang]/forgot-password` (`requestPasswordReset`): `resetPasswordForEmail` con `redirectTo` `/auth/callback?next=/<lang>/reset-password`. Respuesta siempre igual (no revela si el correo tiene cuenta), salvo límite de envíos (429).
  - `/[lang]/reset-password`: solo permite poner contraseña nueva si la sesión viene de un enlace de correo de la última hora (`hasRecentEmailLinkLogin` en `dal.ts`, lee `amr` del JWT: `recovery`/`otp`/`magiclink`). Si no → aviso "enlace no válido" + botón para pedir otro. `resetPassword` repite la comprobación, actualiza, cierra otras sesiones y lleva a `/spaces`.
  - `/forgot-password` es solo para visitantes (proxy `GUEST_ONLY`).
- `tsc`, `lint`, `next build` OK; smoke test de las páginas sin sesión OK. Probado por el usuario con correo real: funciona.

## 2026-12-21 — 404 traducida + cambio de correo

- 404: `src/app/[lang]/not-found.tsx` (usa `NotFoundView` en `src/components/not-found-view.tsx`: marca, 4 fichas con los colores de las categorías, "Este acuerdo no está en la mesa", botones a espacios e inicio) + catch-all `src/app/[lang]/[...rest]/page.tsx` que llama `notFound()` para URLs sin ruta.
  - Verificado con `next start`: `/es/nope` y `/en/foo/bar` → 404 en su idioma.
  - Limitación conocida (Next 16.5 + Cache Components): el HTML inicial de la 404 va vacío (`__next_error__`) y el contenido llega por el payload RSC al instante (requiere JS). Probado moverla a un grupo de rutas: no cambia. Aceptado para app privada.
- Cambio de correo en el perfil (sección propia `EmailForm`):
  - Pide nuevo correo dos veces (un error de tecleo dejaría a la persona fuera) y la contraseña actual (re-verificada con `signInWithPassword`, para que una sesión robada no baste).
  - `updateEmail` en `src/lib/actions/profile.ts` → `auth.updateUser({ email })` con `emailRedirectTo` a `/auth/callback?next=/<lang>/profile`. Si Supabase lo aplica al momento (Confirm email desactivado) → "Correo actualizado"; si requiere confirmación → aviso de enlace enviado y banner "pendiente" (`new_email` vía `getUser` en `getProfileSettings`).
  - `profiles.email` se sincroniza con el trigger `handle_user_updated`.
  - `getOrigin` movido a `src/lib/actions/shared.ts` (exportarlo desde un archivo `"use server"` lo convertiría en endpoint público).
- `tsc`, `lint`, `next build` OK. Probado por el usuario: funciona.

## 2026-12-21 — Editar espacio + página de perfil

- Editar espacio (solo creador): lápiz junto al título → formulario en la misma página (nombre, tipo, descripción). `SpaceHeader` (cliente) reemplaza la cabecera; `updateSpace` en `src/lib/actions/spaces.ts`; campos compartidos crear/editar (`SpaceFields` en `create-space-form.tsx`).
- Perfil `/[lang]/profile`: nombre, apellido (opcional), correo solo lectura, idioma preferido.
  - `updateProfile` (`src/lib/actions/profile.ts`) actualiza metadata de auth (el trigger `handle_user_updated` copia nombres desde ahí) y luego `profiles`. Si cambia el idioma, redirige a `/<nuevo>/profile` (el proxy guarda la cookie).
  - `getProfileSettings` en `dal.ts`; tipo `ProfileSettings`.
  - Cabecera: el nombre (icono en móvil) enlaza al perfil.
- Proxy protege ahora `/spaces` y `/profile` (`PROTECTED_PREFIXES`, coincidencia exacta o con `/`).
- `tsc`, `lint`, `next build` OK. Smoke test: `/es/profile` y `/es/spaces/x/base` sin sesión → login.
- Probado por el usuario: funciona.

## 2026-12-21 — Vista independiente por categoría

- Pedido: en la página del espacio, las 4 categorías se veían raras con acuerdos largos dentro. Ahora son cards de acceso a una vista propia.
- Página del espacio: `CategoryCard` (icono, conteo, últimos 3 títulos, "+n más", "Añade el primero" si vacía, "Ver acuerdos →"). Se borró `category-section.tsx`.
- Nueva ruta `/[lang]/spaces/[spaceId]/[category]` con slugs `base`, `negotiable`, `non-negotiable`, `boundaries` (`categorySlug`/`categoryFromSlug` en `src/lib/types.ts`; slug inválido → 404).
  - Volver al espacio (con su nombre), pestañas para saltar entre categorías con conteo, cabecera grande.
  - Lista ancha de acuerdos (card más aireada) + card lateral fija "Nuevo acuerdo" (en móvil va debajo; botón en cabecera salta a ella).
  - `NewAgreementForm`: campos con etiqueta visible, detalles más altos y, en categorías con personas, casillas para elegir a quién involucrar al crear. `createAgreement` inserta el acuerdo y luego sus participantes.
- Usuario: le gustan las cards. Pidió scroll o "ver más" en la lista de títulos de cada card.
  - Card ahora es `<article>` con enlace estirado (`.stretched-link` + `after:absolute`), porque un botón dentro de un `<Link>` es HTML inválido.
  - `CategoryPreviewList` (cliente): muestra 3 títulos; desde 4 aparece "Ver n más", que expande hacia abajo con scroll (`max-h-56`). "Ver menos" lo recoge.
  - Cada título enlaza al acuerdo en la vista de categoría (`#agreement-<id>`, resaltado con `target:ring`).
- `tsc`, `lint` y `next build` OK. Revisado por el usuario: funciona.

## 2026-12-21 — Personas por acuerdo + notas (código listo, migración pendiente de ejecutar)

- Usuario probó crear espacio y acuerdos: funciona y le gusta cómo se ve.
- Pedido 1: cada acuerdo puede tener N notas independientes.
- Pedido 2 (amplía el 1, todo en una sola migración): como en un TODO, se pueden añadir personas a negociables, no negociables y límites; los acuerdos base son para todo el espacio. Solo las personas del acuerdo ven y escriben sus notas.
- Decisiones del usuario: todo el espacio ve el acuerdo y quién participa, pero no sus notas; añaden/quitan personas el autor y el creador del espacio.
- La migración de notas no se había ejecutado → fusionada en `supabase/migrations/20261222000000_agreement_participants_and_notes.sql` (reglas en NOTES.md → Seguridad).
- Código: `getSpace` trae participantes y notas por acuerdo; acciones `addParticipant`/`removeParticipant` (`src/lib/actions/agreements.ts`) y `src/lib/actions/notes.ts`; UI `agreement-participants.tsx` (chips, añadir con selector de miembros, quitar/salir) y `agreement-notes.tsx` (desplegable "Notas · n", casilla "Solo para mí"). Si no participas: aviso con candado en vez de notas. Textos es/en (`participants`, `notes`, `errors.notAllowed`).
- `tsc`, `lint` y `next build` OK.
- Usuario ejecutó la migración. Verificado: `agreement_participants` y `agreement_notes` existen y anon recibe `42501`.
- Error al abrir un espacio: `PGRST201` "more than one relationship was found for 'agreements' and 'profiles'" (la tabla de participantes cuenta como puente). Fix: `profiles!agreements_author_id_fkey` en `getSpace`. Verificado con la API (antes PGRST201, ahora resuelve).
- Probado por el usuario: funciona.
- Pedido para después: paleta arcoíris pastel (borrador en NOTES.md).

## 2026-12-21 — Fix: error Date.now() en /es/spaces (dev)

- Con sesión iniciada, el overlay de dev mostró "Blocking Route: Next.js encountered the unstable value Date.now() while prerendering".
- Causa: con Partial Prefetching `cookies()` resuelve en prerender de runtime y `supabase.auth.getClaims()` lee `Date.now()`.
- Fix: `await io()` en `createClient()` (`src/lib/supabase/server.ts`). `tsc` y `lint` OK. Confirmado por el usuario: ya funciona.

## 2026-12-21 — Registro probado por el usuario

- Usuario dice que desactivó "Confirm email" y probó el registro.
- Al principio el cambio no estaba guardado (faltaba "Save changes"). Ya guardado: `mailer_autoconfirm: true` verificado.
- Primer usuario creado desde el dashboard (Authentication → Users → Add user), no desde la app → el trigger `handle_new_user` funciona (perfil sin nombre; la app muestra la parte local del email).
- Pendiente: probar registro desde la propia app (`/es/signup`) y el resto del flujo.

## 2026-12-21 — Supabase conectado y verificado

- Usuario ejecutó la migración y puso URL + publishable key. Venían en `.env.example` (versionado): movidas a `.env.local` (ignorado) y `.env.example` vuelto a dejar vacío.
- Verificado con la API REST como anónimo: las 4 tablas existen; `select` y la RPC `add_space_member` dan `42501 permission denied` (anon bloqueado, correcto).
- Auth: proveedor email activo, registro abierto, `mailer_autoconfirm: false` ("Confirm email" sigue activo).
- `next build` OK con env real (incluye el cambio de idioma por defecto). Smoke test `next start`: `/`→`/es`, cookie `NEXT_LOCALE=en` → `/en`, rutas públicas 200, `/es/spaces*` sin sesión → login.
- Falta: prueba con usuario autenticado (registro real).
- Primer commit en `main`: `37c0302` (77 archivos; revisado que no incluye `.env.local` ni keys).

## 2026-12-21 — Creación del proyecto Supabase

- Revisada la configuración del proyecto nuevo con el usuario: Data API activada (necesaria), RLS automático activado.
- Recomendado: nombre `polyagreement` y región East US (N. Virginia), junto a la región por defecto de Vercel (`iad1`).
- La migración ahora otorga permisos explícitos y mínimos a `authenticated` (no depende de "Grant API access automatically").

## 2026-12-21 — MVP v0 (código completo, sin Supabase real aún)

Hecho:
- Scaffold Next.js **16.5.3** + React 19.3 + TypeScript + Tailwind 4 + shadcn/ui (estilo `base-nova`, usa **Base UI**, no Radix; `cn` viene del paquete `cn` de shadcn).
- Supabase: migración [`supabase/migrations/20261221000000_init.sql`](../supabase/migrations/20261221000000_init.sql)
  - Tablas `profiles`, `spaces`, `space_members`, `agreements` con RLS en todas; sin acceso `anon`.
  - Triggers: perfil al registrarse, sync email/nombre, owner como miembro inicial al crear espacio, `updated_at`, bloqueo de mover acuerdo/cambiar autor.
  - Funciones `is_space_member`, `is_space_owner`, `shares_space_with` (security definer) y RPC `add_space_member(space_id, email)` que devuelve un código (`added`, `not_owner`, `user_not_found`, `already_member`).
- i18n por ruta `/[lang]` (es por defecto, en). Diccionarios en `src/i18n/dictionaries/`. `getI18n()` usa `next/root-params`.
- `src/proxy.ts` (antes "middleware"): prefijo de idioma (cookie `NEXT_LOCALE`, si no `es`), refresco de sesión Supabase, redirecciones optimistas (`/spaces` → login; login/signup → spaces).
- Auth: login, registro (nombre, apellido, email, contraseña ≥ 8), logout, `/auth/callback` (PKCE `code` y `token_hash`).
- Espacios: lista con contadores, crear (nombre, tipo relación/profesional/otro, descripción), borrar (owner).
- Miembros: owner añade por email (cuenta existente), owner quita, miembro sale.
- Acuerdos: 4 categorías en tarjetas; crear, editar (autor), borrar (autor u owner) con confirmación.
- `README.md` con pasos de Supabase/Vercel; `.env.example`.
- Verificado: `tsc`, `eslint` y `next build` OK. Smoke test con `next start`: `/`→`/es`, `/es` y `/en/login` renderizan, `/es/spaces` sin sesión → `/es/login`.
- **No probado aún contra Supabase real** (falta crear el proyecto).

Archivos clave: `src/proxy.ts`, `src/lib/dal.ts`, `src/lib/actions/*`, `src/app/[lang]/**`, `src/components/**`.

## 2026-12-21 — Arranque

- Leídas las 10 guías de `guides/`.
- Visión y decisiones iniciales en `CONTEXT.md`. Stack: Next.js + Supabase en Vercel (Go descartado).
- Creada `.claude/` como memoria local y `CLAUDE.md` raíz que la carga.
