# Pendientes

## Siguiente paso (requiere al usuario)

- [x] Crear proyecto Supabase Free y ejecutar `supabase/migrations/20261221000000_init.sql` en el SQL Editor.
- [ ] Configurar Auth → URL Configuration (Site URL + Redirect URLs `/auth/callback`). "Confirm email" desactivado para la demo (2026-12-21).
- [x] Crear `.env.local` desde `.env.example` (verificado: tablas existen, anon bloqueado).
- [ ] Probar flujo completo en local: registro → crear espacio → acuerdos → añadir segunda cuenta como miembro → salir/quitar.
- [x] Primer commit en `main` (37c0302).
- [x] Repo remoto (GitHub Raukdv/polyagreement, público).
- [x] Deploy en Vercel Hobby: https://polyagreement.vercel.app
- [ ] Probar en producción: registro/login, recuperación de contraseña (enlace debe llevar al dominio de Vercel, no a localhost).

- [x] Ejecutar `supabase/migrations/20261222000000_agreement_participants_and_notes.sql` en el SQL Editor.
- [x] Probar personas por acuerdo + notas con 2 cuentas.

## Mejoras pendientes del MVP

- [x] Editar nombre/descripción/tipo de un espacio.
- [x] Página de perfil (nombre, idioma preferido, cambio de correo).
- [x] Cambiar contraseña / recuperar contraseña ("olvidé mi contraseña").
- [x] Página `not-found` localizada.
- [ ] Generar tipos de Supabase (`supabase gen types`) para tipar el cliente (hoy sin tipos → casts en `dal.ts`).
- [ ] Revisión visual en móvil (guides/design-ui-rules.md).

- [x] Diseño: paleta arcoíris en tonos pastel (ver NOTES.md → "Paleta").

## Después del MVP

- [ ] Invitaciones (en vez de añadir directo por email) con aceptación.
- [ ] Historial / versiones de un acuerdo; estado (propuesto / aceptado / en revisión).
- [ ] Plantillas por tipo de espacio (pareja, profesional).
- [ ] Notificaciones según `guides/notification-rules.md`.
