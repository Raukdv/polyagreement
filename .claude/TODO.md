# Pendientes

## Siguiente paso (requiere al usuario)

- [x] Crear proyecto Supabase Free y ejecutar `supabase/migrations/20261221000000_init.sql` en el SQL Editor.
- [x] Configurar Auth → URL Configuration (hecho 2026-12-22 con el dominio propio, ver abajo). "Confirm email" desactivado para la demo (2026-12-21).
- [x] Crear `.env.local` desde `.env.example` (verificado: tablas existen, anon bloqueado).
- [ ] Probar flujo completo en local: registro → crear espacio → acuerdos → añadir segunda cuenta como miembro → salir/quitar.
- [x] Primer commit en `main` (37c0302).
- [x] Repo remoto (GitHub Raukdv/polyagreement, público).
- [x] Deploy en Vercel Hobby: https://polyagreement.vercel.app
- [ ] Probar en producción: registro/login, recuperación de contraseña (enlace debe llevar al dominio de Vercel, no a localhost).

- [x] Ejecutar `supabase/migrations/20261222000000_agreement_participants_and_notes.sql` en el SQL Editor.
- [x] Probar personas por acuerdo + notas con 2 cuentas.
- [x] Ejecutar `supabase/migrations/20261223000000_notifications.sql` en el SQL Editor (verificado 2026-12-22: anon bloqueado, `notify()` sin execute, embeds sin ambigüedad).
- [x] Probar globos informativos + notificaciones con 2 cuentas.
- [x] Ejecutar `supabase/migrations/20261224000000_negotiations.sql` en el SQL Editor (verificado 2026-12-22: 3 tablas bloqueadas para anon, RPC denegadas a anon, funciones internas sin execute, embeds de `getSpace`/log/notificaciones sin ambigüedad).
- [x] Ejecutar `supabase/migrations/20261225000000_reminders.sql` en el SQL Editor (verificado 2026-12-22 como anon: tabla e insert bloqueados, `run_due_reminders` y `notify` sin execute, columna `detail` existe, embeds sin ambigüedad). El job de pg_cron no se puede ver por REST: confirmar con `select * from cron.job`.
- [x] Verificar el dominio del usuario en Resend + API key (sending access). Guardar en Vault (SQL Editor, nunca en chat/código): `resend_api_key`, `email_from`, `site_url`.
- [ ] Pasar todo al dominio propio `https://poly.lngeneralservices.com`: (1) ✅ Vault `site_url` → dominio nuevo; (2) ✅ Vercel env `NEXT_PUBLIC_SITE_URL` → dominio nuevo (hecho 2026-12-22); (3) ✅ Supabase Auth → URL Configuration (2026-12-22): Site URL `https://poly.lngeneralservices.com` + Redirect URLs `https://poly.lngeneralservices.com/**`, `https://polyagreement.vercel.app/**`, `http://localhost:3000/**`; (4) opcional: en Vercel redirigir `polyagreement.vercel.app` → dominio nuevo.
- [x] Ejecutar `supabase/migrations/20261226000000_reminder_emails.sql` (verificado 2026-12-22 como anon: log y funciones bloqueados; esquemas `net` y `vault` no expuestos por la API).
- [x] Key antigua de Resend revocada y limpieza de credenciales locales: el usuario confirmó "listo lo demás" (2026-12-22).
- [x] Probar envío real: OK 2026-12-22 (Resend 200, correo en Recibidos con el dominio propio, reprogramado +7 días). `resend_api_key` creado bien en Vault (el secreto mal creado se borró); `site_url` → dominio propio.
- [x] Probar recordatorios: activar/editar/desactivar; forzar envío en SQL Editor (`update space_reminders set next_run_on = current_date ...; select public.run_due_reminders();`).
- [x] Ejecutar `supabase/migrations/20261229000000_participants_add_by_involved.sql` (verificado 2026-12-22: política `insert_involved` activa, la vieja borrada, helper denegado a anon).
- [ ] Probar con 2 cuentas: un involucrado no autor suma a otro miembro.
- [x] Ejecutar `supabase/migrations/20261228000000_agreement_fixes.sql` (verificado 2026-12-22 como anon: columna `kind` existe, `start_space_review` con 3 y 4 argumentos y `finish_space_review` denegadas).
- [x] Ejecutar `supabase/migrations/20261227000000_ai_reviews.sql` (verificado 2026-12-22 como anon: tabla y 4 funciones bloqueadas).
- [x] Backup de datos hecho antes de probar (2026-12-22, `backups/2026-12-22_2208/`, ignorado por git; contraseña de BD rotada tras exponerse en una salida de psql). Proveedor decidido: Groq (ver NOTES.md → "IA: proveedor"). (2026-12-22: key creada y en `.env.local`; estaba en `GROQ_MODEL` por error, renombrada a `GROQ_API_KEY`. Desde la red local Groq responde 403 "Access denied. Please check your network settings." en todo, incluso `/models`: bloqueo por red/región, no la key. Probar desde Vercel.) Crear API key en console.groq.com (opcional: Zero Data Retention en Settings → Data Controls) y ponerla como `GROQ_API_KEY` en `.env.local` y Vercel (nunca en chat). Probar revisión real; si el modelo por defecto falla, probar `GROQ_MODEL=llama-3.3-70b-versatile`.
- [x] Probar negociación con 2 cuentas (proponer, aceptar → Negociados, rechazar → contrapropuesta, retirar, edición bloqueada).

## Acceso a la BD

- 2026-12-22: el usuario deja `SUPABASE_DB_URL` en `.env.local` hasta nuevo aviso para que pueda revisar. Usarlo solo para consultas de lectura salvo que pida otra cosa; psql con opciones antes de `-d`, `-f` con script y salida enmascarada; nunca mostrar la URL.

## Pruebas para la próxima tanda (el usuario las dejó para después, 2026-12-22)

- [ ] Revisión con IA: diff limpio (comas solo resaltadas), "Corregir este acuerdo" → "Aplicar" en "Parejas románticas" (revisar "llevar→llegar a").
- [ ] Negociación con 2 cuentas: Ana cambia título/detalles y envía → Raul ve aviso en campana, «1 por revisar» en Negociables y el recuadro «Propuesta en revisión» con Aceptar/Rechazar.
- [x] Contador de detalles: visto en producción (1293 / 4000 en amarillo, 0 / 500 en nuevo acuerdo).

## Mejoras pendientes del MVP

- [x] Editar nombre/descripción/tipo de un espacio.
- [x] Página de perfil (nombre, idioma preferido, cambio de correo).
- [x] Cambiar contraseña / recuperar contraseña ("olvidé mi contraseña").
- [x] Página `not-found` localizada.
- [ ] Generar tipos de Supabase (`supabase gen types`) para tipar el cliente (hoy sin tipos → casts en `dal.ts`).
- [ ] Revisión visual en móvil (guides/design-ui-rules.md).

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

- [ ] Invitaciones (en vez de añadir directo por email) con aceptación.
- [ ] Historial / versiones de un acuerdo; estado (propuesto / aceptado / en revisión).
- [ ] Plantillas por tipo de espacio (pareja, profesional).
- [x] Notificaciones según `guides/notification-rules.md`.
