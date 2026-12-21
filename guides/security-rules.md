# Security Rules / Reglas de seguridad

Esta guía resume las reglas de seguridad del sistema que sí es seguro documentar a nivel interno del proyecto.

This guide summarizes the system security rules that are safe to document internally for the project.

> Este documento no debe incluir secretos, tokens, claves, valores de entorno ni ejemplos que expongan credenciales reales.
>
> This document must not include secrets, tokens, keys, environment values, or examples that expose real credentials.

---

## Español

### 1. Propósito

Esta guía explica cómo proteger el sistema sin convertir la documentación en un riesgo.
La idea es dejar claras las reglas operativas, los límites de acceso y el uso correcto de Supabase, cifrado y automatizaciones.

---

### 1. Principios generales

#### 1.1 Mínimo privilegio siempre
Cada parte del sistema debe tener solo el acceso estrictamente necesario para hacer su trabajo.

#### 1.2 Separar acceso manual e interno
No mezclar:
- acciones automáticas del sistema
- acciones manuales iniciadas por usuarios
- tareas administrativas o de servicio

#### 1.3 No exponer secretos
Nunca documentar, mostrar en cliente ni registrar en logs:
- API keys
- tokens internos
- service role keys
- valores de `ENCRYPTION_KEY`
- contraseñas
- material cifrado reutilizable si puede facilitar abuso

#### 1.4 RLS es obligatorio
Todas las tablas del proyecto en Supabase deben estar protegidas con **Row Level Security (RLS)**.

---

### 2. Reglas de base de datos

#### 2.1 Toda tabla pública debe tener RLS
Cada tabla del esquema público debe:
- tener RLS habilitado
- definir políticas explícitas
- permitir solo las operaciones realmente necesarias

Operaciones típicas:
- `SELECT`
- `INSERT`
- `UPDATE`
- `DELETE`

Si una operación no debe existir para el usuario, no debe existir una política que la abra.

#### 2.2 Acceso por propietario
Los datos privados o personales deben resolverse con reglas basadas en `auth.uid()`.

Esto aplica especialmente a:
- `profiles`
- `notifications`
- datos personales del usuario
- registros internos asociados a un dueño concreto

#### 2.3 Perfiles sin lectura pública abierta
`public.profiles` no debe quedar expuesta con lectura pública anónima.

La expectativa es:
- lectura autenticada y controlada
- inserción del propio perfil
- actualización del propio perfil
- eliminación del propio perfil cuando corresponda

#### 2.4 Sincronización segura con `auth.users`
Los datos visibles del perfil deben mantenerse sincronizados desde triggers seguros del lado de base de datos.

Estado esperado:
- al crear un usuario, se crea su fila en `public.profiles`
- al actualizar email o metadata relevante, el perfil sincroniza esos cambios

#### 2.5 Tablas internas del sistema
Las tablas pensadas para infraestructura o jobs automáticos no deben quedar accesibles al cliente.

Ejemplo:
- `internal_job_tokens`

Estas tablas deben:
- mantener RLS habilitado
- evitar acceso desde cliente
- quedar restringidas a procesos internos o backend seguro

---

### 3. Reglas de Edge Functions

#### 3.1 Existen dos modelos de autorización

##### A. Jobs automáticos del sistema
Para funciones ejecutadas por cron o automatizaciones internas:
- usar autenticación interna separada
- validar headers internos dedicados
- no depender de sesión de usuario

##### B. Acciones manuales de usuario
Para funciones invocadas desde la app por una persona autenticada:
- usar JWT del usuario
- validar identidad y permisos
- no reutilizar el canal de jobs internos

**Regla clave:** no mezclar ambos modelos sin una razón clara.

#### 3.2 Los jobs internos deben estar protegidos
Las funciones automáticas del sistema deben aceptar solo llamadas internas válidas.

Esto protege procesos como:
- revisiones automáticas de infraestructura
- recordatorios diarios
- otras automatizaciones futuras

#### 3.3 Service role solo del lado seguro
`SUPABASE_SERVICE_ROLE_KEY` y credenciales equivalentes solo pueden vivir en:
- Edge Functions
- backend seguro
- procesos internos controlados

Nunca en:
- frontend
- documentación pública
- ejemplos de cliente

#### 3.4 Logs seguros
Los logs deben servir para depurar, no para filtrar datos sensibles.

Nunca registrar:
- contraseñas
- tokens
- secretos
- texto descifrado innecesario
- payloads completos con datos privados si no hacen falta

Sí registrar, cuando aporte valor:
- contexto funcional
- IDs no sensibles
- resultados agregados
- errores sanitizados

---

### 4. Reglas de cifrado y descifrado

#### 4.1 El cifrado depende de `ENCRYPTION_KEY`
Todo cifrado y descifrado del proyecto debe depender de una clave gestionada como secreto de entorno.

Nunca:
- hardcodear la clave
- copiarla a documentación
- enviarla al cliente

#### 4.2 Cifrar solo lo realmente sensible
El cifrado debe reservarse para campos que lo necesiten de verdad, por ejemplo:
- contraseñas técnicas
- credenciales de base de datos
- secretos operativos similares

#### 4.3 Descifrar solo cuando haga falta
El valor descifrado debe existir:
- solo en contextos autorizados
- durante el menor tiempo posible

Evitar:
- descifrar por comodidad en listados generales
- devolver secretos al cliente sin necesidad real
- registrar datos descifrados en logs o respuestas innecesarias

#### 4.4 No documentar detalles que debiliten el sistema
La documentación puede explicar el propósito del cifrado, pero no debe incluir:
- claves
- secretos reales
- vectores reutilizables
- detalles operativos que faciliten abuso

---

### 5. Frontend y cliente

#### 5.1 El cliente solo usa credenciales públicas permitidas
El frontend solo puede usar claves pensadas para cliente, como la anon/publishable key.

Nunca debe usar:
- service role
- tokens internos
- secretos de cifrado

#### 5.2 El frontend no autoriza de verdad
Ocultar botones o rutas puede mejorar UX, pero no sustituye controles reales.

La autorización real debe vivir en:
- RLS
- backend seguro
- Edge Functions
- validaciones del lado servidor

---

### 6. Emails y notificaciones

#### 6.1 Localización sin fuga de datos
Los correos y notificaciones pueden personalizar idioma y saludo, pero no deben incluir más información de la necesaria.

Evitar:
- secretos técnicos por email
- credenciales en texto plano
- detalles internos innecesarios de infraestructura

#### 6.2 Automatizaciones con destinatario correcto
Los mensajes automáticos deben enviarse solo al usuario correcto según relaciones y permisos definidos en base de datos.

---

### 7. Checklist rápido

Antes de cerrar un cambio con impacto en seguridad, revisar:

- [ ] la tabla nueva o modificada tiene RLS habilitado
- [ ] las políticas permiten solo lo necesario
- [ ] no quedó lectura pública accidental en datos privados
- [ ] las Edge Functions distinguen entre usuario autenticado y job interno
- [ ] no se exponen secretos en cliente, docs ni logs
- [ ] el cifrado usa `ENCRYPTION_KEY` fuera del código fuente
- [ ] no se devuelven ni registran valores sensibles sin necesidad
- [ ] emails y notificaciones no filtran información privada

---

### 8. Resumen operativo

La política de seguridad del proyecto se basa en:
- RLS obligatorio
- acceso por propietario para datos privados
- perfiles protegidos
- sincronización segura entre `auth.users` y `public.profiles`
- separación entre jobs internos y acciones manuales autenticadas
- secretos solo en entornos seguros
- cifrado con `ENCRYPTION_KEY` para datos sensibles persistidos
- logs, correos y documentación sin exposición crítica

---

## English

### 1. Purpose

This guide explains how to protect the system without turning the documentation itself into a security problem.
It defines the main operating rules, access boundaries, and the correct use of Supabase, encryption, and internal automation.

---

### 1. General principles

#### 1.1 Least privilege first
Every part of the system should have only the access it truly needs.

#### 1.2 Keep manual and internal access separate
Do not mix:
- automated system actions
- manual user-triggered actions
- administrative or service workflows

#### 1.3 Never expose secrets
Do not document, send to the client, or log:
- API keys
- internal tokens
- service role keys
- `ENCRYPTION_KEY` values
- passwords
- reusable encrypted material if it increases risk

#### 1.4 RLS is mandatory
All relevant project tables in Supabase must be protected with **Row Level Security (RLS)**.

---

### 2. Database rules

#### 2.1 Every public table must use RLS
Each public table should:
- have RLS enabled
- define explicit policies
- allow only the operations it really needs

Typical operations:
- `SELECT`
- `INSERT`
- `UPDATE`
- `DELETE`

If an operation should not be available, no policy should open it.

#### 2.2 Owner-based access
Private or personal data should normally be protected with rules based on `auth.uid()`.

This is especially relevant for:
- `profiles`
- `notifications`
- personal user data
- owner-scoped records

#### 2.3 No open public profile reads
`public.profiles` should not be openly readable by anonymous users.

Expected access shape:
- controlled authenticated reads
- self insert
- self update
- self delete when appropriate

#### 2.4 Safe sync with `auth.users`
Visible profile data should stay aligned through safe database triggers.

Expected behavior:
- a profile row is created when a user is created
- relevant email and metadata updates stay synced

#### 2.5 Internal system tables stay internal
Infrastructure tables or automated-job tables must not be exposed to the client.

Example:
- `internal_job_tokens`

They should:
- keep RLS enabled
- avoid client access
- remain restricted to secure backend processes

---

### 3. Edge Function rules

#### 3.1 There are two authorization models

##### A. Internal automated jobs
For cron-driven or internally scheduled functions:
- use separate internal authentication
- validate dedicated internal headers
- do not depend on a user session

##### B. Manual authenticated actions
For functions triggered from the app by a signed-in user:
- use the user's JWT
- validate identity and permissions
- do not reuse the internal-job channel

**Key rule:** do not blend both models unless there is a very clear reason.

#### 3.2 Internal jobs must be protected
Automated system functions should only accept valid internal calls.

This protects workflows such as:
- infrastructure checks
- daily reminders
- future scheduled automations

#### 3.3 Service role stays server-side
`SUPABASE_SERVICE_ROLE_KEY` and similar high-privilege credentials should only exist in:
- Edge Functions
- secure backend code
- controlled internal processes

Never in:
- frontend code
- public documentation
- client examples

#### 3.4 Safe logging
Logs should help debugging without leaking sensitive data.

Never log:
- passwords
- tokens
- secrets
- unnecessary decrypted values
- oversized private payloads that are not needed

Prefer logging:
- functional context
- non-sensitive IDs
- aggregate results
- sanitized errors

---

### 4. Encryption and decryption rules

#### 4.1 Encryption depends on `ENCRYPTION_KEY`
All encryption and decryption must rely on a secret environment key.

Never:
- hardcode it
- copy it into docs
- send it to the client

#### 4.2 Encrypt only what truly needs protection
Encryption should be used for truly sensitive stored values, such as:
- technical passwords
- database credentials
- similar operational secrets

#### 4.3 Decrypt only when needed
A decrypted value should exist:
- only in authorized contexts
- for the shortest time possible

Avoid:
- decrypting broadly for convenience
- returning secrets to the client without a real need
- logging decrypted values

#### 4.4 Do not document weakening details
Docs may explain the purpose of encryption, but must not include:
- keys
- real secrets
- reusable vectors
- operational details that make abuse easier

---

### 5. Frontend and client rules

#### 5.1 The client only uses allowed public credentials
The frontend may only use credentials intended for client use, such as the anon/publishable key.

It must never use:
- service role credentials
- internal system tokens
- encryption secrets

#### 5.2 Frontend visibility is not real authorization
Hiding buttons or routes can improve UX, but it is not security.

Real authorization must live in:
- RLS
- secure backend code
- Edge Functions
- server-side validation

---

### 6. Emails and notifications

#### 6.1 Localization without data leakage
Emails and notifications may personalize language and greetings, but they should not reveal more than necessary.

Avoid:
- technical secrets by email
- plaintext credentials
- unnecessary internal infrastructure details

#### 6.2 Automated messages must target the right user
Automatic reminders and alerts must go only to the correct user according to the database relationships and permissions.

---

### 7. Quick checklist

Before closing a security-sensitive change, confirm that:

- [ ] the new or updated table has RLS enabled
- [ ] policies only allow what is needed
- [ ] private data did not accidentally become public
- [ ] Edge Functions clearly separate authenticated users from internal jobs
- [ ] no secrets are exposed in client code, docs, or logs
- [ ] encryption uses `ENCRYPTION_KEY` outside source control
- [ ] sensitive values are not returned or logged without a real reason
- [ ] emails and notifications do not leak private information

---

### 8. Operational summary

The project's security model is based on:
- mandatory RLS
- owner-based access for private data
- protected profiles
- safe sync between `auth.users` and `public.profiles`
- separation between internal jobs and manual authenticated actions
- secrets living only in secure environments
- `ENCRYPTION_KEY` for stored sensitive data
- logs, emails, and docs that avoid critical exposure
