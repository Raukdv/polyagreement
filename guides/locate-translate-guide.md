# Locate & Translate Guide / Guía de Locate & Translate

Esta guía define cómo debemos revisar, localizar y normalizar el lenguaje visible del sistema cuando trabajamos en copy bilingüe, i18n, correos, notificaciones y documentación funcional.

This guide explains how we review, localize, and normalize user-facing language across bilingual copy, i18n, emails, notifications, and functional documentation.

> Objetivo / Goal: mantener una terminología clara, consistente y estable entre español e inglés sin romper términos técnicos internos que ya forman parte del producto.

---

## Español

### 1. Propósito

Esta guía establece cómo mantener una terminología clara y coherente entre español e inglés sin romper decisiones técnicas ya fijadas por el producto.

En InfoManager, **Locate & Translate** no es solo traducir texto literal.
También implica:
- localizar el tono al contexto del usuario
- mantener coherencia terminológica entre módulos
- evitar mezclar tecnicismos innecesariamente
- respetar decisiones previas del producto
- revisar frontend, backend, correos y documentación relacionada

---

### 2. Principios base

#### 2.1 La consistencia importa más que la traducción literal
Si dos textos significan lo mismo, deben usar la misma familia terminológica.

#### 2.2 No traducir por costumbre si el producto ya fijó un término
Algunos términos pueden quedarse en inglés por decisión de producto o por uso técnico.

#### 2.3 Revisar el flujo completo
Una pasada de Locate & Translate no debe quedarse solo en el componente visible.
También debe revisar:
- interfaz
- toasts
- notificaciones
- correos
- callbacks y mensajes del sistema
- documentación afectada

#### 2.4 Mantener un tono claro y natural
Especialmente en español, es mejor priorizar frases naturales que traducciones rígidas o demasiado literales.

---

### 3. Reglas terminológicas acordadas

#### 3.1 `item / items`
**Regla:** no cambiar `item/items` como término técnico interno del producto salvo nueva decisión explícita.

**Motivo:**
- forma parte del modelo
- aparece en varias capas del sistema
- una traducción parcial rompería consistencia técnica

**Aplicación:**
- permitido en tipos, modelos y nomenclatura técnica
- evitar traducirlo a veces sí y a veces no

#### 3.2 `record / records` ↔ `registro / registros`
Para copy visible al usuario, usar:
- **English:** `Record / Records`
- **Español:** `Registro / Registros`

**Usarlo en:**
- botones
- empty states
- encabezados de listas
- confirmaciones de borrado
- mensajes de creación y edición

**Ejemplos correctos:**
- `Create record`
- `No records yet`
- `Crear registro`
- `Sin registros`

#### 3.3 `sync` ↔ `sincronizar`
La familia terminológica de sincronización queda así:
- **English:** `Sync`
- **Español:** `Sincronizar`

En español también se puede usar:
- `Actualizar estado`
- `Actualizar estados`

**Usarlo en:**
- acciones manuales de actualización
- menús de acciones
- descripciones de refresco de estado
- funciones o flujos visibles relacionados con Supabase y sincronización

**Evitar:**
- alternar sin criterio entre `Sincronizar`, `Refrescar`, `Comprobar` y `Verificar` para la misma acción visible

#### 3.4 `storage` ↔ `almacenamiento`
La terminología principal queda así:
- **English:** `Storage`
- **Español:** `Almacenamiento`

`Persistencia` se reserva para contexto técnico o descriptivo, por ejemplo:
- documentación
- capacidades del sistema
- descripciones de arquitectura

**En copy visible preferir:**
- `Storage settings`
- `Storage`
- `Configuración de almacenamiento`
- `Almacenamiento`

#### 3.5 Capitalización y tono en español
Usar español natural, sobrio y consistente.

**Preferencias acordadas:**
- `Crear registro`
- `Guardar cambios`
- `Correo electrónico`
- `Recordatorio diario`

**Evitar:**
- frases artificiales o demasiado literales
- mayúsculas innecesarias
- mezcla arbitraria de inglés y español en copy visible

#### 3.6 `Infra / Infrastructure / Infraestructura`
`Infra` puede mantenerse como etiqueta corta o visual.
Para copy más explícito, usar:
- `Infrastructure`
- `Infraestructura`

Si en el futuro se redefine este término, el cambio debe aplicarse globalmente y de forma coherente.

---

### 4. Ámbitos que siempre deben revisarse

Cuando se pida una revisión completa, comprobar como mínimo:

#### Frontend
- locales `en` y `es`
- labels de formularios
- diálogos
- empty states
- menús y toasts

#### Backend con texto visible
- Edge Functions que creen mensajes o notificaciones
- títulos y mensajes automáticos
- textos de correos

#### Correos
- asunto
- preheader
- greeting
- CTA
- pie del correo
- consistencia con el idioma preferido del perfil

#### Documentación de producto
- guías funcionales impactadas por el cambio terminológico

---

### 5. Checklist de revisión

Antes de cerrar una pasada de Locate & Translate, verificar:
- [ ] el término visible es consistente en `en` y `es`
- [ ] no se cambió un término técnico interno sin decisión explícita
- [ ] frontend y backend usan la misma familia terminológica
- [ ] correos y notificaciones respetan el idioma esperado
- [ ] no quedaron mezclas innecesarias de inglés y español
- [ ] la redacción en español suena natural

---

### 6. Qué no hacer

- no traducir nombres de tablas, tipos o funciones por estética
- no mezclar `record`, `item`, `entry`, `registro` y `elemento` para el mismo concepto visible
- no introducir sinónimos nuevos si no resuelven un problema real
- no asumir que un cambio en locales cubre también correos o notificaciones backend

---

### 7. Resumen operativo

La política actual de Locate & Translate en InfoManager es:
- mantener `item/items` como término técnico establecido
- usar `Record / Records` y `Registro / Registros` para copy visible
- usar `Sync` y `Sincronizar` como familia principal de sincronización
- usar `Storage` y `Almacenamiento` como términos visibles principales
- reservar `Persistencia` para contexto técnico o descriptivo
- revisar también backend, correos y documentación cuando se haga una pasada completa

---

## English

### 1. Purpose

This guide defines how to keep terminology clear and consistent across Spanish and English without breaking technical decisions already established by the product.

In InfoManager, **Locate & Translate** is not only about literal translation.
It also means:
- adapting tone to the user's context
- keeping terminology consistent across modules
- avoiding unnecessary technical wording in visible copy
- respecting previous product decisions
- reviewing frontend, backend, emails, and related documentation

---

### 2. Core principles

#### 2.1 Consistency matters more than literal translation
If two pieces of copy mean the same thing, they should belong to the same terminology family.

#### 2.2 Do not translate a term just by habit
Some terms may stay in English because of product decisions or technical usage.

#### 2.3 Review the full flow
A Locate & Translate pass should not stop at the visible component.
It should also cover:
- interface copy
- toasts
- notifications
- emails
- callbacks and system messages
- affected documentation

#### 2.4 Keep the tone clear and natural
Especially in Spanish, natural phrasing should win over rigid literal translation.

---

### 3. Agreed terminology rules

#### 3.1 `item / items`
**Rule:** do not change `item/items` as an internal technical product term unless there is a new explicit decision.

**Why:**
- it is part of the domain model
- it appears across multiple layers of the system
- partial translation would break technical consistency

**Application:**
- allowed in types, models, and technical naming
- avoid translating it inconsistently

#### 3.2 `record / records` ↔ `registro / registros`
For visible user-facing copy, use:
- **English:** `Record / Records`
- **Español:** `Registro / Registros`

**Use it in:**
- buttons
- empty states
- list headings
- delete confirmations
- creation and editing messages

**Correct examples:**
- `Create record`
- `No records yet`
- `Crear registro`
- `Sin registros`

#### 3.3 `sync` ↔ `sincronizar`
The preferred terminology family is:
- **English:** `Sync`
- **Español:** `Sincronizar`

Spanish result-oriented alternatives may also include:
- `Actualizar estado`
- `Actualizar estados`

**Use it in:**
- manual refresh actions
- action menus
- status refresh descriptions
- visible Supabase-related sync flows

**Avoid:**
- switching randomly between `Sincronizar`, `Refrescar`, `Comprobar`, and `Verificar` for the same visible action

#### 3.4 `storage` ↔ `almacenamiento`
The main terminology should be:
- **English:** `Storage`
- **Español:** `Almacenamiento`

`Persistencia` should be reserved for technical or descriptive contexts such as:
- documentation
- system capabilities
- architecture descriptions

**In visible copy prefer:**
- `Storage settings`
- `Storage`
- `Configuración de almacenamiento`
- `Almacenamiento`

#### 3.5 Capitalization and tone in Spanish
Spanish copy should stay natural, calm, and consistent.

**Approved examples:**
- `Crear registro`
- `Guardar cambios`
- `Correo electrónico`
- `Recordatorio diario`

**Avoid:**
- artificial or overly literal phrases
- unnecessary capitalization
- arbitrary English/Spanish mixing in visible copy

#### 3.6 `Infra / Infrastructure / Infraestructura`
`Infra` may remain as a short visual label.
For more explicit copy, use:
- `Infrastructure`
- `Infraestructura`

If this term is revised in the future, the change should be applied globally and consistently.

---

### 4. Areas that must always be reviewed

When a full review is requested, check at least:

#### Frontend
- `en` and `es` locales
- form labels
- dialogs
- empty states
- menus and toasts

#### Backend with visible text
- Edge Functions that generate messages or notifications
- automatic titles and messages
- email text

#### Emails
- subject
- preheader
- greeting
- CTA
- footer
- consistency with the profile preferred language

#### Product documentation
- functional guides affected by the terminology change

---

### 5. Review checklist

Before closing a Locate & Translate pass, confirm that:
- [ ] visible terminology is consistent in `en` and `es`
- [ ] no internal technical term was changed without explicit approval
- [ ] frontend and backend use the same terminology family
- [ ] emails and notifications respect the expected language
- [ ] unnecessary English/Spanish mixing was removed
- [ ] the Spanish wording sounds natural

---

### 6. What not to do

- do not translate table, type, or function names for aesthetic reasons
- do not mix `record`, `item`, `entry`, `registro`, and `elemento` for the same visible concept
- do not introduce new synonyms unless they solve a real problem
- do not assume a locale-file change automatically covers backend emails or notifications

---

### 7. Operational summary

The current Locate & Translate policy in InfoManager is:
- keep `item/items` as an established technical term
- use `Record / Records` and `Registro / Registros` for visible copy
- use `Sync` and `Sincronizar` as the main synchronization family
- use `Storage` and `Almacenamiento` as the main visible terms
- reserve `Persistencia` for technical or descriptive contexts
- review backend text, emails, and documentation during full terminology passes