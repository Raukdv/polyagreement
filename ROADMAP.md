# Roadmap — PolyAgreement

PolyAgreement es una app web para registrar y mantener vivos los acuerdos de una relación (o de un equipo): principios, negociables, no negociables y límites, agrupados por espacios con una o varias personas.

- Demo: https://poly.lngeneralservices.com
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
  - Principios (antes «Acuerdos base»): valores que aplican a todo el espacio.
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
- Avisos: te añaden a un espacio o a un acuerdo, nuevo principio en tu espacio, nota nueva en un acuerdo donde participas, propuestas de negociación y sus respuestas. Los recordatorios se sumarán en su fase.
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

## ✅ Fase 3 — Recordatorios (hecho)

- Recordatorio personal por espacio: cada persona activa el suyo y solo le llega a ella.
- Frecuencias fijas: cada 7, 15 o 30 días, para no saturar la base de datos ni el correo.
- Título «Revisar acuerdos» por defecto, o uno propio corto.
- Un único proceso diario dentro de Supabase crea el aviso en la campana; el correo se sumará en la Fase 4.

---

## ✅ Fase 4 — Correo propio (hecho)

- Los recordatorios llegan también por correo, con Resend (plan gratuito) desde un dominio propio verificado.
- Un único envío por día con todos los correos y un tope diario, para no gastar la cuota.
- La clave del servicio vive cifrada en Supabase, nunca en el código.
- Más adelante: enviar también los correos de inicio de sesión y recuperación por el mismo servicio.

---

## ✅ Fase 5 — Exportar a PDF (hecho)

- PDF cuidado y detallado de un espacio: portada (espacio, fecha, personas), las 4 categorías con sus acuerdos, personas y notas compartidas (nunca las privadas) y el historial de negociados.
- Generado en el servidor sin navegador interno (más ligero y fiable en Vercel), con los colores de la app.
- Estructura fija hecha por nosotros; un resumen escrito por IA podría añadirse como extra opcional.

---

## ✅ Fase 6 — Asistente de revisión con IA

- Bajo demanda ("Revisar ahora"), en una vista propia de cada espacio: ortografía, claridad, duplicados, contradicciones y acuerdos que parecen estar en otra categoría, dentro de una categoría o entre categorías.
- **Proveedor: Groq** (plan gratuito), un solo modelo para todo. No entrena con lo enviado y no lo guarda por defecto.
- **Privacidad primero**: solo se envían títulos, detalles y categorías de los acuerdos, con identificadores cortos. Nunca nombres, correos, notas ni ids reales. Aviso visible antes de revisar; el resultado solo lo ve quien lo pidió.
- **Sin gastos sorpresa**: solo al pulsar el botón; si nada cambió se muestra la revisión guardada sin gastar; 5 revisiones por persona cada 24 h y un tope global diario; texto y respuesta acotados para caber en el plan gratuito.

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
