# Supabase Setup / Configuración de Supabase

Documento maestro con el estado correcto y actual del proyecto en Supabase.

Master reference for the current and correct Supabase setup used by the project.

> Esta guía nombra secretos por su identificador, pero nunca debe incluir sus valores.
>
> This guide can mention secret names, but must never expose their actual values.

---

## Español

### 1. Propósito

Esta guía describe cómo está organizado actualmente el proyecto en Supabase.
Sirve como referencia para tablas, funciones, automatizaciones, autenticación y reglas operativas relacionadas.

---

### 2. Proyecto actual

- **Project ID:** `jolufucqsgidbvhunsza`
- **Dominio de app:** `https://infomanager.lngeneralservices.com`
- **Callback auth:** `https://infomanager.lngeneralservices.com/auth/callback`

---

### 3. Secrets usados

#### En la app / servidor
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SECRET_KEY`
- `ENCRYPTION_KEY`

#### En Supabase Edge Functions
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `SUPABASE_DB_URL`
- `RESEND_API_KEY`

---

### 4. Tablas activas

#### 4.1 `public.items`
Uso: infraestructura / websites.

Columnas principales:
- `id`
- `company`
- `owner`
- `domain`
- `user`
- `password`
- `status`
- `audit`
- `dnsinfo`
- `ip`
- `dbname`
- `dbuser`
- `dbpassword`
- `server`
- `serversize`
- `storage`
- `createdat`
- `updatedat`
- `user_id`

RLS:
- `SELECT`: el usuario ve sus items y los items asignados mediante `website_assignments`
- `INSERT`: solo crea items propios
- `UPDATE`: solo edita items propios
- `DELETE`: solo elimina items propios

#### 4.2 `public.website_assignments`
Uso: asignaciones de usuarios a websites/items.

Columnas principales:
- `id`
- `item_id`
- `user_id`
- `created_at`
- `updated_at`

RLS:
- `SELECT`: el usuario ve asignaciones donde participa o que pertenecen a un item suyo
- `INSERT`: solo el dueño del item puede crear asignaciones
- `UPDATE`: solo el dueño del item puede actualizarlas
- `DELETE`: solo el dueño del item puede eliminarlas

Funciones relacionadas:
- `public.get_website_assignments(...)`
- `public.assign_users_to_website(...)`
- `public.can_user_access_item(...)`

#### 4.3 `public.profiles`
Uso: perfil visible del usuario, idioma preferido y datos usados por UI, tareas, notificaciones y correos.

Columnas actuales:
- `id`
- `email`
- `first_name`
- `last_name`
- `avatar_url`
- `preferred_language`
- `created_at`
- `updated_at`

RLS actual:
- políticas del propio usuario para `SELECT`, `INSERT`, `UPDATE`, `DELETE`
- lectura autenticada controlada para resolver selección de usuarios y asignaciones sin abrir lectura pública anónima

Notas:
- `preferred_language` vive en `public.profiles`
- `profiles.email` se mantiene alineado con `auth.users.email`
- el saludo de los reminders intenta usar nombre y apellido antes que cualquier fallback

#### 4.4 `public.tasks`
Uso: tablero Kanban de tareas.

Columnas actuales:
- `id`
- `user_id`
- `assigned_to`
- `title`
- `description`
- `status` (`todo`, `in_progress`, `done`)
- `priority` (`high`, `medium`, `low`)
- `labels` (`jsonb`)
- `position`
- `created_at`
- `updated_at`

RLS:
- `SELECT`: creador o asignado
- `INSERT`: solo creador
- `UPDATE`: creador o asignado
- `DELETE`: solo creador

Realtime:
- habilitado

#### 4.5 `public.notifications`
Uso: notificaciones de tareas e infraestructura.

Columnas actuales:
- `id`
- `user_id`
- `type`
- `title`
- `message`
- `read`
- `task_id`
- `related_item_id`
- `created_at`

RLS:
- `SELECT`, `INSERT`, `UPDATE`, `DELETE` solo sobre notificaciones del propio usuario

Realtime:
- habilitado

#### 4.6 `public.internal_job_tokens`
Uso: credenciales internas para jobs automáticos del sistema.

Columnas actuales:
- `job_name`
- `token`
- `created_at`
- `updated_at`

RLS:
- habilitado
- no debe exponerse al cliente
- su uso es interno para automatizaciones

---

### 5. Funciones de base de datos

#### `public.handle_new_user()`
Crea automáticamente un perfil en `public.profiles` cuando se crea un usuario en `auth.users`.

Inserta:
- `id`
- `first_name`
- `last_name`
- `email`

#### `public.handle_user_updated()`
Sincroniza cambios relevantes desde `auth.users` hacia `public.profiles`.

Actualiza:
- `email`
- `first_name`
- `last_name`
- `updated_at`

#### `public.cleanup_old_notifications()`
Elimina notificaciones con más de 7 días.

#### `public.invoke_internal_job(target_job_name, target_url)`
Wrapper interno usado por cron para:
- buscar el token del job en `internal_job_tokens`
- construir headers internos
- invocar la Edge Function correspondiente

Este patrón evita depender de endpoints abiertos sin validación interna.

---

### 6. Realtime

Debe estar habilitado para:
- `tasks`
- `notifications`

Esto permite:
- mover tareas entre columnas con actualización inmediata
- recibir notificaciones en tiempo real

---

### 7. Edge Functions activas

#### `check-infrastructure`
Uso:
- revisar dominios guardados en `items`
- marcar estado `Live` o `Down`
- crear notificaciones `website_down` y `website_recovered`
- localizar mensajes según `profiles.preferred_language`

Seguridad:
- usa `SUPABASE_SERVICE_ROLE_KEY`
- valida headers internos del cron
- no debe comportarse como endpoint manual público

#### `send-daily-reminders`
Uso:
- enviar resumen diario de tareas pendientes por email

Proveedor:
- Resend

Sender actual:
- `InfoManager <noreply@infomanager.lngeneralservices.com>`

Dominio verificado esperado en Resend:
- `infomanager.lngeneralservices.com`

Orden del saludo:
1. `profiles.first_name + last_name`
2. `auth.users.user_metadata.first_name`
3. parte local del email

CTA del correo:
- `https://infomanager.lngeneralservices.com/todo`

Seguridad:
- usa `SUPABASE_SERVICE_ROLE_KEY`
- valida headers internos del cron
- no debe usarse como endpoint manual público

---

### 8. Automatizaciones

#### Verificación de infraestructura
- frecuencia: cada hora
- job actual: `check-infrastructure-hourly`
- objetivo: ejecutar `check-infrastructure` mediante `public.invoke_internal_job(...)`

#### Limpieza de notificaciones
- frecuencia: diaria a las 3:00 AM
- job actual: `cleanup-old-notifications`
- objetivo: borrar notificaciones con más de 7 días

#### Recordatorio diario
- frecuencia: diaria a las 9:00 AM hora Venezuela
- equivalente a `13:00 UTC`
- job actual: `daily-task-reminders`
- objetivo: ejecutar `send-daily-reminders` mediante `public.invoke_internal_job(...)`

---

### 9. Auth y email

#### Site URL recomendada
- `https://infomanager.lngeneralservices.com`

#### Redirect URLs recomendadas
- `http://localhost:3000/auth/callback`
- `https://infomanager.lngeneralservices.com/auth/callback`

#### Cambio de email
Estado actual correcto:
- el frontend usa `supabase.auth.updateUser(..., { emailRedirectTo })`
- `emailRedirectTo` apunta a `/auth/callback`
- el callback interpreta query params, hash params, `message` y `token_hash`
- los cambios de email se sincronizan hacia `public.profiles`

#### Doble confirmación
Con `Secure email change` activado:
- Supabase envía confirmación al correo actual y al nuevo
- el cambio solo se completa cuando ambos enlaces son aceptados

---

### 10. Seguridad resumida

Regla actual del proyecto:
- tablas con RLS habilitado
- perfiles sin lectura pública anónima abierta
- jobs automáticos protegidos con tokens internos
- funciones manuales futuras con autenticación de usuario, no con el canal interno
- secretos y claves solo en entornos seguros
- cifrado de campos sensibles con `ENCRYPTION_KEY`

Consulta también:
- [`security-rules.md`](./security-rules.md)
- [`email-setup-guide.md`](./email-setup-guide.md)
- [`supabase-email-config.md`](./supabase-email-config.md)

---

### 11. Recomendaciones de mantenimiento

- no usar sender domains no verificados en Resend
- mantener `preferred_language` funcionalmente alineado con el selector de idioma
- si cambia el flujo de auth, revisar también `/auth/callback`
- si se toca Kanban o notificaciones, confirmar que Realtime sigue activo
- si se añaden nuevas Edge Functions, decidir explícitamente si serán:
  - automáticas internas
  - manuales autenticadas
  - o lógica compartida con entrypoints separados

---

## English

### 1. Purpose

This guide describes how the project is currently organized in Supabase.
It is the main reference for tables, functions, automation, authentication, and related operating rules.

---

### 2. Current project

- **Project ID:** `jolufucqsgidbvhunsza`
- **App domain:** `https://infomanager.lngeneralservices.com`
- **Auth callback:** `https://infomanager.lngeneralservices.com/auth/callback`

---

### 3. Secrets in use

#### App / server side
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SECRET_KEY`
- `ENCRYPTION_KEY`

#### Supabase Edge Functions
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `SUPABASE_DB_URL`
- `RESEND_API_KEY`

---

### 4. Active tables

#### 4.1 `public.items`
Purpose: infrastructure / website records.

Main columns:
- `id`
- `company`
- `owner`
- `domain`
- `user`
- `password`
- `status`
- `audit`
- `dnsinfo`
- `ip`
- `dbname`
- `dbuser`
- `dbpassword`
- `server`
- `serversize`
- `storage`
- `createdat`
- `updatedat`
- `user_id`

RLS:
- `SELECT`: users can view their own items and items assigned through `website_assignments`
- `INSERT`: users can create only their own items
- `UPDATE`: users can edit only their own items
- `DELETE`: users can delete only their own items

#### 4.2 `public.website_assignments`
Purpose: assign users to website/item records.

Main columns:
- `id`
- `item_id`
- `user_id`
- `created_at`
- `updated_at`

RLS:
- `SELECT`: users can view assignments they belong to or assignments tied to items they own
- `INSERT`: only the item owner can create assignments
- `UPDATE`: only the item owner can update assignments
- `DELETE`: only the item owner can delete assignments

Related functions:
- `public.get_website_assignments(...)`
- `public.assign_users_to_website(...)`
- `public.can_user_access_item(...)`

#### 4.3 `public.profiles`
Purpose: visible user profile data, preferred language, and values used by UI, tasks, notifications, and emails.

Current columns:
- `id`
- `email`
- `first_name`
- `last_name`
- `avatar_url`
- `preferred_language`
- `created_at`
- `updated_at`

Current RLS:
- self policies for `SELECT`, `INSERT`, `UPDATE`, `DELETE`
- controlled authenticated reads for user selection and assignment resolution without opening anonymous public reads

Notes:
- `preferred_language` lives in `public.profiles`
- `profiles.email` stays aligned with `auth.users.email`
- reminders try to use full profile name before any fallback

#### 4.4 `public.tasks`
Purpose: Kanban task board.

Current columns:
- `id`
- `user_id`
- `assigned_to`
- `title`
- `description`
- `status` (`todo`, `in_progress`, `done`)
- `priority` (`high`, `medium`, `low`)
- `labels` (`jsonb`)
- `position`
- `created_at`
- `updated_at`

RLS:
- `SELECT`: creator or assignee
- `INSERT`: creator only
- `UPDATE`: creator or assignee
- `DELETE`: creator only

Realtime:
- enabled

#### 4.5 `public.notifications`
Purpose: task and infrastructure notifications.

Current columns:
- `id`
- `user_id`
- `type`
- `title`
- `message`
- `read`
- `task_id`
- `related_item_id`
- `created_at`

RLS:
- `SELECT`, `INSERT`, `UPDATE`, `DELETE` only for the owning user

Realtime:
- enabled

#### 4.6 `public.internal_job_tokens`
Purpose: internal credentials for automated system jobs.

Current columns:
- `job_name`
- `token`
- `created_at`
- `updated_at`

RLS:
- enabled
- must not be exposed to the client
- intended only for internal automation

---

### 5. Database functions

#### `public.handle_new_user()`
Creates a profile row in `public.profiles` when a user is created in `auth.users`.

It inserts:
- `id`
- `first_name`
- `last_name`
- `email`

#### `public.handle_user_updated()`
Keeps relevant profile fields in sync from `auth.users` to `public.profiles`.

It updates:
- `email`
- `first_name`
- `last_name`
- `updated_at`

#### `public.cleanup_old_notifications()`
Deletes notifications older than 7 days.

#### `public.invoke_internal_job(target_job_name, target_url)`
Internal cron wrapper used to:
- fetch the job token from `internal_job_tokens`
- build internal headers
- invoke the matching Edge Function

This avoids relying on publicly callable endpoints without validation.

---

### 6. Realtime

Realtime should be enabled for:
- `tasks`
- `notifications`

This supports:
- instant updates when moving tasks between columns
- real-time notification delivery

---

### 7. Active Edge Functions

#### `check-infrastructure`
Purpose:
- check domains stored in `items`
- mark status as `Live` or `Down`
- create `website_down` and `website_recovered` notifications
- localize messages according to `profiles.preferred_language`

Security:
- uses `SUPABASE_SERVICE_ROLE_KEY`
- validates internal cron headers
- should not behave like a public manual endpoint

#### `send-daily-reminders`
Purpose:
- send a daily email summary of pending tasks

Provider:
- Resend

Current sender:
- `InfoManager <noreply@infomanager.lngeneralservices.com>`

Expected verified domain in Resend:
- `infomanager.lngeneralservices.com`

Greeting order:
1. `profiles.first_name + last_name`
2. `auth.users.user_metadata.first_name`
3. local part of the email

Email CTA:
- `https://infomanager.lngeneralservices.com/todo`

Security:
- uses `SUPABASE_SERVICE_ROLE_KEY`
- validates internal cron headers
- should not be used as a public manual endpoint

---

### 8. Automation jobs

#### Infrastructure checks
- frequency: hourly
- current job: `check-infrastructure-hourly`
- goal: run `check-infrastructure` through `public.invoke_internal_job(...)`

#### Notification cleanup
- frequency: daily at 3:00 AM
- current job: `cleanup-old-notifications`
- goal: remove notifications older than 7 days

#### Daily reminder
- frequency: daily at 9:00 AM Venezuela time
- equivalent to `13:00 UTC`
- current job: `daily-task-reminders`
- goal: run `send-daily-reminders` through `public.invoke_internal_job(...)`

---

### 9. Auth and email

#### Recommended Site URL
- `https://infomanager.lngeneralservices.com`

#### Recommended redirect URLs
- `http://localhost:3000/auth/callback`
- `https://infomanager.lngeneralservices.com/auth/callback`

#### Email change flow
Current expected behavior:
- the frontend uses `supabase.auth.updateUser(..., { emailRedirectTo })`
- `emailRedirectTo` points to `/auth/callback`
- the callback handles query params, hash params, `message`, and `token_hash`
- email changes are synced into `public.profiles`

#### Double confirmation
With `Secure email change` enabled:
- Supabase sends confirmation to the current email and the new email
- the change completes only after both links are accepted

---

### 10. Security summary

Current project rule set:
- tables use RLS
- profiles are not openly readable by anonymous users
- automated jobs are protected through internal tokens
- future manual functions should use user authentication, not the internal job channel
- secrets stay in secure environments only
- sensitive values are protected with `ENCRYPTION_KEY`

See also:
- [`security-rules.md`](./security-rules.md)
- [`email-setup-guide.md`](./email-setup-guide.md)
- [`supabase-email-config.md`](./supabase-email-config.md)

---

### 11. Maintenance recommendations

- do not use unverified sender domains in Resend
- keep `preferred_language` functionally aligned with the language selector
- if auth flow changes, review `/auth/callback` too
- if Kanban or notifications change, confirm Realtime remains enabled
- if new Edge Functions are added, explicitly decide whether they are:
  - internal automated jobs
  - manual authenticated actions
  - or shared logic exposed through separate entry points
