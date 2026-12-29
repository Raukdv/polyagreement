# Pendientes

## Siguiente sesión (acordado 2026-12-23)

- [x] (2026-12-24: aplicada y verificada en solo lectura: security definer, solo `authenticated` y `service_role`, anon sin permiso) **Usuario: ejecutar en Supabase la migración `20270112000000_delete_account.sql` antes del push** del código de «Eliminar mi cuenta».
- [ ] Probar «Eliminar mi cuenta» con una cuenta desechable (local usa la BD de producción): crear cuenta, crear un espacio con otra cuenta de prueba como miembro, borrar y comprobar el traspaso y que la otra cuenta reciba el aviso «Ahora gestionas el espacio…» (migración `20270116000000_space_transferred_notice.sql`, 2026-12-26).
- [x] (2026-12-24: aplicada y verificada en solo lectura: columnas, check, trigger `profiles_stamp_consent`, `handle_new_user` con consentimiento; 3 perfiles sin aceptar todavía) **Usuario: ejecutar en Supabase la migración `20270113000000_consent.sql`** (columnas `consent_version` y `consented_at` en `profiles`, trigger que pone la fecha del servidor, `handle_new_user` guarda el consentimiento del registro). El código funciona antes o después: sin la columna nadie queda bloqueado. Después de aplicarla, las cuentas existentes ven `/consent` una vez.
- [ ] (2026-12-24: textos aprobados; probado en producción con la cuenta principal: `/consent?next=/es/spaces` → aceptar → espacios; 1 perfil con versión 2026-12-24 y fecha del servidor, los otros 2 aceptarán al entrar) **Usuario: revisar los textos legales** `/privacy` y `/terms` (es/en, `src/content/legal/`) y la página `/consent`. Hechos 2026-12-24 (ver PROGRESS). Probar: registro sin marcar la casilla (no deja), registro con la casilla, entrar con una cuenta existente (pide aceptar y luego vuelve), entrar con Google (pide aceptar).
- [x] (2026-12-26: la firma queda como resguardo por si alguien la pide; hoy nadie la pide y la app no se vende ni se presenta a empresas) (2026-12-24: el usuario aprobó el borrador) **Usuario: revisar el borrador de autorización de uso del subdominio** (`Downloads/autorizacion-subdominio-BORRADOR.md`, fuera del repo, no va a la app): completar razón social, RIF, representante y cédula; idealmente que lo revise un abogado venezolano; firmar con LN General Services.
- [ ] (2026-12-26: foto de perfil del Gmail de contacto subida por el usuario) **Usuario: Google y analíticas** (2026-12-24). El botón de Google está detrás de `NEXT_PUBLIC_GOOGLE_SIGNIN=true`: sin esa variable no aparece, así que el push ya es seguro.
  1. [x] (2026-12-24: aplicada y verificada en solo lectura) Ejecutar en Supabase la migración `20270111000000_profile_names_from_provider.sql`.
  2. (2026-12-24: proyecto reutilizado sin facturación, cliente nuevo «PolyAgreement web», permisos openid/email/profile, 3 usuarios de prueba; falta **Publish app**, que pide una URL de política de privacidad) Google Cloud Console (gratis): proyecto nuevo → Google Auth Platform → *Branding* (nombre PolyAgreement, correo de soporte, sin logo para no necesitar verificación) → *Audience*: External y **Publish app** (en «Testing» solo entran usuarios de prueba) → *Clients*: OAuth client «Web application» con orígenes `https://poly.lngeneralservices.com` y `http://localhost:3000`, y redirect URI = la «Callback URL» que muestra Supabase en el proveedor Google (`https://<ref>.supabase.co/auth/v1/callback`).
  3. [x] (2026-12-24: Google activo, `google: true` en `/auth/v1/settings`; Redirect URLs con producción, Vercel viejo y `http://localhost:3000/**`) Supabase → Authentication → Sign In / Providers → Google: activar y pegar Client ID y Client Secret (el secret solo ahí). URL Configuration → Redirect URLs: incluir `https://poly.lngeneralservices.com/auth/callback` (y `http://localhost:3000/auth/callback` para local).
  4. [x] (2026-12-24: push hecho y **Confirm email activado**; verificado `mailer_autoconfirm: false` en `/auth/v1/settings` y el texto nuevo del login en producción. Falta la prueba del usuario: registro con correo nuevo → correo con la plantilla → enlace → espacios; entrar antes de confirmar → aviso y reenvío) (2026-12-24: el código para cuentas solo Google y para login sin confirmar está listo; migración `20270114000000_has_password.sql` aplicada y verificada en solo lectura (security definer, `search_path` vacío, anon sin permiso por SQL y por la API); falta el push y luego el interruptor) **Recomendado: activar *Confirm email*** (el SMTP ya funciona y la plantilla de registro está pegada). Con la confirmación apagada, alguien podría registrar el correo de otra persona con una contraseña; si esa persona entra luego con Google, Supabase une las cuentas y quien la creó conservaría la contraseña.
  5. Vercel → proyecto → Analytics → Enable (Web Analytics).
  6. (2026-12-24: probado en local con una cuenta de prueba: entró a «Mis espacios», Google quedó unido a la cuenta existente, sin cuenta nueva, perfil e idioma intactos. Una cuenta de prueba sale «no elegible» en Google) Probar: entrar con Google desde login y desde un enlace de invitación; cancelar en Google; registro con correo (con *Confirm email* activado llega el correo de confirmación).
  - [x] (2026-12-24: Perfil ofrece «Crear contraseña» tras entrar con Google en los últimos 10 minutos; el cambio de correo pide crearla antes) Quien entra solo con Google no tiene contraseña.
  - Local: `.env.local` tiene `NEXT_PUBLIC_SITE_URL` con la dirección vieja de Vercel; para probar Google en local conviene `http://localhost:3000`.
  7. [x] (2026-12-24: **app publicada «En producción»**, usuarios externos, sin logo, sin verificar la marca a propósito (pediría probar en Search Console la propiedad de lngeneralservices.com); la pantalla de Google muestra el dominio, no el nombre. Branding: página principal, `/en/privacy`, `/en/terms`, dominios lngeneralservices.com y el de Supabase. Pendiente menor: el correo de asistencia es el personal del usuario; para poner el de la app, agregarlo como propietario en IAM y elegirlo entrando con esa cuenta. `/privacy` y `/terms` en producción, verificadas) En *Branding*: página principal `https://poly.lngeneralservices.com`, política `https://poly.lngeneralservices.com/es/privacy`, términos `https://poly.lngeneralservices.com/es/terms`, correo de soporte polyagreement.contacto@gmail.com; luego **Publish app**.
  8. [x] (2026-12-24: variable puesta y redeploy hecho; verificado en producción: botón con logo en login y registro es/en, el clic lleva a la pantalla de Google con el callback de Supabase. Falta que el usuario pruebe con una cuenta que no era de prueba: queda para el 2026-12-25) Cuando la app de Google esté publicada: Vercel → Settings → Environment Variables → `NEXT_PUBLIC_GOOGLE_SIGNIN=true` (Production) y **redeploy** (la variable se fija al compilar).
- [x] (2026-12-24: aplicada y verificada en solo lectura) **Usuario:** ejecutar en Supabase la migración `20270110000000_bond_combinations.sql` (vínculos: hasta 4 tipos, sin íntimo + parentesco) **antes del push** del código que permite 4 tipos.
- [x] (hecho 2026-12-24: públicas y de la app; ver PROGRESS) **Empezar por la revisión visual en móvil** (ver «Revisión visual en móvil» en «Opciones para la siguiente tanda»): todas las páginas a 360/390/430 px (Edge headless con emulación móvil sí baja a 360), desbordes horizontales, cabecera, tarjetas, formularios, globos y tutoriales; seguir `guides/design-ui-rules.md`. Las páginas de la app piden sesión: acordar con el usuario cómo probarlas (que pruebe en su móvil y mande capturas, o una cuenta de prueba que él cree; nunca pedir ni guardar su contraseña). Decidido 2026-12-24: cuenta de prueba que crea el usuario; inicia sesión él mismo en un Edge con ventana que abro yo (perfil en el scratchpad), y yo lo manejo por CDP.
- [x] (2026-12-24, hecho) **Matiz de alcance (pedido del usuario 2026-12-24, después de las plantillas):** la estructura visual, el vocabulario y los ejemplos se inclinan mucho a relaciones (no monogamias éticas, monogamia). Dejar claro, de forma sutil, que PolyAgreement también sirve para acuerdos profesionales y otros marcos (equipos, socios, clientes, colectivos, vecindad…): portada, ejemplos, textos de categorías, guía, tutoriales, mapa de portada.
- [ ] (2026-12-24: push hecho, plantillas pegadas según el usuario; página `/confirm` verificada en producción con token falso. El usuario probó el cambio de correo: funciona, pero el correo llegó con la plantilla por defecto de Supabase en inglés, porque en Free el proveedor de correo de Supabase no admite plantillas propias → hace falta **SMTP propio con Resend** (Authentication → Emails → SMTP Settings: `smtp.resend.com`, puerto 465, usuario `resend`, contraseña = una API key de Resend que se escribe solo en Supabase, remitente del dominio verificado — es el subdominio `poly.…`, p. ej. `noreply@poly.…` —, nombre PolyAgreement; 2026-12-24 17:54 UTC: **SMTP funcionando** (llegó el cambio de correo con el diseño, desde `noreply@poly.…`; antes no llegaba porque se probó con el correo viejo de la cuenta). Pendiente: *Secure email change* sigue activado (se crearon los dos tokens, actual y nuevo) → desactivarlo; comparte la cuota de 100/día con los recordatorios). Después pegar otra vez las tres plantillas (ahora con el diseño de la app; se regeneran con `python supabase/email-templates/build.py`), *Secure email change* desactivado y *Site URL* sin «/», y probar con un correo real.) **Usuario, en Supabase:** (1) Authentication → Email Templates: pegar `supabase/email-templates/change-email.html` en «Change email address» y `reset-password.html` en «Reset password», con sus asuntos (en el comentario de cada archivo); `confirm-signup.html` cuando se active *Confirm email*. (2) Desactivar *Secure email change* (Email provider) para que solo confirme el correo nuevo. (3) Comprobar que *Site URL* no termine en «/». Después: probar cambio de correo y recuperar contraseña abriendo el enlace en otro navegador. (Código hecho 2026-12-24: página `/[lang]/confirm`.)
- [ ] (Cubierto por las plantillas bilingües de `supabase/email-templates/`, falta pegarlas) Revisar las plantillas de los correos de Supabase Auth (confirmar cuenta, recuperar contraseña, cambio de correo) en el panel: que estén en español neutro como la app (decisión 2026-12-24).
- [x] (probado por el usuario, funciona, 2026-12-26) Pendiente de la revisión móvil: pantallas de dos personas (propuestas y votos, vínculos entre miembros, invitación aceptada) y un espacio grande (muchas personas en el mapa red/tarjetas). Solo si hace falta: segunda cuenta de prueba e invitar a la cuenta principal del usuario. Al acabar, el usuario puede borrar la cuenta y el espacio de prueba.

## Próxima tanda: revisión de PolyAgreement (lista del usuario, 2026-12-23)

Lo nuevo en lo que vamos a trabajar. Redacción aclarada; el orden no es prioridad.

**Hecho**
- [x] «Acuerdos base» → «Principios» (valores base/generales del espacio).

**A. Principios y valores**
- [~] (hecho, migración aplicada; pendiente de prueba) **Etiquetas de valores en Principios:** poder marcar cada principio con uno o más valores (p. ej. honestidad, libertad, cuidado) para agruparlos y filtrarlos.
- [~] (hecho, migración aplicada; pendiente de prueba) **Comparar valores entre personas (con el asistente de IA):** que la IA muestre en qué valores coinciden las personas del espacio y en cuáles difieren, para conversarlo.

**B. Vínculos y mapa de relaciones**
- [~] (hecho, migración aplicada; pendiente de prueba) **Tipos de relación del espacio como etiquetas** (catálogo de 37 por tipo de espacio + 3 propias; base para los tipos de vínculo entre personas).
- [~] (hecho, migración aplicada y verificada; pendiente de prueba) **Tipo de vínculo entre miembros del espacio:** catálogo de 40 tipos neutros, hasta 4 por vínculo (desde 2026-12-24; sin combinar íntimo con parentesco) + nombre propio; en el panel Personas.
- [~] (hecho, migración aplicada y verificada; pendiente de prueba) **Vínculos externos:** añadir personas que no tienen cuenta ni están en el espacio, con **nombre y tipo de relación**, para tenerlas en cuenta en los acuerdos y en el mapa.
- [x] **Tipos de vínculo como etiquetas:** cubierto por el catálogo de vínculos (40, hasta 4 por vínculo; lo propio va en «nombre del vínculo» y «cómo le llamas»). Los vínculos con personas externas usan el mismo catálogo. Decidido 2026-12-23: **no hay vínculos entre dos externas**; una persona externa es solo una etiqueta (nombre + tipo de vínculo) que anota el miembro que sí usa la app, como minuta y control (NOTES.md → «Personas externas»).
- [x] (hecho con dos vistas, «Red» y «Tarjetas»; visto en producción, al usuario le gusta, 2026-12-23) **Mapa de relaciones (prueba de UI/UX):** ver el espacio como un diagrama de red (no como árbol genealógico): personas y vínculos externos como nodos, y el tipo de vínculo en las conexiones.
  - Privacidad: los vínculos externos son terceros sin cuenta → guardar lo mínimo (nombre o alias), decidir quién los ve y permitir borrarlos.

**C. Relación entre acuerdos**
- [~] (hecho; migración aplicada y verificada 2026-12-23; pendiente de prueba) **Enlazar acuerdos:** cualquier acuerdo con cualquiera del espacio, con «nace de / da origen a», «condiciona a / condicionado por» o «relacionado con»; se ve desde ambos lados; crea o quita quien gestiona alguno de los dos (principios: todo el espacio). Diagrama en `/spaces/[id]/links` (React Flow + dagre).
  - Idea para después: que la IA sugiera enlaces → anotada en «Opciones para la siguiente tanda».

**D. Visibilidad y avisos**
- [~] (hecho; migración `20270106000000_agreement_visibility.sql` aplicada y verificada 2026-12-23; pendiente de prueba) **Dejar claro quién ve qué:** en cada acuerdo y en sus notas, mostrar quién puede verlos (todo el espacio, solo las personas involucradas…) y revisar si las reglas actuales son las correctas. → Opción «Solo personas involucradas» por acuerdo; el creador del espacio no la ve si no está; en restringidos solo el autor añade personas.
- [~] (hecho, misma migración, verificada; pendiente de prueba) **Revisar todos los avisos de interacción:** que se avise bien cuando alguien acepta o rechaza una propuesta, se sale de un acuerdo, o edita, comenta o cambia algo que creó otra persona (que el autor se entere).

**F. UX de espacios (pedido del usuario, 2026-12-23)**
- [~] (hecho: rejilla + página por pasos `/spaces/new`; pendiente de prueba) **Mejorar la lista de espacios y el formulario «Nuevo espacio»:** hoy es incómodo registrar un espacio. La lista ocupa una columna estrecha con mucho vacío y el formulario lateral es muy largo (todas las etiquetas de tipo de relación desplegadas). Ideas: crear el espacio en un diálogo o una página propia por pasos (nombre y tipo → etiquetas → descripción), etiquetas plegadas tras un botón o con búsqueda, y tarjetas de espacio en rejilla. De momento puede quedarse así.

- [~] (hecho: página `/spaces/[id]/people` + resumen en el espacio; pendiente de prueba) **Mejorar la sección Personas** (columna estrecha e incómoda).

**E. Contenido de ayuda**
- [~] (hecho: página pública `/guide`; pendiente de revisión del contenido por el usuario) **Sección de consejos (tips):** información básica sobre límites y negociables, y sobre cómo funcionan las relaciones no monógamas éticas (ENM) y los acuerdos profesionales.

## Ideas nuevas (propuestas 2026-12-26; el usuario eligió empezar por la 1)

- [x] **PDF al día** (2026-12-26, a pedido del usuario): estado de cada acuerdo con quién confirmó y quién falta, valores y posturas en los principios, resumen por estado. Sin migración. **Desplegado (2026-12-26, `874971e`)**; en producción hay 4 acuerdos aceptados, 1 principio con valores y 1 postura. Falta que el usuario descargue uno real.
- [x] **Página del espacio más ordenada** (2026-12-26, a pedido del usuario): tarjetas de categoría con un solo enlace, títulos en 2 líneas, «+ Nuevo acuerdo» y aviso «N por confirmar»; herramientas compactas; recordatorio plegado; títulos de sección. Sin migración. **Desplegado (2026-12-26, `0b349e5`)**. Falta que el usuario lo vea con su cuenta.

1. [x] **«Pendiente para ti»**: panel al entrar con los acuerdos que esperan mi «Estoy de acuerdo», las propuestas que esperan mi voto y las notas nuevas. Sin migración. **Desplegado (2026-12-26, `e149d7a`)**. En producción nadie tiene pendientes hoy (4 acuerdos con 2+ personas, todos confirmados; 0 propuestas abiertas; 0 notas sin leer), así que el panel no se ve. Falta prueba del usuario con dos cuentas: editar un acuerdo compartido, agregar una nota o proponer un cambio con A y entrar con B en `/spaces`.
2. [x] **Búsqueda y filtros en el espacio**: por texto, persona, estado (Propuesto / Aceptado) o valor. Sin migración. **Desplegado (2026-12-26, `62a3b05`)**: en la página del espacio, filtros en la URL. Falta que el usuario lo pruebe con su cuenta.
3. [x] **Fecha de revisión y acuerdos de prueba** — hecho y desplegado 2026-12-26 (`7cffb8a`); migración verificada en producción. La tarea diaria corre por primera vez el 2026-12-27 a las 13:00 UTC.
4. [x] **Preparar la conversación con IA** — hecho y desplegado 2026-12-26 (`9a45ff6`; Privacidad y Términos publicados); falta que el usuario pruebe la calidad de las preguntas en producción (Groq bloquea el equipo local).
5. [x] **Revisión guiada del espacio** («Repaso de acuerdos») — hecho y desplegado 2026-12-26 (`a0f49a9`); migración verificada y línea de la Privacidad publicada. Falta prueba del usuario con dos cuentas.
6. [x] **Descargar mis datos** (hecho 2026-12-26, ver PROGRESS; sin commit): JSON desde el Perfil con lo que escribió la persona, sin datos de otras. Privacidad aprobada. Falta: probar en producción la descarga con una cuenta real.
7. [x] **App instalable (PWA)** (hecho 2026-12-28, ver PROGRESS): manifest, íconos (192, 512, maskable), color de barra según el tema, service worker que solo muestra `/offline.html` sin conexión (no guarda páginas ni datos). Falta: deploy y probar «Instalar app» en el teléfono.
8. [x] **Modo oscuro** (hecho 2026-12-28, ver PROGRESS; en producción, probado por el usuario): claro / oscuro / según el sistema, botón arriba y selector en Perfil, paleta arcoíris invertida.
9. [x] **Foto de perfil** (pedido del usuario 2026-12-26). Tres opciones, combinables; las tres hechas:
   - ✅ **Avatares de animalitos hechos** (2026-12-26, migración `20270120000000_profile_avatar.sql`; ver PROGRESS).
   - **Íconos predefinidos: animalitos** (pedido del usuario 2026-12-26), con el mismo esquema de dibujo que el ícono de la app: cuadrado redondeado con fondo pastel de la paleta arcoíris y el dibujo en línea negra estilo Lucide (el ícono de la app es el `handshake` de Lucide, trazo 2, puntas redondeadas). Lucide instalado trae 13 animales: gato, perro, pájaro, pez, conejo, ardilla, tortuga, caracol, rata, insecto, gusano, camarón, panda (+ pájaro de origami). Combinados con 7 tonos de la paleta. Sin almacenamiento ni cambios en la Privacidad; se guarda solo la clave elegida (por ejemplo `cat:teal`) en el perfil (migración pequeña).
   - ✅ **Foto de Google** (hecho 2026-12-28, ver PROGRESS): copia pequeña en el bucket `avatars`. Migración aplicada y verificada; Privacidad aprobada; en producción, probado por el usuario con su cuenta de Google (2026-12-28).
   - ✅ **Subir una foto** (hecho 2026-12-28, ver PROGRESS): editor para mover y acercar, el navegador guarda un cuadrado de 256×256 WebP en el bucket `avatars` (sin migración). Textos de Privacidad y Términos aprobados. Falta: deploy y probar en producción con una foto real (del teléfono, incluida una vertical).
   - Dónde se vería: perfil, miembros, confirmaciones, notas, resumen del repaso.
10. [x] **Revisión de los tours y la Guía** (hecho 2026-12-26, ver PROGRESS; sin commit): pasos nuevos y reescritos, tutoriales de Repaso y Palabras de seguridad, «Novedades en esta sección» para quien ya vio una versión anterior (`TOUR_REVISIONS`), y Guía al día. Al agregar pasos en el futuro: sumar una revisión al final de la lista de esa sección en `TOUR_REVISIONS`, con una clave nueva. Probar en producción con una cuenta que ya vio los tutoriales: Espacio y Categoría muestran solo las novedades una vez.

## Opciones para la siguiente tanda (anotadas 2026-12-23)

- [ ] Palabras de seguridad (2026-12-26): hecho en código, sin commit. Migración aplicada y verificada en producción (con Límites); Privacidad aprobada; commit `a2f7f3b`, push y deploy hechos (verificado 2026-12-26: Vercel success, rutas nuevas redirigen a login sin sesión, Privacidad es/en con el texto nuevo, la API anónima no lee las tablas). Luego probar con 2 cuentas: B agrega una palabra → aviso a A; A enlaza dos a la vez en un Negociable → etiquetas en «Relaciones» e historial; un Límite también las ofrece y un Principio no; B no puede editar la de A; el dueño puede borrarla.

- [x] (hecho y desplegado 2026-12-26; textos verificados en `/es/guide` y `/en/guide` de producción) Datos de los estudios en tarjetas existentes de la Guía y acuerdos nuevos en plantillas.
- [ ] Historial y estado de los acuerdos: hecho en código (2026-12-25). Migración aplicada y verificada; push hecho y desplegado (2026-12-26). Luego probar con 2 cuentas: B confirma → «Aceptado» y aviso a A; A edita → vuelve a «Propuesto»; A vuelve a una versión anterior.
- [x] Plantillas por tipo de espacio (2026-12-24: 14 plantillas en 4 grupos, paso 4 de «Nuevo espacio» y página en el espacio).
- [ ] IA que sugiera enlaces entre acuerdos: push hecho y desplegado (2026-12-26). Luego, en producción (Groq solo responde desde Vercel): «Revisar de nuevo» en un espacio con varios acuerdos → aparecen «Enlaces sugeridos» → «Enlazar» uno (aparece en la sección de enlaces del acuerdo y como «Enlazados») y «Descartar» otro.
- [x] (hecho y desplegado 2026-12-26) Tipos de Supabase generados y conectados. Token «claude» revocado y línea borrada de `.env.local` (2026-12-26). Regenerar después de cada migración: NOTES.md → «Tipos de Supabase».
- [x] (hecho 2026-12-24, ver PROGRESS) Revisión visual en móvil (guides/design-ui-rules.md).
- [x] (hecho; migración `20270109000000_user_tours.sql` aplicada y verificada 2026-12-23) **Tutorial paso a paso (walkthrough) en cada sección** (pedido 2026-12-23): para gente nueva, un recorrido guiado que resalta cada parte de la pantalla y explica qué hace (Espacios, Nuevo espacio, el espacio con sus 4 categorías, negociación y Negociados, Personas con invitaciones, vínculos y externas, Mapa, enlaces entre acuerdos, visibilidad y notas, recordatorios, IA, PDF, avisos, Invitaciones, Perfil). Sale solo la primera vez; casilla «No mostrar más»; siempre hay un botón visible para volver a verlo. Por decidir: guardar «visto» por cuenta (BD, sirve en todos los dispositivos) o solo en el navegador; librería o componente propio (Popover de Base UI); es/en; respetar «reducir movimiento» y móvil.
- [ ] **App Android (TWA)** (decisiones del usuario 2026-12-28): TWA con Bubblewrap, APK directo por ahora (Play después), compilada en esta PC, package `app.polyagreement`. Hecho: herramientas instaladas fuera del repo (Bubblewrap CLI, JDK 17, Android SDK en `%LOCALAPPDATA%\bubblewrap-cli`, config en `~/.bubblewrap/config.json`), `android/twa-manifest.json`, `android/.gitignore` y `android/README.md`. Hecho también (2026-12-28): PWA desplegada; proyecto generado y compilación sin firmar probada; el usuario creó `android/android.keystore` (alias `polyagreement`, CN=PolyAgreement) y compiló firmado en su terminal (`app-release-signed.apk`, 1,5 MB); huella SHA-256 sacada del APK y `public/.well-known/assetlinks.json` desplegado (`1e6d93b`); la API de Digital Asset Links de Google responde `linked: true`. Falta: instalar el APK en el teléfono y comprobar que abre sin barra de direcciones. GitGuardian marcó «Generic Password» en `src/lib/photo-storage.ts` (`url.password || url.port`): falso positivo, el código solo rechaza URLs con usuario, contraseña o puerto; marcarlo como falso positivo en GitGuardian. Si Bubblewrap falla al firmar, imprime las contraseñas en pantalla: no compartir capturas de ese error. Después: avisos push y Google Play (cuenta de 25 USD, prueba cerrada de 12 personas por 14 días, ficha de seguridad de datos).
- [ ] Para después (pospuesto por el usuario 2026-12-23): activar *Confirm email* en Supabase Auth con SMTP propio (Resend), para que nadie registre un correo ajeno. Gasta la cuota de Resend (100/día).

## Siguiente paso (requiere al usuario)

- [x] Crear proyecto Supabase Free y ejecutar `supabase/migrations/20261221000000_init.sql` en el SQL Editor.
- [x] Configurar Auth → URL Configuration (hecho 2026-12-22 con el dominio propio, ver abajo). "Confirm email" desactivado para la demo (2026-12-21).
- [x] Crear `.env.local` desde `.env.example` (verificado: tablas existen, anon bloqueado).
- [x] (probado por el usuario, funciona, 2026-12-26) Probar flujo completo en local: registro → crear espacio → acuerdos → añadir segunda cuenta como miembro → salir/quitar.
- [x] Primer commit en `main` (37c0302).
- [x] Repo remoto (GitHub Raukdv/polyagreement, público).
- [x] Deploy en Vercel Hobby: https://polyagreement.vercel.app
- [x] (probado por el usuario, funciona, 2026-12-26) Probar en producción: registro/login, recuperación de contraseña (el enlace debe llevar a `poly.lngeneralservices.com`, no a localhost).

- [x] Ejecutar `supabase/migrations/20261222000000_agreement_participants_and_notes.sql` en el SQL Editor.
- [x] Probar personas por acuerdo + notas con 2 cuentas.
- [x] Ejecutar `supabase/migrations/20261223000000_notifications.sql` en el SQL Editor (verificado 2026-12-22: anon bloqueado, `notify()` sin execute, embeds sin ambigüedad).
- [x] Probar globos informativos + notificaciones con 2 cuentas.
- [x] Ejecutar `supabase/migrations/20261224000000_negotiations.sql` en el SQL Editor (verificado 2026-12-22: 3 tablas bloqueadas para anon, RPC denegadas a anon, funciones internas sin execute, embeds de `getSpace`/log/notificaciones sin ambigüedad).
- [x] Ejecutar `supabase/migrations/20261225000000_reminders.sql` en el SQL Editor (verificado 2026-12-22 como anon: tabla e insert bloqueados, `run_due_reminders` y `notify` sin execute, columna `detail` existe, embeds sin ambigüedad). El job de pg_cron no se puede ver por REST: confirmar con `select * from cron.job`.
- [x] Verificar el dominio del usuario en Resend + API key (sending access). Guardar en Vault (SQL Editor, nunca en chat/código): `resend_api_key`, `email_from`, `site_url`.
- [ ] Pasar todo al dominio propio `https://poly.lngeneralservices.com`: (1) ✅ Vault `site_url` → dominio nuevo; (2) ✅ Vercel env `NEXT_PUBLIC_SITE_URL` → dominio nuevo (hecho 2026-12-22); (3) ✅ Supabase Auth → URL Configuration (2026-12-22): Site URL `https://poly.lngeneralservices.com` + Redirect URLs `https://poly.lngeneralservices.com/**`, `https://polyagreement.vercel.app/**`, `http://localhost:3000/**`; (4) **lo único que falta, opcional:** en Vercel → proyecto → Settings → Domains → `polyagreement.vercel.app` → Edit → «Redirect to» `poly.lngeneralservices.com` (308). Comprobado 2026-12-23: hoy `polyagreement.vercel.app` sirve la app igual (200), sin redirigir. Dejar su Redirect URL en Supabase Auth hasta comprobar que redirige bien.
- [x] Ejecutar `supabase/migrations/20261226000000_reminder_emails.sql` (verificado 2026-12-22 como anon: log y funciones bloqueados; esquemas `net` y `vault` no expuestos por la API).
- [x] Key antigua de Resend revocada y limpieza de credenciales locales: el usuario confirmó "listo lo demás" (2026-12-22).
- [x] Probar envío real: OK 2026-12-22 (Resend 200, correo en Recibidos con el dominio propio, reprogramado +7 días). `resend_api_key` creado bien en Vault (el secreto mal creado se borró); `site_url` → dominio propio.
- [x] Probar recordatorios: activar/editar/desactivar; forzar envío en SQL Editor (`update space_reminders set next_run_on = current_date ...; select public.run_due_reminders();`).
- [x] Ejecutar `supabase/migrations/20261229000000_participants_add_by_involved.sql` (verificado 2026-12-22: política `insert_involved` activa, la vieja borrada, helper denegado a anon).
- [x] (probado por el usuario, funciona, 2026-12-26) Probar con 2 cuentas: un involucrado no autor suma a otro miembro.
- [x] Ejecutar `supabase/migrations/20261228000000_agreement_fixes.sql` (verificado 2026-12-22 como anon: columna `kind` existe, `start_space_review` con 3 y 4 argumentos y `finish_space_review` denegadas).
- [x] Ejecutar `supabase/migrations/20261227000000_ai_reviews.sql` (verificado 2026-12-22 como anon: tabla y 4 funciones bloqueadas).
- [x] Backup de datos hecho antes de probar (2026-12-22, `backups/2026-12-22_2208/`, ignorado por git; contraseña de BD rotada tras exponerse en una salida de psql). Proveedor decidido: Groq (ver NOTES.md → "IA: proveedor"). (2026-12-22: key creada y en `.env.local`; estaba en `GROQ_MODEL` por error, renombrada a `GROQ_API_KEY`. Desde la red local Groq responde 403 "Access denied. Please check your network settings." en todo, incluso `/models`: bloqueo por red/región, no la key. Probar desde Vercel.) Crear API key en console.groq.com (opcional: Zero Data Retention en Settings → Data Controls) y ponerla como `GROQ_API_KEY` en `.env.local` y Vercel (nunca en chat). Probar revisión real; si el modelo por defecto falla, probar `GROQ_MODEL=llama-3.3-70b-versatile`.
- [x] Probar negociación con 2 cuentas (proponer, aceptar → Negociados, rechazar → contrapropuesta, retirar, edición bloqueada).

## Acceso a la BD

- 2026-12-22: el usuario deja `SUPABASE_DB_URL` en `.env.local` hasta nuevo aviso para que pueda revisar. Usarlo solo para consultas de lectura salvo que pida otra cosa; psql con opciones antes de `-d`, `-f` con script y salida enmascarada; nunca mostrar la URL.

## Pruebas para la próxima tanda (el usuario las dejó para después, 2026-12-22)

- [x] (probado por el usuario, funciona, 2026-12-26) Vínculos (hasta 4 tipos): marcar 4 tipos en un vínculo con un miembro y con una externa; con «Pareja» marcada, los de parentesco salen deshabilitados (y al revés); con «Pareja» + «Relación laboral» aparece la nota de poder. Migración `20270110000000_bond_combinations.sql` ya aplicada.
- [x] (probado por el usuario, funciona, 2026-12-26) Plantillas con una cuenta: crear un espacio con plantilla (paso 4) y revisar que los acuerdos aparezcan en sus categorías; en un espacio existente, «Plantillas» → elegir → quitar algunos → «Agregar N acuerdos»; los ya agregados salen desmarcados con «Ya está en el espacio»; con otro miembro, revisar los avisos de principios nuevos.
- [x] (2026-12-24: el usuario lo revisó, quedó bien) Tutoriales con una cuenta: sale solo la primera vez en cada sección, (?) lo repite, «No mostrar más tutoriales» los apaga todos, Perfil → «Volver a mostrar todos»; cabecera en el móvil; revisar los textos.
- [x] (probado por el usuario, funciona, 2026-12-26) Visibilidad (bloque D) con 3 cuentas: B crea un negociable «Solo personas involucradas» con C → el creador del espacio no lo ve (ni en el mapa, enlaces, PDF ni historial); C no ve el «+» de añadir personas; B añade a D → C recibe «añadió a…»; B edita → C y D reciben «editó»; D se sale → B y C reciben «se salió»; B quita a C → C recibe «te quitó» con el título.
- [x] (probado por el usuario, funciona, 2026-12-26) Invitaciones con 2 cuentas: invitar por correo a una cuenta existente → aparece en la campana y en Espacios → aceptar entra al espacio y avisa a quien invitó; rechazar avisa; crear enlace → abrirlo sin sesión lleva al login/registro y vuelve al enlace; un segundo uso dice «ya se usó»; cancelar desde Personas.
- [x] (probado por el usuario, funciona, 2026-12-26) Nueva portada: revisar en el móvil real y en Firefox (animación del mapa, aparición al bajar, parallax suave) y con «reducir movimiento» activado en el sistema.
- [x] (probado por el usuario, funciona, 2026-12-26) Revisión con IA: diff limpio (comas solo resaltadas), "Corregir este acuerdo" → "Aplicar" en un negociable con detalle largo.
- [x] Negociación con 2 cuentas: la cuenta B cambia título/detalles y envía → la cuenta A ve aviso en campana, «1 por revisar» en Negociables y el recuadro «Propuesta en revisión» con Aceptar/Rechazar.
- [x] Contador de detalles: visto en producción (1293 / 4000 en amarillo, 0 / 500 en nuevo acuerdo).

## Mejoras pendientes del MVP

- [x] Editar nombre/descripción/tipo de un espacio.
- [x] Página de perfil (nombre, idioma preferido, cambio de correo).
- [x] Cambiar contraseña / recuperar contraseña ("olvidé mi contraseña").
- [x] Página `not-found` localizada.

- [x] Diseño: paleta arcoíris en tonos pastel (ver NOTES.md → "Paleta").

## Backlog 2026-12-22 (detalle e investigación en NOTES.md → "Backlog")

- [x] Globos informativos por categoría (qué es + ejemplo, es/en; Popover para móvil).
- [x] Sistema de notificaciones (campana, triggers en BD, reglas de `guides/notification-rules.md`).
- [x] Peticiones de negociación en Negociables + sección "Negociados" (log comparativo viejo vs nuevo; se aplica cuando todas las partes aceptan).
- [x] Recordatorios (pg_cron en Supabase; notificación en app; el correo se añade al mismo job en la Fase 4).
- [x] Correo de recordatorios con Resend (cambio de Sender a Resend, 2026-12-22). Pendiente opcional: SMTP de Resend para los correos de Supabase Auth.
- [x] PDF bonito y detallado del espacio (`@react-pdf/renderer`, esqueleto propio). Pendiente prueba del usuario.
- [x] Agente IA de revisión con Groq (ortografía, claridad, duplicados, contradicciones, categoría), 5/24 h por persona. Probado en producción 2026-12-22.

- [ ] Probar a mano NeuroRelate, PolyLife y Blend (funciones, precios, idiomas, privacidad) para afinar diferencias.

Preguntas para el usuario antes de empezar:
- ~~¿"Sender" es sender.net? ¿Hay dominio propio?~~ Resuelto: Resend + poly.lngeneralservices.com.
- Negociación: ¿solo Negociables? ¿Un rechazo cierra la petición? ¿Caduca?
- Recordatorios: ¿ligados a un acuerdo o libres? ¿Con hora o solo día?
- ~~IA: ¿proveedor externo o solo Supabase?~~ Resuelto: Groq todo en uno, 5/24 h.

## Después del MVP

- [x] Invitaciones (en vez de añadir directo por email) con aceptación (2026-12-23).
- [x] Notificaciones según `guides/notification-rules.md`.
