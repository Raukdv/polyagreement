# Notification Rules / Reglas del sistema de notificaciones

Este documento define **cuándo se debe crear una notificación**, **quién la recibe**, **cuándo debe marcarse como leída** y **qué eventos conviene ignorar** para evitar ruido.

This document defines **when a notification should be created**, **who should receive it**, **when it should be marked as read**, and **which events should be ignored** to avoid noise.

---

## Español

### 1. Propósito

Esta guía fija las reglas del sistema de notificaciones para que los avisos sean útiles, claros y no generen ruido innecesario.

El sistema de notificaciones de InfoManager debe servir para:
- avisar eventos relevantes que requieren atención
- evitar ruido por cambios menores
- priorizar eventos accionables
- mantener una experiencia clara en campana e historial

---

### 2. Principios de diseño

#### 2.1 Notificar solo eventos significativos
No todo cambio merece una notificación.

#### 2.2 No notificar acciones que el propio usuario ejecutó para sí mismo
Si yo mismo hice la acción y no aporta contexto nuevo, no necesito una notificación.

#### 2.3 Evitar duplicados
Si un evento equivalente ya fue notificado recientemente y sigue vigente, no conviene crear otro igual.

#### 2.4 Separar eventos accionables de informativos
Algunos eventos requieren reacción inmediata y otros solo sirven como contexto.

---

### 3. Clasificación recomendada

#### Accionables
Eventos que el usuario probablemente debe revisar pronto:
- tarea asignada
- tarea reasignada
- website down
- tarea vencida (si existe en el futuro)
- bloqueo o incidencia importante

#### Informativas
Eventos útiles, pero no urgentes:
- tarea completada
- tarea actualizada
- website recovered

---

### 4. Matriz de reglas

| Evento | ¿Debe notificar? | Destinatario | Condición | Auto-leído | Expiración sugerida | Prioridad |
|---|---|---|---|---|---|---|
| `task_assigned` | Sí | Usuario asignado | La tarea se crea y se asigna a otro usuario distinto del creador | Al abrir la tarea o al hacer clic en la notificación | 14 días | Alta |
| `task_reassigned` | Sí | Nuevo usuario asignado | La tarea ya existía y cambia el asignado | Al abrir la tarea o al hacer clic en la notificación | 14 días | Alta |
| `task_completed` | Sí | Creador y/o asignado | La tarea pasa a `done` y el receptor no es quien ejecutó la acción | Al abrir la tarea o al hacer clic en la notificación | 7 días | Media |
| `task_updated` | Sí, pero selectivo | Creador y/o asignado | Solo si cambian campos importantes: título, descripción, prioridad, asignado, fecha límite | Al abrir la tarea o al hacer clic en la notificación | 7 días | Baja/Media |
| `task_deleted` | Opcional | Creador y/o asignado | Solo si la eliminación afecta a otra persona | No auto-marcar hasta ver historial o clic | 7 días | Media |
| `website_down` | Sí | Dueño del website | El estado cambia de `Live` a `Down` | Al abrir el website o al hacer clic en la notificación | 14 días o hasta resolverse | Crítica |
| `website_recovered` | Recomendado | Dueño del website | El estado cambia de `Down` a `Live` | Al abrir el website o al hacer clic en la notificación | 7 días | Media |
| `task_position_changed` | No | Nadie | Solo cambia el orden visual o drag dentro de la misma columna | No aplica | No aplica | Ninguna |
| `self_action_info` | Generalmente no | El mismo usuario que ejecutó | La acción no aporta contexto nuevo | No aplica | No aplica | Ninguna |

---

### 5. Reglas específicas por evento

#### 5.1 Tarea asignada
**Sí debe notificar** cuando:
- una tarea nueva se asigna a otro usuario

**No debe notificar** cuando:
- el creador se la asigna a sí mismo
- no hay usuario asignado

**Mensaje sugerido:**
- "Te asignaron la tarea: {titulo}"

#### 5.2 Tarea reasignada
**Sí debe notificar** cuando:
- cambia `assigned_to`
- el nuevo asignado es distinto del anterior

**No debe notificar** cuando:
- solo se edita texto sin cambiar responsable
- se reasigna al mismo usuario

**Mensaje sugerido:**
- "Ahora eres responsable de la tarea: {titulo}"

#### 5.3 Tarea completada
**Sí debe notificar** cuando:
- la tarea cambia a `done`
- el receptor no es la misma persona que hizo el cambio

**No debe notificar** cuando:
- el mismo usuario completa su propia tarea y no hay otro interesado

**Destinatarios recomendados:**
- creador
- asignado, si es distinto del creador y distinto de quien ejecutó

**Mensaje sugerido:**
- "La tarea \"{titulo}\" fue completada"

#### 5.4 Tarea actualizada
**Sí debe notificar** solo cuando cambian campos de negocio relevantes:
- título
- descripción
- prioridad
- asignado
- fecha límite (si luego existe)

**No debe notificar** por:
- cambio de posición
- drag dentro de la misma columna
- cambios menores sin impacto real

**Mensaje sugerido:**
- "Hubo cambios importantes en la tarea: {titulo}"

#### 5.5 Website caído
**Sí debe notificar** cuando:
- el estado cambia de `Live` a `Down`

**No debe notificar** repetidamente mientras siga caído.

**Regla anti-spam:**
- solo notificar en la transición de estado
- no en cada ejecución del cron mientras siga en `Down`

**Mensaje sugerido:**
- "El website {dominio} está caído"

#### 5.6 Website recuperado
**Sí conviene notificar** cuando:
- el estado cambia de `Down` a `Live`

**Mensaje sugerido:**
- "El website {dominio} volvió a estar disponible"

---

### 6. Reglas de auto-leído

#### Recomendación principal
Una notificación no debería marcarse como leída solo porque el usuario pasó cerca del recurso relacionado.

#### Mejor criterio
Marcar como leída cuando ocurra una de estas acciones:
- el usuario hace clic en la notificación
- el usuario abre explícitamente la tarea relacionada
- el usuario abre explícitamente el website relacionado
- el usuario usa "marcar todas como leídas"

#### Evitar
No marcar automáticamente como leída solo por:
- arrastrar una tarjeta
- entrar a una vista general
- interacciones indirectas

---

### 7. Reglas anti-duplicado

Para evitar ruido, conviene aplicar estas reglas:

#### No duplicar si ya existe una no leída equivalente
Ejemplo:
- mismo `user_id`
- mismo `task_id`
- mismo `type`
- reciente

#### Consolidación recomendada
En vez de crear varias notificaciones parecidas:
- actualizar la fecha de la existente
- o reemplazar el mensaje por uno más reciente

Esto aplica especialmente a:
- `task_updated`
- `website_down`

---

### 8. Prioridad visual sugerida en UI

| Tipo | Color / énfasis sugerido |
|---|---|
| Crítica | rojo |
| Alta | ámbar o violeta fuerte |
| Media | azul |
| Baja | gris o slate |

---

### 9. Expiración sugerida

| Tipo | Tiempo sugerido |
|---|---|
| `task_assigned` | 14 días |
| `task_reassigned` | 14 días |
| `task_completed` | 7 días |
| `task_updated` | 7 días |
| `task_deleted` | 7 días |
| `website_down` | 14 días o hasta resolverse |
| `website_recovered` | 7 días |

---

### 10. Estado actual del proyecto vs objetivo recomendado

#### Hoy ya existe
- `task_assigned`
- `task_completed`

#### Tipos presentes en tabla pero no plenamente explotados
- `task_updated`
- `task_deleted`
- `website_down`

#### Próxima evolución recomendada
1. agregar `website_down`
2. agregar `task_reassigned`
3. mejorar criterio de auto-leído
4. evitar duplicados
5. opcional: agregar `website_recovered`

---

### 11. Reglas mínimas recomendadas para InfoManager

Si se quiere mantener el sistema simple pero útil, esta sería la versión recomendada:

#### Notificar sí
- cuando me asignan una tarea
- cuando me reasignan una tarea
- cuando completan una tarea que yo creé
- cuando un website mío cae
- cuando un website mío se recupera

#### No notificar
- cuando yo mismo me asigno algo
- cuando solo cambia el orden visual de una tarea
- cuando sigo viendo el mismo website caído sin cambio de estado
- cuando el cambio no altera responsabilidad ni prioridad real

---

### 12. Conclusión

El sistema debe premiar la claridad y no la cantidad.

Una buena notificación en InfoManager debería responder estas preguntas:
- ¿pasó algo importante?
- ¿yo necesito enterarme?
- ¿debo actuar?
- ¿este aviso aporta algo nuevo?

Si la respuesta no es clara, probablemente ese evento no debería notificar.

---

## English

### 1. Purpose

This guide defines the notification-system rules so alerts remain useful, clear, and free from unnecessary noise.

The InfoManager notification system should:
- alert users about relevant events that need attention
- avoid noise from minor changes
- prioritize actionable events
- keep the bell and history experience clear

---

### 2. Design principles

#### 2.1 Notify only meaningful events
Not every change deserves a notification.

#### 2.2 Do not notify users about their own actions unless it adds value
If I performed the action myself and it adds no new context, I probably do not need a notification.

#### 2.3 Avoid duplicates
If an equivalent event was already notified recently and is still relevant, creating another one usually adds noise.

#### 2.4 Separate actionable events from informative ones
Some events require a quick reaction, while others are just useful context.

---

### 3. Recommended classification

#### Actionable
Events the user will likely want to review soon:
- task assigned
- task reassigned
- website down
- overdue task (if added later)
- important incident or blocker

#### Informative
Useful, but not urgent:
- task completed
- task updated
- website recovered

---

### 4. Rules matrix

| Event | Should notify? | Recipient | Condition | Auto-read | Suggested expiration | Priority |
|---|---|---|---|---|---|---|
| `task_assigned` | Yes | Assigned user | The task is created and assigned to someone other than the creator | When opening the task or clicking the notification | 14 days | High |
| `task_reassigned` | Yes | New assignee | The task already existed and the assignee changed | When opening the task or clicking the notification | 14 days | High |
| `task_completed` | Yes | Creator and/or assignee | The task moves to `done` and the recipient is not the actor who completed it | When opening the task or clicking the notification | 7 days | Medium |
| `task_updated` | Yes, selectively | Creator and/or assignee | Only if important fields change: title, description, priority, assignee, due date | When opening the task or clicking the notification | 7 days | Low/Medium |
| `task_deleted` | Optional | Creator and/or assignee | Only if the deletion affects another person | Not auto-read until history view or click | 7 days | Medium |
| `website_down` | Yes | Website owner | The status changes from `Live` to `Down` | When opening the website or clicking the notification | 14 days or until resolved | Critical |
| `website_recovered` | Recommended | Website owner | The status changes from `Down` to `Live` | When opening the website or clicking the notification | 7 days | Medium |
| `task_position_changed` | No | Nobody | Only the visual order changes within the same column | N/A | N/A | None |
| `self_action_info` | Usually no | Same acting user | The action adds no new context | N/A | N/A | None |

---

### 5. Event-specific rules

#### 5.1 Task assigned
**Should notify** when:
- a new task is assigned to another user

**Should not notify** when:
- the creator assigns it to themselves
- there is no assignee

**Suggested message:**
- "You were assigned the task: {title}"

#### 5.2 Task reassigned
**Should notify** when:
- `assigned_to` changes
- the new assignee is different from the previous one

**Should not notify** when:
- only the text changes and responsibility stays the same
- the task is reassigned to the same user

**Suggested message:**
- "You are now responsible for the task: {title}"

#### 5.3 Task completed
**Should notify** when:
- the task changes to `done`
- the recipient is not the same person who performed the action

**Should not notify** when:
- the same user completes their own task and no one else needs to know

**Recommended recipients:**
- creator
- assignee, if different from the creator and from the actor

**Suggested message:**
- "The task \"{title}\" was completed"

#### 5.4 Task updated
**Should notify** only when relevant business fields change:
- title
- description
- priority
- assignee
- due date (if later added)

**Should not notify** for:
- position changes
- drag within the same column
- minor non-impactful edits

**Suggested message:**
- "Important changes were made to the task: {title}"

#### 5.5 Website down
**Should notify** when:
- the status changes from `Live` to `Down`

**Should not notify** repeatedly while it remains down.

**Anti-spam rule:**
- notify only on state transition
- not on every cron execution while still `Down`

**Suggested message:**
- "The website {domain} is down"

#### 5.6 Website recovered
**Should notify** when:
- the status changes from `Down` to `Live`

**Suggested message:**
- "The website {domain} is available again"

---

### 6. Auto-read rules

#### Main recommendation
A notification should not be marked as read just because the user passed near the related resource.

#### Better criteria
Mark as read when one of these happens:
- the user clicks the notification
- the user explicitly opens the related task
- the user explicitly opens the related website
- the user uses "mark all as read"

#### Avoid
Do not auto-read only because the user:
- drags a card
- opens a general view
- performs indirect interactions

---

### 7. Anti-duplicate rules

To reduce noise, these rules help:

#### Do not duplicate if an equivalent unread notification already exists
Example:
- same `user_id`
- same `task_id`
- same `type`
- recent enough

#### Recommended consolidation
Instead of creating several similar notifications:
- update the date of the existing one
- or replace the message with a fresher version

This is especially useful for:
- `task_updated`
- `website_down`

---

### 8. Suggested UI priority styling

| Type | Suggested color / emphasis |
|---|---|
| Critical | red |
| High | amber or strong violet |
| Medium | blue |
| Low | gray or slate |

---

### 9. Suggested expiration

| Type | Suggested time |
|---|---|
| `task_assigned` | 14 days |
| `task_reassigned` | 14 days |
| `task_completed` | 7 days |
| `task_updated` | 7 days |
| `task_deleted` | 7 days |
| `website_down` | 14 days or until resolved |
| `website_recovered` | 7 days |

---

### 10. Current project state vs recommended target

#### Already present today
- `task_assigned`
- `task_completed`

#### Present in the table but not fully exploited yet
- `task_updated`
- `task_deleted`
- `website_down`

#### Recommended next evolution
1. add `website_down`
2. add `task_reassigned`
3. improve auto-read behavior
4. prevent duplicates
5. optionally add `website_recovered`

---

### 11. Minimum recommended rule set for InfoManager

If the goal is to keep the system simple but useful, this is the recommended version:

#### Notify
- when someone assigns me a task
- when someone reassigns a task to me
- when someone completes a task I created
- when one of my websites goes down
- when one of my websites recovers

#### Do not notify
- when I assign something to myself
- when only the visual order of a task changes
- when the same website is still down without a state change
- when the change does not alter responsibility or real priority

---

### 12. Conclusion

The system should reward clarity, not volume.

A good InfoManager notification should answer these questions:
- did something important happen?
- do I actually need to know?
- do I need to act?
- does this alert add anything new?

If the answer is not clear, that event probably should not create a notification.