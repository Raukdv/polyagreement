# Design UI Rules / Reglas de diseño UI

Esta guía recoge las decisiones prácticas de interfaz y dirección visual acordadas durante el rediseño de InfoManager.

This guide captures the practical UI and visual decisions agreed during the InfoManager redesign work.

---

## Español

### 1. Propósito

Esta guía resume las decisiones de diseño que deben mantener la interfaz clara, consistente y agradable de usar.

La meta es una UI que se sienta:
- limpia
- moderna
- amigable
- ligeramente geek
- estable en móvil y en tamaños intermedios

---

### 2. Dirección visual base

#### 2.1 Claridad antes que trucos visuales
Si una composición se ve creativa pero resulta incómoda, inestable o difícil de escanear, conviene elegir la versión más simple.

Esto fue especialmente importante en:
- login mobile
- diálogo mobile de detalle de website
- hero del dashboard

#### 2.2 Decisiones mobile-first conservadoras
En móvil conviene evitar composiciones que:
- fuerzan tarjetas lado a lado demasiado pronto
- crean pills horizontales apretadas
- dependen de alineaciones decorativas poco robustas
- sacrifican legibilidad por novedad

Primero debe sentirse sólido en móvil y luego escalar bien a desktop.

#### 2.3 Superficies suaves y redondeadas
La interfaz debe apoyarse en:
- contenedores redondeados
- bordes suaves
- sombras ligeras
- spacing compacto pero respirable

Evitar bloques agresivos, duros o demasiado técnicos si el contenido no lo pide.

---

### 3. Reglas tipográficas

#### 3.1 Jerarquía fuerte de títulos
Los títulos grandes pueden funcionar bien, pero no deben aplastar el resto de la composición.

Si un heading domina demasiado:
- reducir un poco el tamaño
- ajustar el line-height
- equilibrarlo con bloques de soporte cercanos

#### 3.2 Fuente pixel como acento, no como ruido
La tipografía pixel o display funciona bien en:
- chips
- labels
- pequeños encabezados de sección
- metadata compacta

No debe usarse para párrafos largos ni competir con el texto principal.

---

### 4. Reglas de layout

#### 4.1 Evitar el side-by-side demasiado pronto
En anchos intermedios, varios layouts se rompían visualmente al pasar a horizontal demasiado temprano.

Comportamiento preferido:
- apilar primero
- cambiar a múltiples columnas solo cuando haya aire real
- mantener bloques de soporte debajo del mensaje principal si aún no hay un layout claramente desktop

#### 4.2 Los grupos de acciones deben alinearse como una unidad
Controles como:
- add
- notifications
- overflow menu

Deben sentirse alineados entre sí, especialmente en cabeceras.
Si uno flota más alto y otro cae abajo, toda la sección se ve desajustada.

#### 4.3 Los paneles de apoyo no deben sentirse desconectados
Tarjetas pequeñas de apoyo, como "Panel central", suelen funcionar mejor como:
- strip resumen
- barra secundaria de información
- bloque auxiliar compacto

Y no tanto como una tarjeta flotante aislada, salvo que la composición realmente lo sostenga.

---

### 5. Decisiones por componente

#### 5.1 Dashboard hero
Dirección acordada:
- mantener el saludo prominente
- mantener el mensaje secundario legible
- evitar una tarjeta lateral forzada en anchos medios
- usar un strip secundario compacto debajo cuando ayude

Reglas prácticas:
- no forzar la tarjeta a la derecha demasiado pronto
- centrar visualmente el hero alrededor del mensaje principal
- usar pills de soporte como Websites / Tareas solo cuando aclaren la estructura

#### 5.2 Pantalla de login
Dirección acordada:
- en móvil debe verse bien, pero sin experimentos raros

Reglas:
- preferir secciones apiladas y claras
- evitar pills extrañas o bloques excesivamente decorativos
- conservar un bloque informativo fuerte y un bloque auth limpio
- optimizar para escaneo rápido y acceso sin fricción

#### 5.3 Diálogo de detalle de website
Dirección acordada:
- debe sentirse estable, legible y usable en móvil

Reglas:
- usar diálogo casi fullscreen en móvil cuando haga falta
- mantener scroll interno natural
- separar información secundaria como IDs en bloques propios
- conservar acciones de copy en campos técnicos útiles
- evitar cabeceras densas o saturadas

#### 5.4 Cards y métricas
Para item cards y task cards:
- mantener densidad técnica útil
- suavizar la presentación con badges redondeados y acentos sutiles
- hacer que las acciones de editar o borrar sigan siendo familiares y ligeras

Las métricas deben:
- destacar primero el número
- dejar labels compactos
- usar iconos como acento y no como protagonista principal

---

### 6. Reglas de uso de iconos PNG

El set de iconos PNG subido es decorativo y debe usarse con intención.

Usarlo en:
- section chips
- acentos de stats
- empty states
- strips resumen
- refuerzo visual en cards y dialogs

Mantener iconos vectoriales para:
- editar
- borrar
- refrescar
- copiar
- toggles de visibilidad
- menús overflow
- acciones técnicas pequeñas

Motivo:
- los PNG aportan identidad y ambiente
- los iconos Lucide siguen siendo mejores para precisión e interacción

---

### 7. Empty states

Los empty states no deben sentirse muertos ni puramente utilitarios.

Idealmente deben incluir:
- un acento visual
- un título claro
- una frase breve explicativa
- una acción siguiente obvia cuando aplique

Evitar muros de texto largos.

---

### 8. Reglas de consistencia visual

#### 8.1 No decorar todo al mismo tiempo
Si se añaden PNGs o adornos en todas partes, dejan de aportar valor.

#### 8.2 Mantener contraste fuerte
Asegurar legibilidad entre:
- texto y fondo
- badges y labels
- botones y su texto

#### 8.3 Movimiento sutil
Los efectos de hover, lift y énfasis son bienvenidos si siguen siendo contenidos.
No conviene que la interfaz se sienta ruidosa por exceso de movimiento.

---

### 9. Reglas de corrección responsive

Cuando una sección se vea rara en un breakpoint, revisar en este orden:
1. si el layout se volvió horizontal demasiado pronto
2. si los grupos de acciones perdieron alineación vertical
3. si una tarjeta de apoyo debería pasar a strip inferior
4. si el tamaño del título está desequilibrando la composición
5. simplificar antes de añadir más estilos

---

### 10. Mentalidad de implementación

Al refinar la UI:
- preferir ajustes pequeños y quirúrgicos
- preservar comportamientos que ya funcionan
- mejorar alineación antes que decoración
- simplificar primero cuando algo se sienta raro

---

### 11. Resumen

La filosofía visual acordada para InfoManager es:
- elegante pero práctica
- expresiva pero no recargada
- técnica pero amigable
- mobile-safe primero
- consistente gracias a la contención

---

## English

### 1. Purpose

This guide summarizes the design decisions that should keep the interface clear, consistent, and pleasant to use.

The target is a UI that feels:
- clean
- modern
- friendly
- slightly geeky
- stable on mobile and intermediate breakpoints

---

### 2. Core visual direction

#### 2.1 Clarity over visual tricks
If a composition feels creative but awkward, unstable, or hard to scan, the simpler version is usually the better one.

This mattered most for:
- the mobile login layout
- the mobile website detail dialog
- the dashboard hero composition

#### 2.2 Conservative mobile-first decisions
On mobile, avoid layouts that:
- force side-by-side cards too early
- create cramped horizontal pills
- depend on decorative alignment tricks
- trade readability for novelty

The interface should feel solid on mobile first and then scale up gracefully.

#### 2.3 Rounded, softer surfaces
The interface should rely on:
- rounded containers
- soft borders
- light shadows
- compact but breathable spacing

Avoid aggressive, rigid, or overly technical blocks unless the content truly requires them.

---

### 3. Typography rules

#### 3.1 Strong title hierarchy
Large titles are welcome, but they should not overpower the rest of the layout.

If a heading becomes too dominant:
- reduce the size slightly
- tighten line-height carefully
- rebalance it with nearby support content

#### 3.2 Pixel font as accent, not noise
Display or pixel typography works well for:
- chips
- labels
- small section headers
- compact metadata

It should not be used for long paragraphs or compete with main readable copy.

---

### 4. Layout rules

#### 4.1 Avoid premature side-by-side layouts
At intermediate widths, several layouts started to feel broken when they switched to horizontal composition too early.

Preferred behavior:
- stack first
- move to multi-column only when there is enough room
- keep support blocks below the main message unless the layout is clearly desktop-ready

#### 4.2 Action groups should align as one unit
Controls like:
- add
- notifications
- overflow menu

Should feel aligned with one another, especially in headers.
If one sits higher and another drops lower, the whole area feels off.

#### 4.3 Support panels should not feel detached
Small support cards, such as "Panel central", often work better as:
- summary strips
- secondary info bars
- compact helper blocks

rather than as isolated floating cards, unless the wider composition really supports that choice.

---

### 5. Component-specific decisions

#### 5.1 Dashboard hero
Agreed direction:
- keep the greeting prominent
- keep the supporting message readable
- avoid forcing a side card too early at mid widths
- use a compact secondary strip below the content when that helps

Practical rules:
- do not force the hero card to the right too early
- keep the visual center around the main message
- use support pills such as Websites / Tareas only when they clarify structure

#### 5.2 Login screen
Agreed direction:
- on mobile it should look polished, but not experimental

Rules:
- prefer clear stacked sections
- avoid strange pills or overly decorative blocks
- keep a strong informational block plus a clean auth block
- optimize for quick scanning and low-friction access

#### 5.3 Website detail dialog
Agreed direction:
- it should feel stable, readable, and usable on mobile

Rules:
- use a near-fullscreen mobile dialog when needed
- keep internal scrolling natural
- separate support data such as IDs into their own blocks
- preserve copy actions for useful technical fields
- avoid dense or overcrowded headers

#### 5.4 Cards and metrics
For item cards and task cards:
- preserve useful technical density
- soften the presentation with rounded badges and subtle accents
- keep edit and delete actions familiar and lightweight

Metrics should:
- highlight the number first
- keep labels compact
- use icons as accents rather than main actors

---

### 6. PNG icon usage rules

The uploaded PNG icon set is decorative and should be used intentionally.

Use it for:
- section chips
- stat accents
- empty states
- summary strips
- visual reinforcement in cards and dialogs

Keep vector icons for:
- edit
- delete
- refresh
- copy
- visibility toggles
- overflow menus
- small technical actions

Reason:
- PNGs add mood and identity
- Lucide icons remain better for precision and interaction clarity

---

### 7. Empty states

Empty states should not feel dead or purely utilitarian.

They should ideally include:
- one visual accent
- one clear title
- one short explanatory sentence
- one obvious next action when relevant

Avoid long walls of text.

---

### 8. Visual consistency rules

#### 8.1 Do not decorate every surface
If PNGs or decorative elements appear everywhere, they stop adding value.

#### 8.2 Keep contrast strong
Make sure contrast stays readable between:
- text and background
- badges and labels
- buttons and button text

#### 8.3 Keep motion subtle
Hover, lift, and emphasis effects are welcome as long as they remain restrained.
The interface should not feel noisy because of too much movement.

---

### 9. Responsive correction rules

When a section looks strange at a breakpoint, review in this order:
1. whether the layout switched to horizontal too early
2. whether action groups lost vertical alignment
3. whether a support card should become a lower strip
4. whether the title size is overpowering the composition
5. simplify before adding more styling

---

### 10. Implementation mindset

When refining the UI:
- prefer small, surgical fixes
- preserve behavior that already works
- improve alignment before adding decoration
- simplify first when something feels awkward

---

### 11. Summary

The agreed UI philosophy for InfoManager is:
- elegant but practical
- expressive but not overloaded
- technical but friendly
- mobile-safe first
- visually consistent through restraint