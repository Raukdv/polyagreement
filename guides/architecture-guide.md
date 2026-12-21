# Master Architecture Guide / Guía maestra de arquitectura

Esta guía conecta la arquitectura funcional del proyecto entre **Supabase**, **seguridad** e **i18n / Locate & Translate**.

This guide connects the project's functional architecture across **Supabase**, **security**, and **i18n / Locate & Translate**.

---

## Español

### 1. Propósito

Esta guía resume cómo encajan entre sí:
- la base de datos y autenticación en Supabase
- las reglas de seguridad del sistema
- la localización del producto en español e inglés

La idea es que cualquier cambio importante se pueda validar desde una sola guía antes de tocar código o documentación especializada.

---

### 1. Capas principales del sistema

#### A. Cliente / App
Responsable de:
- renderizar la interfaz
- mostrar copy localizado
- consumir Supabase con credenciales públicas permitidas
- respetar permisos reales definidos en backend y RLS

El frontend **no** debe ser la fuente final de autorización.

#### B. Supabase
Responsable de:
- autenticación de usuarios
- base de datos y RLS
- Realtime para tareas y notificaciones
- funciones SQL y automatizaciones programadas
- Edge Functions para procesos de backend

#### C. Lógica de seguridad
Responsable de:
- separar acceso manual de usuario vs jobs internos automáticos
- proteger tablas mediante RLS
- restringir uso de secretos a contextos seguros
- controlar cifrado y descifrado de datos sensibles

#### D. Capa de localización
Responsable de:
- mantener consistencia entre `es` y `en`
- alinear interfaz, correos, notificaciones y backend
- aplicar reglas de Locate & Translate sin romper términos técnicos internos

---

### 2. Cómo se conectan Supabase, seguridad e i18n

#### Supabase como núcleo operativo
Supabase centraliza:
- usuarios autenticados
- tablas como `items`, `website_assignments`, `profiles`, `tasks`, `notifications`
- triggers y funciones SQL
- Edge Functions automáticas como reminders o checks de infraestructura

#### Seguridad como frontera de acceso
La seguridad define **quién puede hacer qué**:
- RLS controla acceso a datos
- Edge Functions distinguen entre jobs internos y acciones manuales autenticadas
- secretos como `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY` y `ENCRYPTION_KEY` se usan solo en contextos seguros

#### i18n como capa transversal
La localización atraviesa todo el sistema:
- la UI usa locales `es` y `en`
- los correos automáticos deben respetar `profiles.preferred_language`
- las notificaciones generadas en backend deben usar el idioma correcto
- la documentación funcional debe mantener la terminología acordada

---

### 3. Reglas de arquitectura que no deben romperse

#### 1. Seguridad primero en datos
Toda tabla del esquema público debe:
- tener RLS habilitado
- usar políticas explícitas
- evitar lectura pública accidental de datos privados

#### 2. Separación de modelos de autorización
Hay dos modelos distintos:

- **Manual autenticado** → acciones iniciadas por usuario con JWT
- **Automático interno** → cron/jobs protegidos con mecanismo interno

No deben mezclarse sin una razón clara.

#### 3. El frontend no sustituye la seguridad real
Ocultar botones o secciones no basta.
La seguridad real vive en:
- RLS
- backend seguro
- Edge Functions
- validaciones servidor

#### 4. La localización no es solo frontend
Todo texto visible debe revisarse en:
- UI
- correos
- notificaciones
- respuestas backend visibles al usuario
- documentación afectada

#### 5. Términos técnicos internos no se traducen sin decisión explícita
Ejemplo actual:
- `item/items` se mantiene como término técnico interno
- `Record / Records` y `Registro / Registros` se usan para copy visible

---

### 4. Flujo arquitectónico simplificado

#### Usuario autenticado
1. inicia sesión con Supabase Auth
2. la app obtiene su sesión
3. el acceso a datos queda limitado por RLS
4. la UI muestra texto según idioma activo
5. tareas, perfiles y notificaciones se resuelven con reglas de negocio y seguridad

#### Job automático del sistema
1. cron dispara una función interna
2. la invocación usa credenciales internas del sistema
3. la Edge Function valida el origen interno
4. la función consulta o modifica datos con permisos seguros
5. si genera contenido visible, debe localizarlo según el usuario afectado

---

### 5. Componentes clave y su responsabilidad

#### `public.profiles`
Centraliza:
- nombre visible
- email sincronizado
- `preferred_language`

Es un punto de unión entre:
- auth
- notificaciones
- correos
- personalización del idioma

#### `public.tasks`
Gestiona:
- tablero Kanban
- asignaciones
- prioridades
- estados visibles en app y emails

#### `public.notifications`
Gestiona:
- eventos visibles al usuario
- reglas de lectura
- mensajes generados por tareas o infraestructura

#### `public.internal_job_tokens`
Gestiona:
- autorización de jobs automáticos internos

No debe exponerse al cliente.

---

### 6. Cifrado dentro de la arquitectura

El cifrado se usa para datos sensibles persistidos, por ejemplo:
- contraseñas técnicas
- credenciales operativas
- campos que no deben almacenarse en texto plano

Reglas base:
- usar `ENCRYPTION_KEY` como secreto de entorno
- no exponer claves ni valores cifrados de forma insegura
- descifrar solo en contextos autorizados y durante el menor tiempo posible

---

### 7. Reglas de documentación relacionadas

Cuando cambie algo importante, revisar estas guías:

- [`supabase-setup.md`](./supabase-setup.md) → estado real de tablas, funciones y cron
- [`security-rules.md`](./security-rules.md) → reglas de seguridad y cifrado
- [`locate-translate-guide.md`](./locate-translate-guide.md) → terminología e i18n
- [`email-setup-guide.md`](./email-setup-guide.md) → reminders por Resend
- [`supabase-email-config.md`](./supabase-email-config.md) → auth emails y callback

---

### 8. Checklist para cambios arquitectónicos

Antes de cerrar un cambio con impacto transversal, revisar:

- [ ] la tabla o función nueva respeta RLS y permisos
- [ ] la autorización está claramente separada entre usuario y job interno
- [ ] no se expone ningún secreto en cliente, logs o docs
- [ ] el cambio respeta `preferred_language` cuando genera texto visible
- [ ] la terminología coincide con Locate & Translate
- [ ] la guía específica afectada también fue actualizada

---

## English

### 1. Purpose

This guide explains how three cross-cutting concerns fit together in InfoManager:
- Supabase as the backend platform
- security as the access-control boundary
- i18n / Locate & Translate as the user-facing language layer

It is meant to be the top-level architectural map for future changes.

---

### 1. Main system layers

#### A. Client / App
Responsible for:
- rendering the UI
- showing localized copy
- using only safe public credentials
- respecting backend and RLS permissions

The frontend must never be treated as the final security layer.

#### B. Supabase
Responsible for:
- authentication
- database tables and RLS
- Realtime features
- SQL functions and scheduled jobs
- Edge Functions for backend workflows

#### C. Security layer
Responsible for:
- separating manual user access from internal automated jobs
- protecting data with RLS
- keeping secrets in secure environments only
- controlling encryption and decryption of sensitive values

#### D. Localization layer
Responsible for:
- keeping Spanish and English terminology aligned
- ensuring consistency across UI, emails, notifications, and backend-generated text
- preserving approved product terminology

---

### 2. How Supabase, security, and i18n connect

#### Supabase is the operational core
Supabase centralizes:
- authenticated users
- core tables such as `items`, `website_assignments`, `profiles`, `tasks`, and `notifications`
- triggers and SQL functions
- automated Edge Functions like infrastructure checks and daily reminders

#### Security defines access boundaries
Security determines who can do what:
- RLS protects data access
- Edge Functions must distinguish internal jobs from manual authenticated actions
- secrets such as `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, and `ENCRYPTION_KEY` must remain server-side

#### i18n is a cross-cutting layer
Localization affects the whole product:
- UI translations
- backend-generated notifications
- reminder emails
- terminology used in project documentation

---

### 3. Architectural rules that should not be broken

1. Every public table must use RLS with explicit policies.
2. Internal cron jobs and manual authenticated actions must use separate authorization models.
3. Frontend visibility rules are not a substitute for real authorization.
4. Localization must be reviewed beyond the UI, including backend text and emails.
5. Technical product terms should not be translated without an explicit decision.

---

### 4. Simplified flow

#### Authenticated user flow
1. the user signs in with Supabase Auth
2. the app receives the session
3. RLS limits data access
4. UI copy follows the active language
5. tasks, profiles, and notifications follow business and security rules

#### Automated system job flow
1. a scheduled job triggers an internal process
2. the invocation uses internal credentials
3. the Edge Function validates the internal request
4. secure backend logic reads or writes data
5. any visible text must be localized for the affected user

---

### 5. Key architectural junctions

#### `public.profiles`
This table connects:
- authentication identity
- visible user data
- preferred language
- notification and email personalization

#### `public.notifications`
This table connects:
- backend events
- user-visible messages
- read state and alert history

#### `public.internal_job_tokens`
This table supports internal automated authorization and must never be exposed to the client.

---

### 6. Documentation map

Use these guides together:
- [`supabase-setup.md`](./supabase-setup.md)
- [`security-rules.md`](./security-rules.md)
- [`locate-translate-guide.md`](./locate-translate-guide.md)
- [`email-setup-guide.md`](./email-setup-guide.md)
- [`supabase-email-config.md`](./supabase-email-config.md)

---

### 7. Review checklist

Before closing an architectural change, confirm that:
- [ ] access control is still correct
- [ ] secrets remain server-side only
- [ ] localization covers all user-facing surfaces
- [ ] terminology matches the Locate & Translate rules
- [ ] the affected detailed guide was updated too