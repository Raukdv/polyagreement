# Notas

## Preguntas abiertas

- Decidido: "Confirm email" desactivado para la demo (el emisor integrado de Supabase solo manda pocos correos por hora). Reactivar si la app se abre a más gente. Pospuesto por el usuario (2026-12-23): se hará después.
- Al quitar a un miembro, sus acuerdos se quedan en el espacio (los demás los ven, nadie salvo el owner puede borrarlos). ¿Está bien así?

## Personas externas (decisión 2026-12-23)

- Una persona externa es solo una etiqueta: nombre o alias + tipo de vínculo con un miembro (mismo catálogo de 40). La anota el miembro que sí usa la app, como minuta y control de sus acuerdos.
- No hay vínculos entre dos externas (decidido por el usuario). Si no usa la app o no quiere usarla, queda como externa; si un día se registra, se la invita al espacio.

## App móvil (APK, por planear; anotado 2026-12-23)

Caminos posibles, de menos a más trabajo (por investigar al planear):
- **PWA instalable:** manifest + iconos + service worker; se instala desde Chrome en Android (y desde Safari en iPhone) sin tienda. Guía local: `node_modules/next/dist/docs/app/guides/progressive-web-apps.md` (y `offline-support.md`). Permite avisos push web.
- **APK con TWA (Trusted Web Activity, herramienta Bubblewrap):** envuelve la PWA en un APK/AAB a pantalla completa; mismo código y despliegue (Vercel); exige `/.well-known/assetlinks.json` en el dominio. Para Google Play hace falta cuenta de desarrollador (pago único).
- **Capacitor:** contenedor nativo con WebView que carga la URL (la app usa servidor: Server Components y Server Actions, así que no sirve una exportación estática); acceso a funciones nativas.
- **App nativa (React Native / Expo):** reescribir la interfaz; solo si hace falta algo muy nativo.
- Idea inicial: PWA primero, luego APK con TWA. Decidir con el usuario: tienda o APK directo, avisos push, modo sin conexión.

## Vínculos: combinaciones (decisión 2026-12-24)

- Hasta 4 tipos por vínculo. Varios tipos a la vez son normales (p. ej. pareja + convivencia + coparentalidad + socios).
- Bloqueo: tipos íntimos (románticos o sexuales) + parentesco o tutela (padres e hijos, hermanos, abuelos y nietos, familia extendida, tutela). Familia política y familia elegida sí se pueden combinar: no son parentesco de sangre y es habitual (p. ej. pareja que se casó con la familia de la otra, o la familia elegida en comunidades LGBTQ+).
- Nota discreta, sin bloquear: íntimo + poder (relación laboral, mentoría, cuidados). La app no juzga relaciones entre adultos; solo sugiere hablarlo.
- La regla vive en tres sitios que deben coincidir: `src/lib/types.ts` (UI y acciones) y la función SQL `bond_types_ok` (migración `20270110000000`). Si se agrega un tipo al catálogo, actualizar los tres (y la lista completa del catálogo en la función).

## Login con Google (decisión 2026-12-24)

- Flujo de redirección estándar de Supabase (`signInWithOAuth`, PKCE en servidor). En la pantalla de Google aparece el dominio `<ref>.supabase.co` («para continuar a…»). Mostrar el dominio propio cuesta dinero con Custom Domains de Supabase (Pro); la alternativa gratis es el botón de Google Identity Services + `signInWithIdToken` (más código: script de Google y nonce). Queda como mejora opcional.
- Supabase une automáticamente identidades con el mismo correo. Con *Confirm email* apagado eso permite pre-secuestrar una cuenta (registrar el correo ajeno con contraseña antes de que la dueña entre con Google) → activar *Confirm email*.
- Logo en la pantalla de Google = verificación de marca (página de inicio en dominio verificado y enlace a política de privacidad; no existe todavía). Sin logo no hace falta.
- Fuentes: https://supabase.com/docs/guides/auth/social-login/auth-google , https://supabase.com/docs/guides/auth/auth-identity-linking , https://supabase.com/pricing , https://support.google.com/cloud/answer/13464321 , https://developers.google.com/identity/protocols/oauth2/production-readiness/brand-verification

## Analíticas (2026-12-24)

- Vercel Web Analytics: sin cookies; `beforeSend` en `components/web-analytics.tsx` quita consulta, `#`, tokens de invitación e ids antes de enviar. Si se agrega una ruta con un secreto en el path, añadirla ahí.

## Gotchas técnicos (Next.js 16.5)

- React Flow: el id del marcador de flecha se arma con el color (`color=…&type=arrowclosed`); usar colores hex en `markerEnd`, no `var(--…)` ni `oklch(…)` (ver `components/links/links-types.ts`).

- `middleware.ts` ahora es **`proxy.ts`** (`export async function proxy`).
- `cacheComponents: true` por defecto: cualquier lectura de `cookies()`, `params` dinámicos o `usePathname()`/`useSearchParams()` debe ir dentro de `<Suspense>`, o el build falla.
  Patrón usado: la página obtiene idioma con `getI18n()` (root params, estático) y pasa `params` (promesa) a un hijo dentro de `<Suspense>`.
- `partialPrefetching: true`: `cookies()` puede resolverse durante un prerender en runtime, y luego `Date.now()`/`Math.random()` sin cachear dan "Next.js encountered the unstable value Date.now() while prerendering" (solo se ve en dev, con sesión iniciada). supabase-js lee `Date.now()` en `getClaims()`. Solución: `await io()` (de `next/cache`) tras `cookies()` en `src/lib/supabase/server.ts`. Doc: `node_modules/next/dist/docs/app/api-reference/functions/io.md`.
- `next/root-params` no funciona en Client Components, Server Actions ni Route Handlers → las Server Actions reciben `lang` en un `<input type="hidden">`.
- Tras mutar datos en una Server Action se llama a `refresh()` de `next/cache`.
- Doc local de Next: `node_modules/next/dist/docs/`. Next 16.5 también trae rutas Go experimentales (`proxy.go`, `route.go`), por si algún día se quiere Go.
- shadcn usa Base UI: para componer usar la prop `render={<Button/>}` en vez de `asChild`.

- 404 con layout raíz dinámico `[lang]`: las URLs sin ruta no pasan por `[lang]/not-found.tsx`; hace falta el catch-all `[lang]/[...rest]/page.tsx` con `notFound()`. El HTML de esa 404 sale vacío y se rellena por RSC en cliente (limitación aceptada). `global-not-found.js` (experimental) sería la alternativa con HTML completo, pero no recibe el idioma.
- No exportar helpers (no acciones) desde archivos `"use server"`: cada export async se vuelve una Server Action invocable desde fuera.

## Gotchas Supabase / PostgREST

- Una tabla con PK compuesta por dos FK (p. ej. `agreement_participants (agreement_id, user_id)`) PostgREST la trata como tabla puente many-to-many. Si ya hay FK directa entre esas dos tablas (`agreements.author_id → profiles`), el embed `profiles(...)` falla con `PGRST201` ("more than one relationship"). Solución: nombrar la FK: `profiles!agreements_author_id_fkey(...)`.
- Truco para validar un `select` sin sesión: PostgREST resuelve relaciones antes de permisos → `PGRST20x` = embed mal; `42501` = embed bien.

## Paleta arcoíris (implementada 2026-12-21)

- Tokens en `src/app/globals.css` (`@theme`): `--color-rb-{red,orange,yellow,green,teal,blue,violet}-{50,100,200,300,400,600,700,800}` en OKLCH. Misma L y C por escalón en los 7 tonos (solo cambia el hue: 20, 55, 90, 150, 195, 250, 300) → todos pesan igual.
  - 50 superficie · 100 chip · 200 borde · 300 borde hover · 400 acento/punto · 600 acento fuerte · 700 texto/icono · 800 texto oscuro.
  - Contraste WCAG calculado: 700 sobre 100 ≥ 5.2 (peor: teal), 800 sobre 50 ≥ 8.6. Todo AA.
- Utilidades: `bg-rainbow` (franja 400, solo acentos finos) y `bg-rainbow-soft` (degradado 200, logo, chips de marca, halo de portada). Nunca detrás de texto largo.
- `src/lib/rainbow.ts`: `RAINBOW[hue]` → clases (`surface`, `chip`, `ink`, `accent`, `dot`, `hover`, `border`) escritas completas para que Tailwind las detecte; `hueFor(id)` da un tono estable por id.
- Asignación:
  - Categorías fijas: base azul, negociables amarillo, no negociables rojo, límites violeta (`category-meta.ts`).
  - Cada espacio y cada persona: tono estable por id (`hueFor`) → inicial en ficha de color en lista/cabecera del espacio, avatar en personas, punto en etiquetas de participantes.
  - Marca: logo con `bg-rainbow-soft`; línea arcoíris de 2 px bajo la cabecera de la app; halo suave en la portada.
  - Neutros con un toque violeta (`--muted`, `--border`, `--secondary`); `--primary` violeta oklch(0.5 0.15 295).
- Avisos (pendiente/enlace caducado) usan `rb-yellow`.
- Sin modo oscuro por ahora (no hay selector de tema; `.dark` de shadcn sin tocar).

## Competencia / mercado (búsqueda web 2026-12-21)

Fuentes mayormente páginas de los propios productos y fichas de tiendas: tomar como orientativo. El buscador usado es de EE. UU.; las tiendas de apps no se revisaron a fondo.

- **EE. UU. / inglés (lo más cercano):**
  - **NeuroRelate** (neurorelate.app): herramienta para escribir acuerdos (límites, horarios, qué hacer en momentos difíciles) como documento vivo que se actualiza; guías para poliamor y parejas neurodivergentes; también para terapeutas; plan gratis. **Competidor más directo.**
  - **PolyLife** (polylife.co): citas + gestión de pareja(s): constelaciones, calendario compartido con conflictos, acuerdos co-escritos, check-ins de seguridad. (Existió "The Poly Life", app de 2014 con calendario/chat.)
  - **Blend** (tryblend.app): app de citas ENM; su web dice que permite redactar acuerdos compartidos, firmados y que evolucionan (no confirmado en su página de soporte).
  - **Relationship Menu** (App Store, solo iOS, gratis): crear acuerdos de relación propios, «sin expectativas tradicionales». Encontrada el 2026-12-29.
  - Revisión 2026-12-29: **NeuroRelate** (neurorelate.app) ya no responde; la última copia en Wayback Machine (2026-05-17) dice «Relationship Agreements for Polyamory & ENM… Built for polyamorous, ENM, and neurodivergent relationships. Therapists… Free to start». No es NeuroRelate Ltd (neurorelate.co.uk), una organización sin fines de lucro del Reino Unido sobre neurodiversidad que sale primero en Google. **PolyLife** sigue en línea en polylife.co («poly-first dating app and relationship OS»: compatibilidad, parejas, calendario compartido y acuerdos), sin ficha de tienda encontrada; thepolylife.com (la app de iPhone de 2014: calendario, chat, tareas, estado de la relación, acuerdos «rules or boundaries», mapas) es un dominio en venta. **Blend** tiene app Android (cobra por Google Play) y el usuario pudo instalarla. Ninguna aparece buscando en Google Play desde Venezuela.
  - **Nymph**: citas; acuerdos/límites en el perfil. **#Open**: comunidad/citas ENM, sin función de acuerdos confirmada. "Relationship Menu" (iOS): sin detalle.
  - Apps de pareja genéricas (Cupla, Avocado, Taskbuddy, apps de preguntas): calendario, tareas, conversación; no gestionan acuerdos.
- **Europa:** no se encontró app dedicada.
  - Plantillas legales de "relationship contract" (Genie AI para Alemania e Inglaterra/Gales): documentos estáticos, foco legal.
  - España: **Gorkarekin** "Mapa de Acuerdos Conscientes" (test web con deslizadores sí/no para negociar límites; monogamia, abiertas, poliamor, anarquía relacional). Psicólogos recomiendan registro escrito + revisiones periódicas.
- **Latinoamérica / Venezuela:** no se encontró app dedicada a acuerdos.
  - Contenido en español: artículos y cursos (p. ej. Gotitas de Poliamor), apps de pareja de preguntas o tareas.
  - Venezuela: nada específico.
  - Brasil: cultura de los "combinados"; parejas usan "contratos" en documentos y los revisan cuando algo falla → necesidad real sin herramienta.
- **Profesional:** "working agreements" de equipo = plantillas (Confluence/Atlassian Team Playbook, ClickUp Docs, Backlog). Sin flujo de negociación ni historial de cambios.

**Hueco que puede ocupar PolyAgreement:**
- En español (y es/en), sin estar atado a una app de citas.
- Espacios con N personas, no solo parejas; participantes por acuerdo; 4 categorías claras.
- Negociación con aceptación de todas las partes + historial "Negociados" (no se vio en ningún competidor).
- Mismo modelo para acuerdos profesionales; PDF exportable.

Pendiente: probar a mano NeuroRelate, PolyLife y Blend (funciones reales, precios, idiomas, privacidad).

## Backlog pedido el 2026-12-21 (investigación inicial)

Orden sugerido (de menos a más dependencias): globos informativos → notificaciones → peticiones de negociación + "Negociados" → recordatorios → correo con Sender → PDF → agente IA.

### 1. Globos informativos por categoría
- Icono (i) junto al nombre de cada categoría → texto corto: qué es + ejemplo. es/en en diccionarios.
- En móvil no hay hover: usar Popover (abre con toque) de Base UI, no solo Tooltip.

### 2. Notificaciones (seguir `guides/notification-rules.md`)
- Tabla `notifications` (user_id, type, space_id, agreement_id, actor_id, read_at, created_at) + RLS (cada uno ve las suyas). Crear desde triggers/funciones en la BD, nunca desde el cliente.
- Eventos: te añaden a un espacio; te añaden a un acuerdo; nota nueva en un acuerdo donde participas; petición de negociación; respuesta/aceptación; recordatorio vencido.
- No avisar al propio autor de la acción; sin duplicados; marcar leída al abrir el recurso. Campana con contador en la cabecera.

### 3. Peticiones de negociación + sección "Negociados"
- Un negociable se puede renegociar: alguien propone un texto nuevo (título/detalle) + motivo.
- Tablas: `negotiation_requests` (agreement_id, proposer_id, proposed_title, proposed_description, reason, status pending/accepted/rejected/withdrawn) y `negotiation_votes` (request_id, user_id, decision, comment).
- Partes = autor + participantes del acuerdo. Cuando todas aceptan → función `security definer` en una transacción: actualiza el acuerdo y guarda en `negotiation_log` (snapshot viejo y nuevo, fecha, quiénes aceptaron).
- Nueva sección/página "Negociados": historial comparativo viejo vs nuevo (diff por palabras).
- Decidir mañana: ¿solo negociables o también otras categorías?; ¿un rechazo cierra la petición?; ¿caduca?

### 4. Recordatorios
- Tabla `reminders` (user_id, agreement_id?, remind_at, message, sent_at).
- Entrega: notificación en la app (fácil) y correo (necesita 5).
- Programador gratis: `pg_cron` en Supabase (incluido en Free) cada X minutos → marca vencidos y crea notificación; para correo, `pg_net` → Edge Function. Vercel Cron en Hobby solo corre 1 vez al día: no sirve para horas concretas.

### 5. Correo con Sender (sender.net)
- Plan Free: API + SMTP, ~15.000 correos/mes (compartido con marketing), SPF/DKIM. Según Sender; verificar límites actuales.
- Dos usos: (a) SMTP propio en Supabase Auth → sube el límite de correos de auth (de ~2/h a ~30/h por defecto, ajustable); (b) correos de la app (notificaciones, recordatorios) vía API desde servidor/Edge Function.
- Requiere un dominio propio verificado (SPF/DKIM). `*.vercel.app` no sirve como remitente. Confirmar con el usuario si tiene dominio y que "sender" = sender.net.
- La guía `guides/email-setup-guide.md` usa Resend: mismo patrón, otro proveedor.

### 6. PDF del espacio
- Opción ligera para Vercel: `@react-pdf/renderer` en un Route Handler (sin Chromium; Puppeteer/@sparticuz/chromium es pesado y falla a menudo en Vercel).
- Esqueleto propio y determinista: portada (espacio, fecha, personas) → 4 categorías con sus acuerdos, participantes, notas compartidas (nunca privadas) → historial de negociados. Colores de la paleta. Fuentes con acentos (registrar TTF).
- El agente IA podría añadir un resumen opcional, pero el PDF no debe depender de él.

### 7. Agente IA gratis (revisión de contenido)
- Qué hace: ortografía, sugerencias de redacción, detectar acuerdos duplicados o que se contradicen (dentro de una categoría y entre categorías).
- **Privacidad (clave: son acuerdos de pareja):** evitar proveedores que entrenan con lo enviado. Gemini free tier usa los prompts para mejorar productos (fuera de UE/UK/CH). OpenRouter `:free` depende del host (algunos entrenan). Groq: según fuentes, no entrena por defecto (logs ~30 días por abuso). Verificar términos oficiales antes de elegir.
- Propuesta en dos capas:
  - Duplicados/similitud SIN proveedor externo: embeddings `gte-small` integrados en Supabase Edge Functions (`new Supabase.ai.Session('gte-small')`) + `pgvector`; similitud coseno > umbral → "posible duplicado". El texto no sale de Supabase.
  - Ortografía/sugerencias/contradicciones: LLM con free tier (candidato Groq) llamado desde servidor con key en variable de entorno (nunca `NEXT_PUBLIC_`).
- Control de gasto: solo bajo demanda (botón "Revisar espacio"), resultado guardado en BD (no repetir si nada cambió: hash del contenido), cuota diaria por usuario, enviar solo títulos/detalles (sin nombres ni correos), aviso de consentimiento antes del primer uso.
- Fuentes consultadas (2026-12-21): comparativas de free tiers (openrouter.ai/blog, aireiter.com, metarix.io), docs Supabase AI models / gte-small, artículos react-pdf vs Puppeteer, sender.net/features/smtp, supabase.com/docs/guides/auth/auth-smtp. Las cifras de límites varían entre fuentes: confirmar en consolas oficiales.

## Seguridad / privacidad

- ~~`add_space_member` permitía al owner saber si un email está registrado.~~ Resuelto (2026-12-23) con invitaciones: la respuesta por email es siempre la misma y la función se eliminó.
- Supabase Auth en producción tiene *Confirm email* desactivado (2026-12-23: 0 correos de confirmación enviados, cuentas confirmadas al registrarse). Por eso una invitación por email se ata a la cuenta que ya tenía ese correo al invitar (`invitee_id`), nunca al correo en el momento de leerla. Activar la confirmación necesita SMTP propio (Resend ya está verificado para recordatorios).
- Los miembros de un espacio ven nombre y email de los demás miembros (policy `profiles_select_self_or_shared`).
- Solo se usa la publishable key; no hay service role en la app.

- Personas por acuerdo (`agreement_participants`): solo en negociables, no negociables y límites (trigger rechaza `base`). El autor está implícito (sin fila). FK compuesta `(space_id, user_id)` → `space_members`: debe ser miembro, y al salir del espacio se borra solo. Todo el espacio ve quién participa; añade/quita el autor o el creador del espacio (`can_manage_agreement`); cada participante puede salirse.
- Notas (`agreement_notes`): leer/escribir si `is_agreement_involved` (acuerdo base → todo el espacio; si no → autor o participante). Privadas (`is_private`) solo su autor. `space_id` lo copia un trigger desde el acuerdo (nunca del cliente). Borrar: autor, o creador del espacio si la nota es compartida y la puede ver. Al borrar un acuerdo se borran participantes y notas (cascade).

- Cambio de correo: con "Confirm email" desactivado, Supabase aplica el cambio sin verificar que el nuevo correo es de la persona. Por eso se pide contraseña actual y el correo dos veces. Si la app se abre a más gente: reactivar "Confirm email" y "Secure email change".

- Enlaces de correo (2026-12-24): las plantillas de Supabase apuntan a `/confirm?token_hash=…&type=…&redirect_to={{ .RedirectTo }}` (archivos en `supabase/email-templates/`). La página pide pulsar un botón antes de `verifyOtp`: vale en cualquier navegador y los filtros de correo no gastan el enlace. `/auth/callback` sigue para enlaces con `code` (plantillas por defecto). *Secure email change* desactivado = solo confirma el correo nuevo. `{{ .RedirectTo }}` no debe llevar «&» (nuestros `next` no lo llevan).
- `/reset-password` confía en el claim `amr` del JWT (firmado) para saber que la sesión salió de un enlace de correo; no en cookies propias, que el navegador podría falsificar.
- El correo integrado de Supabase manda muy pocos mensajes por hora: para más volumen, SMTP propio (p. ej. Resend, ver `guides/email-setup-guide.md`).

## Límites del plan gratuito

- Vercel Hobby: solo uso no comercial.
- Supabase Free: el proyecto se pausa tras ~1 semana sin actividad; máx. 2 proyectos activos; 500 MB.
- Supabase Free (proyectos creados después del 2026-06-03): con el proveedor de correo de Supabase no se pueden usar plantillas propias de Auth; hace falta SMTP propio. Fuente: https://supabase.com/changelog/46599-changes-to-email-template-customisation-on-free-tier


## IA: proveedor (decisión 2026-12-22)

- **Groq** se mantiene. Desde Venezuela (ISP y VPN) Groq responde 403 "Access denied. Please check your network settings." a todo, incluso al panel; la app llama desde Vercel (iad1, EE. UU.), así que en producción debería funcionar. El panel solo hace falta para ver uso/límites, rotar la key o activar Zero Data Retention: nada cotidiano.
- Alternativa evaluada: **OpenRouter** (el usuario sí puede entrar). API compatible OpenAI → cambio pequeño (URL, key, modelo). 14 modelos `:free` (2026-12-22, `GET /api/v1/models`), p. ej. `z-ai/glm-5.3:free`, `google/gemma-4-31b-it:free`, `prime-intellect/intellect-4:free`. Límites free: 50 peticiones/día por cuenta (1.000 con 10 $ de créditos), 20/min, las fallidas cuentan. Privacidad: cada modelo gratuito lo sirve otro proveedor con su política (Gemma vía Google AI Studio free → Google usa datos); la API pública no expone la política por endpoint. Si se migra: enviar `provider: { data_collection: "deny" }` y bajar el tope global de 200 a 40/día; si ningún modelo gratis lo cumple, decidir con el usuario.

## PostgREST: embeds ambiguos (aprendido 2026-12-23)

- Una tabla cuya **PK incluye** las columnas de FK hacia dos tablas se lee como muchos-a-muchos entre ellas. Si ya había FK directa, el embed `tabla(...)` falla con `PGRST201`.
- Pasó con `member_bonds` → `spaces ↔ space_members`. Solución: hint `space_members!space_members_space_id_fkey`.
- Antes de cada push con tablas nuevas: probar **todas** las consultas con embeds del DAL con la clave publicable (42501 = se resuelve bien; PGRST201/PGRST200 = roto). Hay un script de prueba que extrae los `.select(...)` de `dal.ts`.


## Enlaces entre acuerdos (investigación 2026-12-23)

- Límite = sobre uno mismo (qué hago o tolero); regla = intenta controlar a otra persona; acuerdo = mutuo y negociado. En ENM, «límite» a menudo nombra en realidad un acuerdo. Fuentes: Simply Psychology «Boundaries vs Rules»; Psychology Today, nueva poliamoria «agreements, not rules»; Multiamory ep. 227; Feeld «Setting agreements and boundaries».
- Los valores dan forma a los límites, no al revés; poner un límite afirma un valor propio. Fuentes: Psychology Today «The Limits of Boundaries»; psychotherapy.net (F. Diane Barth); APA; Wikipedia «Personal boundaries».
- Límite duro = no negociable; límite blando = negociable o con condiciones. Fuentes: Wikipedia «Limits (BDSM)»; The Conversation (relationship boundaries).
- Los no negociables pueden cambiar con el tiempo (Simply Psychology «Non-negotiables in relationships»); el acuerdo de una pareja puede volverse parte de los límites propios.
- Reddit: no se encontró contenido útil (solo una pregunta). Las páginas de yvex.de no son fiables (auto-generadas).
- Conclusión aplicada: principios → límites y no negociables («nace de»); no negociables → límites; límites y no negociables condicionan negociables. Sugerencias de enlaces por IA: hechas el 2026-12-25 dentro de la revisión (ver PROGRESS); los enlaces existentes no se envían a Groq.

## Tipos de Supabase (2026-12-26)

- `src/lib/supabase/database.types.ts` sale de la CLI oficial; no se edita a mano. Los ajustes van en `src/lib/supabase/types.ts` (`AppDatabase`), que es lo que usan los clientes.
- **Regenerar después de cada migración que cambie tablas, columnas o funciones** (si no, TypeScript no conoce lo nuevo):
  1. Token personal en Supabase → Account → Access Tokens: proyecto PolyAgreement, «Preset · Read-only», caducidad corta. Ponerlo en `.env.local` como `SUPABASE_ACCESS_TOKEN` (nunca en el chat ni en el repo).
  2. `npx supabase@latest gen types typescript --project-id <ref> --schema public > src/lib/supabase/database.types.ts` (el ref sale de `NEXT_PUBLIC_SUPABASE_URL`; la CLI avisa que `--project-id` pasará a `--remote`).
  3. Volver a poner las dos líneas de comentario del principio, correr tsc y revisar si una tabla nueva tiene un trigger que rellena columnas (agregarla a `TriggerFilled`).
  4. Revocar el token y borrar la línea de `.env.local`.
- Sin Docker no sirve `gen types --db-url` (levanta postgres-meta en un contenedor).

## Probar migraciones en local (2026-12-23)

- `C:/Program Files/PostgreSQL/16/bin` trae `initdb`/`pg_ctl`/`postgres`: se puede levantar un clúster temporal en el scratchpad (`initdb -U postgres --auth=trust`, `pg_ctl -o "-p 54329" start`) y aplicar **todas** las migraciones sin tocar producción.
- Stubs mínimos de Supabase: roles `anon`/`authenticated`/`service_role`; `auth.users` + `auth.uid()` leyendo `current_setting('request.jwt.claim.sub', true)`; `cron.schedule`, `net.http_post`, `vault.decrypted_secrets`; quitar las líneas `create extension`.
- Simular usuarios: `reset role; select set_config('request.jwt.claim.sub', '<uuid>', false); set role authenticated;`.
- Ojo: `external_people` y otras tablas tienen insert por columnas (no se puede fijar `id`). Al quitar a alguien de un acuerdo o del espacio se borran sus avisos de ese acuerdo/espacio: no confundirlo con un aviso que no llegó.
- `pg_ctl start` deja el proceso enganchado a la tubería de la herramienta: lanzarlo y comprobar con `psql`; pararlo con `pg_ctl -m fast stop` y borrar la carpeta.

## Plantillas: contraste con fuentes (2026-12-24)

Cada plantilla se contrastó con guías prácticas (no son estudios científicos, salvo donde se indica). Resultado: los temas coinciden; se agregaron matices concretos.

- Pareja (pausa en una discusión): Gottman recomienda al menos 20 min para calmarse y retomar en ≤ 24 h — https://www.gottman.com/blog/flooding/ , https://extension.usu.edu/relationships/faq/cooling-hot-heads
- Poliamor (veto): la guía ya cita https://psychologytoday.com/ca/blog/the-polyamorists-next-door/202307/whats-the-hierarchy-in-multiple-partner-relationships ; la plantilla se alineó: nada que afecte a alguien sin que lo sepa y pueda opinar (la jerarquía explícita y conocida puede funcionar).
- Equipo: tiempos de respuesta concretos, horario sin respuestas esperadas, quién decide (DACI) y revisar al entrar gente — https://www.atlassian.com/team-playbook/plays/working-agreements , https://www.atlassian.com/blog/teamwork/team-agreements-examples-and-purpose , https://resources.rework.com/guides/team-productivity/team-working-agreement
- Socios: roles, dedicación, decisiones y desempate, salidas, PI y vesting con asesoría legal — https://startupguide.hbs.edu/people/founding-team/terms-to-include-in-your-founders-agreement , https://gusto.com/resources/glossary/founders-agreement
- Cliente y proveedor: alcance, rondas de cambios, cambios por escrito, calendario que se corre si el feedback se retrasa, pagos y recargos por escrito — https://blog.freelancersunion.org/2013/09/11/8-contract-provisions-every-freelancer-should-know/ , https://www.upwork.com/resources/how-to-make-freelance-contract , https://www.honeybook.com/blog/how-to-write-a-freelance-contract
- Mentoría: metas de quien recibe la mentoría, frecuencia (semanal a mensual), confidencialidad salvo acuerdo de ambas partes, feedback en ambas direcciones — https://www.studentlife.utoronto.ca/wp-content/uploads/Mentoring-Agreement-Template.pdf , https://graduate.asu.edu/graduate-insider/creating-mentoring-agreement
- Compañeros de casa: renta, servicios, limpieza, visitas (aviso y noches), silencio entre semana/fin de semana; no son contratos — https://cdn.vanderbilt.edu/vu-wpfsx/wp-content/uploads/sites/125/2026/01/Sample-Roommate-Agreement_SB.pdf , https://offcampus.ufl.edu/wp-content/uploads/2026/05/OCL-Roommate-Guide-2026-1.pdf
- Coparentalidad: decisiones de salud y escuela en conjunto (si hay resolución judicial, manda), calendario, gastos, normas parecidas, no hablar mal de la otra parte, no usar a hijas/hijos como mensajeros, canal escrito — https://extension.missouri.edu/publications/gh6130 , https://www.justice.gc.ca/eng/fl-df/parent/ppt-ecppp/index.html , https://www.helpguide.org/family/parenting/co-parenting-tips-for-divorced-parents , https://raisingchildren.net.au/grown-ups/family-diversity/co-parenting/co-parenting
- Familia que cuida: repartir según cercanía, tiempo y recursos; quien vive lejos lleva cuentas o trámites; reunión con orden del día; resumen escrito y calendario; descanso (respiro) — https://www.aarp.org/caregiving/life-balance/conflicts-with-siblings/ , https://www.caregiver.org/caregiving-and-sibling-relationships-challenges-and-opportunities
- Colectivo: acuerdos de grupo hechos por el grupo, consenso (no es unanimidad), revisar al entrar gente nueva — https://seedsforchange.org.uk/groupagree , https://www.seedsforchange.org.uk/shortconsensus
- Grupo de estudio: reglas desde la primera sesión, preparar antes, repartir temas, no copiar y seguir las reglas de colaboración del curso — https://www.northwestern.edu/academic-support-learning/documents/sample-study-group-ground-rules.pdf , https://learningcenter.unc.edu/tips-and-tools/group-study , https://www.cmu.edu/student-success/other-resources/fast-facts/group-study.pdf
- Vecindad: hablar en persona primero; mediación comunitaria como paso siguiente; ruido dentro de lo acordado y de las normas locales — https://clark.wa.gov/county-manager/good-neighbor-relations , https://nolo.com/legal-encyclopedia/when-mediation-can-help-solve-neighbor-dispute.html
- Relación abierta, salud sexual y consentimiento: ya cubiertos por las fuentes de la guía (CDC, Conley 2012, APA Div. 44).

## Legal: privacidad y responsable (investigación 2026-12-24, no es asesoría legal)

- Responsable: Raúl Díaz (Venezuela), desarrollador independiente, único responsable. LN General Services solo prestó el subdominio y no tiene relación con la app (pedido del usuario: dejarlo claro). Contacto público: un Gmail solo para la app, no el personal (el repo es público).
- Venezuela: no hay ley general de datos ni autoridad. Aplica el habeas data (Constitución arts. 28 y 60) y la sentencia 1318/2011 de la Sala Constitucional: consentimiento previo, libre, informado, inequívoco y revocable; finalidad; mínimo necesario; seguridad; conservar solo lo necesario. Habeas data: la persona primero pide al responsable y puede ir a juicio si no hay respuesta en 20 días hábiles. Ley contra Delitos Informáticos arts. 20–22: usar o divulgar datos sin consentimiento es delito. Fuentes: espaciopublico.ong (sentencia 1318), iapp.org, accesoalajusticia.org.
- RGPD: zona gris. Español no cuenta como «dirigirse» a la UE (es el idioma de Venezuela); inglés es dudoso; analíticas sin cookies ni perfiles no son «monitorizar». Igual conviene escribir la política con el estándar del art. 13. Si aplicara, habría que nombrar representante en la UE (art. 27): la excepción no encaja con datos de vida sexual/salud. Datos sensibles (art. 9): consentimiento explícito (casilla clara). Personas externas: pedir alias y nada de salud o detalles íntimos; dar una vía para pedir el borrado. Fuente: EDPB Guidelines 3/2018 y 05/2020.
- Latinoamérica: México (ley de 2025: consentimiento expreso para sensibles y, en el aviso, identidad y domicilio del responsable), Colombia (autorización explícita; en 2026 un tribunal confirmó que empresas extranjeras deben cumplir), Argentina, Brasil (LGPD: consentimiento «específico y destacado»). Núcleo común: responsable y contacto, datos (marcar los sensibles y que son opcionales), finalidades, proveedores y países, conservación, derechos, cambios. Duda para un abogado: si basta un correo o hace falta domicilio.
- Edad: solo 18+ (contenido sobre vida sexual). Casilla «Tengo 18 años o más» en el registro y cláusula en los términos; sin pedir documentos.
- Desligar a LN: un aviso en la web identifica al responsable y hace poco razonable pensar que la empresa está detrás, pero no obliga a terceros ni frena reclamos al titular del dominio (reglas de ICANN: el titular responde salvo que identifique a quien usa el dominio en 7 días). Lo más fuerte: una **autorización escrita de uso del subdominio** firmada por ambos (alcance, sin relación laboral ni sociedad, la empresa no accede a los datos, Raúl único responsable e indemnidad, datos de contacto que la empresa puede dar, revocable con plazo de migración, sin uso de la marca). Que la revise un abogado venezolano. Separación total gratis: mudar la app a una dirección propia.
- Términos: gratis y «tal cual»; responsabilidad limitada «en la medida que la ley permita»; no es asesoría legal, terapia ni consejo médico; cada persona es dueña y responsable de lo que escribe y de tener permiso para mencionar a otras; la IA puede equivocarse; borrado de cuenta; suspensión; cambios; ley venezolana sin quitar protecciones del país de cada persona.
- Proveedores reales (para la política): Supabase en EE. UU. (us-east-2), Resend en EE. UU. (us-east-1), Vercel (hosting y analíticas sin cookies), Groq (solo cuando alguien pide la revisión con IA), Google (inicio de sesión: nombre, correo, foto). Cookies: sesión de Supabase e idioma (`NEXT_LOCALE`).
- Google (publicar): homepage, privacidad y términos son obligatorios para apps externas en producción; sin logo no hace falta verificación, pero la pantalla de Google mostrará el dominio de Supabase. La verificación de marca exigiría verificar lngeneralservices.com (DNS de la empresa), lo que ataría la app a LN: no hacerla por ahora. Si «Publish app» sigue gris con todo lleno, abrir caso de soporte.
- Dominio propio: .com en Cloudflare Registrar ≈ 11,17 USD/año (sin margen, renueva al mismo precio). Gratis: pedir un nombre en eu.org (legítimo y en la Public Suffix List, pero la aprobación tarda de meses a más de un año). Evitar Freenom y us.kg. Al mudarse: dominio en Vercel, Site URL y Redirect URLs en Supabase, dominio de envío en Resend, dominio autorizado y enlaces en Google.
- Decisión del usuario (2026-12-24): en lo legal quedarse en lo básico (términos de uso y datos, en lenguaje claro) y ser muy cautelosos con temas legales complejos; nada de cláusulas u obligaciones nuevas sin preguntar, y recomendar abogado cuando haga falta.

## Estudios académicos revisados (2026-12-24)

- El usuario pasó 9 estudios sobre acuerdos (lista hecha por otra IA). Los 9 existen, pero solo 3 citas estaban bien: Séguin 2017 salió en *Sexualities* (no *J. Sex Research*); Rodrigues 2024, Lee & O'Sullivan 2019 y Gusakova 2021 son de *Archives of Sexual Behavior* («PMC» es el repositorio); al título de Lee le faltaba «Walk the Line:»; el de García-Selva 2025 termina en «…PSYCONES Questionnaire»; Lumineau & Fréchet es de 2008 (actas de la Academy of Management), no de 2016 ni de ResearchGate. **Lección: verificar siempre las citas que trae una IA.**
- Usados en 3 tarjetas nuevas de la Guía (cifras comprobadas contra el resumen publicado o el texto completo):
  - «La monogamia también se acuerda»: Warren, Harvey & Agnew 2012 (PubMed 21191869: 434 parejas heterosexuales jóvenes con mayor riesgo de ITS; 52 % coincidía en tener acuerdo explícito de monogamia; concordancia «slight to fair»; 71 % de esas lo mantuvo). Lee & O'Sullivan 2019 (texto completo PMC6669241: recomiendan explorar qué significa la monogamia para cada pareja y quitar el estigma a la atracción por otras personas).
  - «Expectativas no dichas» (profesional): Topa et al. 2022 (revisión de 8 revisiones; incumplimiento percibido = percepción subjetiva; violación = reacción emocional; efectos mayores en confianza, satisfacción y compromiso que en conductas; conclusiones «tentative»). García-Selva et al. 2025 (resumen: 1764 trabajadores en España; dimensiones: promesas de la empresa, promesas del empleado, violación, justicia y confianza).
  - «Cuando un acuerdo se rompe»: Gusakova et al. 2021 (texto completo: 395 parejas de hombres, área de San Francisco; 44,3 % con al menos un miembro que rompió el acuerdo sexual). Rodrigues 2024 (revisión narrativa; el dato de «mentir u ocultar» es de Cohen 2016, citado ahí). Wosick-Correa 2010 (solo resumen: 343 encuestas y 12 entrevistas en EE. UU.; «cheating» no aplica; «agentic fidelity»).
- No usados: Lumineau & Fréchet 2008 (solo un resumen de 3 frases, de base de datos). Séguin 2017 (3463 personas en Canadá, sin diferencias en calidad ni equidad entre monógamas, abiertas y poliamorosas): usado el 2026-12-26 en «¿Funcionan igual de bien?».
- No citar: el resumen de Lee & O'Sullivan dice que el compromiso predice más esfuerzos de mejora, y los resultados dicen lo contrario; Gusakova se contradice sobre si a las parejas monógamas les cuesta más contar una ruptura. El 16 % de Warren (condón si hay sexo fuera) sale del manuscrito, no del resumen publicado.
- Hecho el 2026-12-26: Warren en «Cómo escribir un buen acuerdo» y «Salud sexual», Séguin en «¿Funcionan igual de bien?», y acuerdos nuevos en plantillas (exclusividad y atracción en «Pareja»; «si rompemos un acuerdo, lo contamos pronto» en abierta y poliamor; «decimos lo que esperamos» en las profesionales).
- Para leer resúmenes cuando PubMed o la editorial bloquean: Europe PMC (`/europepmc/webservices/rest/search?query=EXT_ID:<pmid>`), OpenAlex (`/works/doi:<doi>`, `abstract_inverted_index`) y Crossref (volumen y páginas).

## Guía: investigación (2026-12-23)

- Criterio: preferir estudios revisados por pares, organismos de salud y guías profesionales; los términos de comunidad (podcasts, manifiestos, blogs) se citan como tales. Lista completa y URLs en `src/content/guide/sources.ts`.
- Cifras usadas y su alcance exacto:
  - Haupert et al. 2017 (PubMed 27096488): 21,9 % y 21,2 % de **personas adultas solteras** de EE. UU. en dos muestras, experiencia **alguna vez en la vida** (no relación actual).
  - Anderson et al. 2025, J Sex Res (doi 10.1080/00224499.2025.2462988): 35 estudios, 24.489 personas, sobre todo países occidentales; sin diferencias significativas en satisfacción relacional ni sexual.
  - Balzarini et al. 2021, Arch Sex Behav 50(4): compersión y celos no son opuestos; 3.530 personas poliamorosas; anticipar compersión se asocia con más satisfacción.
  - Conley et al. 2012, J Sex Med (PubMed 22463058): personas infieles practican menos sexo seguro que personas en no monogamia acordada (correlacional, autoinforme).
  - Hoff et al. 2010 (PMC2906147): 566 parejas de hombres; ~8 % con acuerdos discrepantes. Ojo: **no** es el artículo de Hoff & Beougher (2010, Arch Sex Behav, doi 10.1007/s10508-008-9393-2, cualitativo con 39 parejas).
  - CDC: pruebas de ITS al menos anuales; cada 3–6 meses con varias parejas o anónimas. La URL `cdc.gov/sti/about/which-std-tests-should-i-get.html` da 404; usar `cdc.gov/sti/testing/index.html`.
  - Gottman: reunión semanal de ~1 hora. RADAR (Multiamory): mensual por defecto.
- La APA como institución no tiene postura oficial sobre la no monogamia consensuada; la definición viene de un comité de su División 44 (la guía lo dice así).
- Verificación de URLs: PubMed, PMC, tandfonline, sagepub, Planned Parenthood y GoodTherapy bloquean a los bots (403/captcha); sus títulos se confirmaron por búsqueda. Gottman, Multiamory RADAR, Simply Psychology, Nordgren (2006) y Harvard PON cargan y coinciden.

## Groq desde el equipo local (2026-12-26)

- La API de Groq responde 403 «Access denied. Please check your network settings» desde el equipo de desarrollo (red o región). En Vercel funciona. Las funciones con IA se prueban en producción; en local, con resultados de ejemplo.
