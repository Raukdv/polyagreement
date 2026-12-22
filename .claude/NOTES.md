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

## Paleta (idea pendiente, pedida por el usuario 2026-12-21)

- Quiere algo que englobe el espectro del arcoíris: mismos tonos pastel de la guía, pero variados. Se hace después de lo funcional.
- Borrador: 7 tonos en OKLCH con misma luminosidad/croma y solo cambia el hue (rojo ~25, naranja ~55, amarillo ~95, verde ~150, turquesa ~195, azul ~250, violeta ~300).
  - Fondo/chip: L≈0.93, C≈0.05. Icono/texto: L≈0.5, C≈0.14 (contraste AA). Borde/acento: L≈0.8, C≈0.09.
  - Cada categoría un tono fijo (hoy: base sky, negociables amber, no negociables rose, límites violet) y cada espacio un tono del arcoíris para distinguirlos en la lista.
  - Primario de marca: mantener violeta o degradado arcoíris solo como acento (logo, cabecera), nunca en texto.
  - Modo oscuro: mismos hues, L≈0.3 fondos / L≈0.8 texto.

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
