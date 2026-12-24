# Contexto del producto — PolyAgreement

## Visión

App web sencilla con inicio de sesión y gestión de **acuerdos**.
Un lugar dinámico para llevar acuerdos que normalmente estarían por escrito.

- **Alcance inicial:** acuerdos en relaciones de pareja / esquemas relacionales en general.
  Acuerdos entre 1, 2 o más personas.
- **Visión a futuro:** usar la misma base para acuerdos profesionales.
  → El modelo de datos debe ser genérico (no atado a "pareja").

## Concepto central

Cada usuario puede registrar sus acuerdos clasificados en 4 categorías:

| Categoría (es) | Category (en) | Sentido |
|---|---|---|
| Principios (antes «Acuerdos base») | Principles | Valores compartidos que guían a todo el espacio; no se negocian |
| Negociables | Negotiables | Puntos abiertos a conversación/cambio |
| No negociables | Non-negotiables | Puntos firmes de cada persona |
| Límites | Boundaries / Limits | Lo que la persona no acepta |

## Base técnica

Guías heredadas del proyecto InfoManager en [`../guides/`](../guides/):
- Stack: Next.js (App Router) + TypeScript + shadcn/ui + Tailwind + Supabase (Auth + RLS).
- Seguridad: RLS obligatorio, acceso por `auth.uid()`, secretos solo server-side.
- i18n: español + inglés.
- UI: mobile-first, superficies redondeadas, simplicidad.
- Datos específicos de InfoManager (project ID, dominios, tablas `items`, crons) = solo referencia.

## Decisiones

- 2026-12-21 — Guías de `guides/` son la base de convenciones del proyecto.
- 2026-12-21 — `.claude/` es la memoria local del proyecto (avances, notas, pendientes).
- 2026-12-21 — Alcance inicial: relaciones de pareja; modelo genérico pensando en uso profesional futuro.
- 2026-12-21 — MVP **personal** (cada usuario sus acuerdos). Compartir por **invitación** viene después.
- 2026-12-21 — **Supabase: proyecto nuevo.**
- 2026-12-21 — Idioma por defecto **español**; sistema de localización con **inglés** desde el inicio.
- 2026-12-21 — Nombres técnicos: **`agreements`** (no `items`).
- 2026-12-21 — **Regla de costo 0:** demo en plan gratuito de Vercel (Hobby) + Supabase Free. Uso personal y de pocos allegados. Nada que requiera plan pago.
  (Nota: las guías heredadas no mencionan costos; esta regla es nueva de este proyecto.)
- 2026-12-21 — **Stack: Next.js (App Router) + TypeScript** en Vercel; backend = Supabase (Postgres + RLS + funciones SQL) + Server Actions. Go descartado por ahora.
- 2026-12-21 — **Espacios desde el inicio.** Un espacio tiene siempre un integrante inicial (owner, su creador). Solo el owner añade personas, y solo si ya están registradas (se buscan por email).

## Reglas de acceso (MVP)

- Espacio: lo ven sus miembros; solo el owner lo edita/borra y gestiona miembros.
- Owner no puede ser eliminado del espacio; un miembro puede salir por sí mismo.
- Acuerdo: lo ven todos los miembros del espacio; cualquier miembro crea (queda como autor);
  solo el autor edita; el autor o el owner pueden borrar.
- Perfiles: cada usuario ve el suyo y los de personas con quienes comparte espacio.

## Más decisiones

- 2026-12-21 — Idioma: URL `/es/...` y `/en/...`. Sin prefijo se usa el último idioma elegido (cookie) o español; **no** se usa el idioma del navegador.
- 2026-12-24 — **Español neutro latinoamericano** (pedido del usuario): «tú» para una persona y «ustedes» para varias, nunca «vosotros» ni «os/vuestro»; pretérito simple («creaste», no «has creado»); vocabulario: agregar (no añadir), vence/venció (no caduca), presiona/selecciona (no pulsa), teléfono (no móvil), compañeros de casa (no de piso), «le dice» (cómo llama a alguien). Se mantienen las comillas «» (norma RAE). Vale para el diccionario, la guía, los correos y el idioma que se pide a la IA.
- 2026-12-21 — Tipos de espacio: `relationship`, `professional`, `other`.
- 2026-12-21 — Categorías técnicas: `base`, `negotiable`, `non_negotiable`, `boundary`
  (visible: Acuerdos base / Negociables / No negociables / Límites — Base agreements / Negotiables / Non-negotiables / Boundaries).
- 2026-12-23 — **Privacidad de la memoria:** `.claude/` está en un repo público → nunca anotar títulos ni contenido de los acuerdos de las personas; describir en genérico.
- 2026-12-23 — **`base` se muestra como «Principios» / "Principles"** (valores, no reglas concretas). La clave interna `base` y la URL no cambian. Motivo: «Acuerdos base» se cruzaba con Negociables y No negociables (mezclaba «a quién aplica» con «si se puede cambiar»). Lo que es estructura de la relación va a Negociables o No negociables como acuerdo concreto.

## Entornos

- Producción (demo): https://poly.lngeneralservices.com (dominio propio, DNS en Cloudflare → Vercel; SSL OK verificado 2026-12-22). También responde https://polyagreement.vercel.app (Vercel Hobby, región iad1).
- Correo: Resend (plan free, 100/día, 3.000/mes), dominio `poly.lngeneralservices.com` verificado en Resend (región us-east-1). Secretos en Supabase Vault: `resend_api_key`, `email_from`, `site_url`.
- Repo: https://github.com/Raukdv/polyagreement (público, rama `main`; cada push a `main` despliega).
- Local: `npm run dev` en http://localhost:3000 con `.env.local`.
