# Notas

## Preguntas abiertas

- Decidido: "Confirm email" desactivado para la demo (el emisor integrado de Supabase solo manda pocos correos por hora). Reactivar si la app se abre a más gente.
- Al quitar a un miembro, sus acuerdos se quedan en el espacio (los demás los ven, nadie salvo el owner puede borrarlos). ¿Está bien así?

## Gotchas técnicos (Next.js 16.5)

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

## Seguridad / privacidad

- `add_space_member` permite al owner saber si un email está registrado (enumeración limitada a usuarios autenticados que son owners). Aceptable para la demo; las invitaciones futuras lo resuelven.
- Los miembros de un espacio ven nombre y email de los demás miembros (policy `profiles_select_self_or_shared`).
- Solo se usa la publishable key; no hay service role en la app.

- Personas por acuerdo (`agreement_participants`): solo en negociables, no negociables y límites (trigger rechaza `base`). El autor está implícito (sin fila). FK compuesta `(space_id, user_id)` → `space_members`: debe ser miembro, y al salir del espacio se borra solo. Todo el espacio ve quién participa; añade/quita el autor o el creador del espacio (`can_manage_agreement`); cada participante puede salirse.
- Notas (`agreement_notes`): leer/escribir si `is_agreement_involved` (acuerdo base → todo el espacio; si no → autor o participante). Privadas (`is_private`) solo su autor. `space_id` lo copia un trigger desde el acuerdo (nunca del cliente). Borrar: autor, o creador del espacio si la nota es compartida y la puede ver. Al borrar un acuerdo se borran participantes y notas (cascade).

- Cambio de correo: con "Confirm email" desactivado, Supabase aplica el cambio sin verificar que el nuevo correo es de la persona. Por eso se pide contraseña actual y el correo dos veces. Si la app se abre a más gente: reactivar "Confirm email" y "Secure email change".

- Recuperación de contraseña: el enlace usa PKCE → hay que abrirlo en el mismo navegador donde se pidió. Para que funcione en otro dispositivo, cambiar la plantilla "Reset Password" de Supabase a `{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=recovery&next=/es/reset-password` (el callback ya soporta `token_hash`).
- `/reset-password` confía en el claim `amr` del JWT (firmado) para saber que la sesión salió de un enlace de correo; no en cookies propias, que el navegador podría falsificar.
- El correo integrado de Supabase manda muy pocos mensajes por hora: para más volumen, SMTP propio (p. ej. Resend, ver `guides/email-setup-guide.md`).

## Límites del plan gratuito

- Vercel Hobby: solo uso no comercial.
- Supabase Free: el proyecto se pausa tras ~1 semana sin actividad; máx. 2 proyectos activos; 500 MB.
