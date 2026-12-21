# Daily Email Guide with Resend / Guía de correos diarios con Resend

Esta guía describe el flujo real de recordatorios diarios del proyecto.

This guide documents the real daily reminder email flow used in the project.

---

## Español

### 1. Propósito

Esta guía documenta cómo funciona el recordatorio diario del proyecto y qué parte del sistema depende realmente de Resend.

Resend se usa **solo** para los recordatorios diarios de tareas enviados por la Edge Function:
- `supabase/functions/send-daily-reminders/index.ts`

No se usa para:
- signup
- login mágico
- reset password
- confirmación de cambio de email

Esos correos los sigue enviando **Supabase Auth**.

---

### 2. Configuración correcta actual

- **Proveedor:** Resend
- **Secret requerido en Supabase:** `RESEND_API_KEY`
- **Dominio verificado esperado:** `infomanager.lngeneralservices.com`
- **Sender actual:** `InfoManager <noreply@infomanager.lngeneralservices.com>`

---

### 3. Qué hace el reminder

Cada correo diario:
- busca usuarios con tareas `todo` o `in_progress`
- reúne tareas donde el usuario sea creador o asignado
- resuelve el idioma desde `profiles.preferred_language`
- construye HTML en la propia Edge Function
- envía el resumen usando Resend

---

### 4. Cómo obtiene el nombre del saludo

Orden actual:
1. `profiles.first_name + last_name`
2. `auth.users.user_metadata.first_name`
3. texto antes de `@` del email

---

### 5. Link principal del correo

El botón del correo lleva a:
- `https://infomanager.lngeneralservices.com/todo`

---

### 6. Frecuencia

Programado para:
- **9:00 AM hora Venezuela**
- equivalente a **13:00 UTC**

Job actual:
- `daily-task-reminders`

---

### 7. Seguridad del reminder

El reminder diario es una **automatización interna**.
No debe tratarse como una API pública de usuario.

#### Estado actual esperado
- el cron no llama la function con un flujo abierto al público
- el cron usa `public.invoke_internal_job(...)`
- la function valida headers internos
- los tokens internos viven en `public.internal_job_tokens`
- el cliente no debe conocer ni usar esos tokens

#### Regla conceptual
- **automático = autenticación interna**
- **manual = JWT de usuario autenticado**

La function `send-daily-reminders` pertenece a la categoría **automática**.

---

### 8. Requisitos para que funcione

#### 8.1 Secret cargado
En Supabase debe existir:
- `RESEND_API_KEY`

#### 8.2 Dominio verificado en Resend
Debe estar verificado el dominio exacto usado por el sender:
- `infomanager.lngeneralservices.com`

Si Resend reporta un error tipo:
- `domain is not verified`

hay que revisar que el sender y el dominio verificado coincidan exactamente.

#### 8.3 Usuarios con email válido
La función obtiene el correo desde `auth.users`.
Si el usuario no tiene email, no se envía recordatorio.

#### 8.4 Perfiles sincronizados
Para un saludo e idioma correctos:
- `profiles.email` debe mantenerse alineado con `auth.users.email`
- `preferred_language` debe existir en `public.profiles`

---

### 9. Problemas ya resueltos en este proyecto

#### 9.1 Sender incorrecto
Antes se intentaba enviar desde:
- `noreply@infomanager.app`

Eso fallaba porque ese dominio no estaba verificado.

Ahora se envía desde:
- `noreply@infomanager.lngeneralservices.com`

#### 9.2 Link del botón del correo
Antes apuntaba a la URL de Supabase.
Ahora apunta al dominio real de la app.

#### 9.3 Filtro de tareas pendientes
La selección de tareas pendientes fue ajustada para trabajar explícitamente con:
- `todo`
- `in_progress`

#### 9.4 Protección del job automático
La function ya no debe quedar dependiente de una invocación abierta por URL sin validación interna.

---

### 10. Contenido del email

El HTML del reminder está hardcodeado en código y no en una plantilla externa.
Incluye:
- saludo personalizado
- conteo de tareas pendientes
- agrupación por prioridad
- título y descripción
- etiquetas
- botón para abrir el tablero

---

### 11. Dónde editarlo

Archivo:
- `supabase/functions/send-daily-reminders/index.ts`

Zonas importantes:
- autorización del job interno
- lógica principal del envío
- copy bilingüe
- `generateEmailHtml(...)`

---

### 12. Prueba manual recomendada

Para validarlo, ejecuta la función desde el panel de Edge Functions o espera el cron diario y revisa los logs.

Si falla, los primeros puntos a revisar son:
1. `RESEND_API_KEY`
2. dominio verificado en Resend
3. sender usado en el código
4. email del usuario en `auth.users`
5. existencia del token interno del job automático
6. logs de la Edge Function

---

### 13. Regla de mantenimiento

Si en el futuro se crea una función de correo iniciada por el usuario, **no debe reutilizar el mismo canal de autorización del reminder automático**.

La recomendación es:
- reminder automático → autenticación interna
- correos manuales del usuario → JWT autenticado

---

## English

### 1. Purpose

This guide documents how the project's daily reminder flow works and which part of the system actually depends on Resend.

Resend is used **only** for daily task reminder emails sent by this Edge Function:
- `supabase/functions/send-daily-reminders/index.ts`

It is not used for:
- signup
- magic login
- password reset
- email change confirmation

Those emails are still sent by **Supabase Auth**.

---

### 2. Current expected configuration

- **Provider:** Resend
- **Required secret in Supabase:** `RESEND_API_KEY`
- **Expected verified domain:** `infomanager.lngeneralservices.com`
- **Current sender:** `InfoManager <noreply@infomanager.lngeneralservices.com>`

---

### 3. What the reminder does

Each daily email:
- finds users with `todo` or `in_progress` tasks
- collects tasks where the user is the creator or assignee
- resolves language from `profiles.preferred_language`
- builds the HTML inside the Edge Function itself
- sends the summary through Resend

---

### 4. How the greeting name is resolved

Current fallback order:
1. `profiles.first_name + last_name`
2. `auth.users.user_metadata.first_name`
3. the email local part before `@`

---

### 5. Main email link

The main button links to:
- `https://infomanager.lngeneralservices.com/todo`

---

### 6. Frequency

Scheduled for:
- **9:00 AM Venezuela time**
- equivalent to **13:00 UTC**

Current job:
- `daily-task-reminders`

---

### 7. Reminder security

The daily reminder is an **internal automation**.
It should not be treated as a public user-facing API.

#### Expected current state
- cron does not call the function through an open public flow
- cron uses `public.invoke_internal_job(...)`
- the function validates internal headers
- internal tokens live in `public.internal_job_tokens`
- the client must not know or use those tokens

#### Conceptual rule
- **automatic = internal authentication**
- **manual = authenticated user JWT**

`send-daily-reminders` belongs to the **automatic** category.

---

### 8. Requirements for it to work

#### 8.1 Secret is present
Supabase must contain:
- `RESEND_API_KEY`

#### 8.2 Verified domain in Resend
The exact domain used by the sender must be verified:
- `infomanager.lngeneralservices.com`

If Resend reports an error like:
- `domain is not verified`

check that the sender and the verified domain match exactly.

#### 8.3 Users need a valid email
The function gets the address from `auth.users`.
If the user has no email, no reminder is sent.

#### 8.4 Profiles should stay synced
For correct greetings and language:
- `profiles.email` should stay aligned with `auth.users.email`
- `preferred_language` should exist in `public.profiles`

---

### 9. Issues already fixed in this project

#### 9.1 Wrong sender domain
The project previously tried to send from:
- `noreply@infomanager.app`

That failed because the domain was not verified.

Now it sends from:
- `noreply@infomanager.lngeneralservices.com`

#### 9.2 Wrong email button link
The button used to point to the Supabase URL.
Now it points to the real app domain.

#### 9.3 Pending-task filter
The pending-task selection was adjusted to explicitly use:
- `todo`
- `in_progress`

#### 9.4 Automatic job protection
The function should no longer depend on a publicly callable URL without internal validation.

---

### 10. Email content

The reminder HTML is hardcoded in code rather than managed in an external template.
It includes:
- a personalized greeting
- pending task counts
- priority grouping
- title and description
- labels
- a button to open the board

---

### 11. Where to edit it

File:
- `supabase/functions/send-daily-reminders/index.ts`

Important areas:
- internal job authorization
- main send logic
- bilingual copy
- `generateEmailHtml(...)`

---

### 12. Recommended manual test

To validate it, run the function from the Edge Functions panel or wait for the daily cron and inspect the logs.

If it fails, the first points to check are:
1. `RESEND_API_KEY`
2. verified domain in Resend
3. sender used in code
4. the user's email in `auth.users`
5. existence of the internal token for the automatic job
6. Edge Function logs

---

### 13. Maintenance rule

If a user-triggered email function is created in the future, **it should not reuse the automatic reminder authorization channel**.

Recommended pattern:
- automatic reminders → internal authentication
- user-triggered emails → authenticated JWT