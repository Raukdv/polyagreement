# Notas

## Preguntas abiertas

- ¿Desactivar "Confirm email" en Supabase para la demo? (el emisor integrado de Supabase solo manda pocos correos por hora).
- Al quitar a un miembro, sus acuerdos se quedan en el espacio (los demás los ven, nadie salvo el owner puede borrarlos). ¿Está bien así?

## Gotchas técnicos (Next.js 16.5)

- `middleware.ts` ahora es **`proxy.ts`** (`export async function proxy`).
- `cacheComponents: true` por defecto: cualquier lectura de `cookies()`, `params` dinámicos o `usePathname()`/`useSearchParams()` debe ir dentro de `<Suspense>`, o el build falla.
  Patrón usado: la página obtiene idioma con `getI18n()` (root params, estático) y pasa `params` (promesa) a un hijo dentro de `<Suspense>`.
- `next/root-params` no funciona en Client Components, Server Actions ni Route Handlers → las Server Actions reciben `lang` en un `<input type="hidden">`.
- Tras mutar datos en una Server Action se llama a `refresh()` de `next/cache`.
- Doc local de Next: `node_modules/next/dist/docs/`. Next 16.5 también trae rutas Go experimentales (`proxy.go`, `route.go`), por si algún día se quiere Go.
- shadcn usa Base UI: para componer usar la prop `render={<Button/>}` en vez de `asChild`.

## Seguridad / privacidad

- `add_space_member` permite al owner saber si un email está registrado (enumeración limitada a usuarios autenticados que son owners). Aceptable para la demo; las invitaciones futuras lo resuelven.
- Los miembros de un espacio ven nombre y email de los demás miembros (policy `profiles_select_self_or_shared`).
- Solo se usa la publishable key; no hay service role en la app.

## Límites del plan gratuito

- Vercel Hobby: solo uso no comercial.
- Supabase Free: el proyecto se pausa tras ~1 semana sin actividad; máx. 2 proyectos activos; 500 MB.
