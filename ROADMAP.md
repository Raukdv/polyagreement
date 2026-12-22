# Roadmap — PolyAgreement

PolyAgreement es una app web para registrar y mantener vivos los acuerdos de una relación (o de un equipo): acuerdos base, negociables, no negociables y límites, agrupados por espacios con una o varias personas.

- Demo: https://polyagreement.vercel.app
- Stack: Next.js 16 + Supabase (RLS en todas las tablas) en Vercel.
- Regla de oro: **coste 0** (Vercel Hobby + Supabase Free + servicios con plan gratuito). Uso personal y de un grupo pequeño.

Estado: ✅ hecho · 🔜 siguiente · 🗓️ planificado · ❓ falta decidir

---

## ✅ Fase 0 — MVP (hecho)

- Registro, inicio de sesión, cierre de sesión. Recuperar y cambiar contraseña. Cambio de correo con verificación de contraseña.
- Perfil: nombre, apellido e idioma preferido.
- Español por defecto e inglés (`/es/…`, `/en/…`), también en la página 404.
- **Espacios**: crear, editar, borrar. El creador añade personas ya registradas por su correo; cualquiera puede salir.
- **Acuerdos** en 4 categorías, cada una con su vista propia:
  - Acuerdos base: aplican a todo el espacio.
  - Negociables, No negociables y Límites: con personas involucradas por acuerdo.
- **Notas** ilimitadas por acuerdo, visibles solo para las personas del acuerdo; opción "Solo para mí".
- Paleta arcoíris en tonos pastel (7 tonos con el mismo peso visual, contraste AA).
- Desplegado en Vercel; repositorio público en GitHub.

---

## ✅ Fase 1 — Entender y enterarse (hecho)

### 1.1 Globos informativos por categoría
- Icono (i) junto a cada categoría con qué significa y un ejemplo, en una o dos frases.
- Se abre con un toque (en móvil no hay "pasar el ratón").

### 1.2 Notificaciones
- Campana con contador en la cabecera.
- Avisos: te añaden a un espacio o a un acuerdo, nuevo acuerdo base en tu espacio, nota nueva en un acuerdo donde participas, propuestas de negociación y sus respuestas. Los recordatorios se sumarán en su fase.
- Reglas: no avisar a quien hizo la acción, sin duplicados, se marcan como leídas al abrir lo que avisan.
- Las genera la base de datos, nunca el navegador.

---

## ✅ Fase 2 — Negociar (hecho)

### 2.1 Peticiones de negociación
- En un negociable, cualquier persona del acuerdo puede proponer un texto nuevo y explicar el motivo.
- Las demás partes (autor y participantes) aceptan o rechazan.
- Cuando **todas** aceptan, el acuerdo se actualiza solo.

### 2.2 Sección "Negociados"
- Historial de cada negociación aprobada: texto anterior frente al nuevo, con las diferencias marcadas, fecha y quién aceptó.

Decidido:
- Solo en Negociables (lo no negociable y los límites no se cambian negociando).
- Un rechazo cierra la petición; cualquiera de las partes puede contraproponer.
- Las peticiones no caducan; quien propone puede retirarlas.
- Una petición abierta por acuerdo; mientras tanto el acuerdo no se puede editar.

---

## 🔜 Fase 3 — Recordatorios

- Recordatorios para una fecha (por ejemplo, "revisar este acuerdo mañana").
- Llegan como notificación en la app; por correo cuando exista la Fase 4.
- Programados dentro de Supabase (gratis). Las tareas programadas del plan gratuito de Vercel solo corren una vez al día.

❓ Por decidir:
- ¿Ligados a un acuerdo o también libres?
- ¿Con hora exacta o solo día?

---

## 🗓️ Fase 4 — Correo propio

- Enviar los correos desde un servicio propio (Sender, plan gratuito): los de inicio de sesión de Supabase y los de la app (notificaciones, recordatorios).
- Sube el límite de correos por hora, que hoy es muy bajo.

❓ Por decidir:
- Confirmar que el servicio es sender.net.
- Hace falta un **dominio propio** para enviar (un `*.vercel.app` no sirve como remitente).

---

## 🗓️ Fase 5 — Exportar a PDF

- PDF cuidado y detallado de un espacio: portada (espacio, fecha, personas), las 4 categorías con sus acuerdos, personas y notas compartidas (nunca las privadas) y el historial de negociados.
- Generado en el servidor sin navegador interno (más ligero y fiable en Vercel), con los colores de la app.
- Estructura fija hecha por nosotros; un resumen escrito por IA podría añadirse como extra opcional.

---

## 🗓️ Fase 6 — Asistente de revisión con IA

- Bajo demanda ("Revisar espacio"): ortografía, sugerencias de redacción y aviso de acuerdos duplicados o que se contradicen, dentro de una categoría o entre categorías.
- **Privacidad primero**: son acuerdos personales.
  - Duplicados y parecidos se detectan dentro de Supabase, sin enviar el texto a terceros.
  - Para ortografía y sugerencias, solo un proveedor gratuito que no entrene con lo enviado.
  - Nunca se envían nombres ni correos. Aviso y consentimiento antes del primer uso.
- **Sin gastos sorpresa**: solo al pulsar el botón, resultado guardado (no se repite si nada cambió) y cuota diaria por persona.

❓ Por decidir:
- ¿Se acepta enviar el texto de los acuerdos a un proveedor externo que no entrena, o solo el análisis dentro de Supabase?

---

## 🗓️ Más adelante

- Invitaciones con aceptación (en vez de añadir directamente por correo).
- Plantillas de acuerdos por tipo de espacio (pareja, profesional).
- Acuerdos profesionales como caso de uso completo.
- Modo oscuro.
- Revisión visual en móvil y tipos generados de Supabase para el código.

---

## Por qué PolyAgreement

Búsqueda rápida (diciembre 2026) en EE. UU., Europa, Latinoamérica y Venezuela:

- Lo más parecido está en inglés y suele ir unido a apps de citas para relaciones no monógamas (NeuroRelate, PolyLife, Blend).
- En español, en Latinoamérica y en Venezuela no se encontró una app dedicada a acuerdos; solo artículos, cursos y documentos compartidos.
- Las herramientas de equipo (plantillas de "working agreements") no tienen aprobación de todas las partes ni historial.

Lo que nos diferencia: español primero, espacios con varias personas, personas por acuerdo, negociación con aprobación de todos y su historial, y el mismo modelo para acuerdos profesionales.
