# Roadmap — PolyAgreement

PolyAgreement es una app web para registrar y mantener vivos los acuerdos de una relación, una casa compartida, un equipo o un colectivo: principios, negociables, no negociables y límites, agrupados por espacios con una o varias personas.

- Demo: https://poly.lngeneralservices.com
- Stack: Next.js 16 + Supabase (RLS en todas las tablas) en Vercel.
- Regla de oro: **coste 0** (Vercel Hobby + Supabase Free + servicios con plan gratuito). Uso personal y de un grupo pequeño.

Estado: ✅ hecho · ⏸️ en pausa · 🗓️ más adelante

---

## ✅ Fase 0 — MVP

- Registro, inicio de sesión, cierre de sesión. Recuperar y cambiar contraseña. Cambio de correo.
- Perfil: nombre, apellido e idioma preferido.
- Español por defecto e inglés (`/es/…`, `/en/…`), también en la página 404.
- **Espacios**: crear, editar, borrar; cualquiera puede salir.
- **Acuerdos** en 4 categorías, cada una con su vista propia:
  - Principios: valores que aplican a todo el espacio.
  - Negociables, No negociables y Límites: con personas involucradas por acuerdo.
- **Notas** ilimitadas por acuerdo, compartidas o «Solo para mí».
- Paleta arcoíris en tonos pastel (7 tonos con el mismo peso visual, contraste AA).
- Desplegado en Vercel; repositorio público en GitHub.

---

## ✅ Fase 1 — Entender y enterarse

- Globos informativos (i) por categoría, con qué significa y un ejemplo; se abren con un toque.
- **Campana de avisos** con contador. Los genera la base de datos, nunca el navegador; no avisa a quien hizo la acción, sin duplicados, se marcan como leídos al abrir lo que avisan.

---

## ✅ Fase 2 — Negociar

- En un negociable, cualquier persona del acuerdo propone un texto nuevo y explica el motivo; las demás aceptan o rechazan. Cuando **todas** aceptan, el acuerdo se actualiza solo.
- **Negociados**: historial de cada negociación aprobada, con el texto anterior frente al nuevo y las diferencias marcadas.
- Decidido: solo en Negociables; un rechazo cierra la petición; no caducan; una petición abierta por acuerdo.

---

## ✅ Fase 3 — Recordatorios

- Recordatorio personal por espacio cada 7, 15 o 30 días, con título propio.
- Un único proceso diario dentro de Supabase crea el aviso en la campana.

---

## ✅ Fase 4 — Correo propio

- Los recordatorios llegan también por correo, con Resend desde un dominio verificado; un envío por día con tope diario.
- Los correos de la cuenta (confirmar, recuperar contraseña, cambiar correo) salen por el mismo servicio, con plantillas propias en español e inglés.
- Las claves viven cifradas en Supabase, nunca en el código.

---

## ✅ Fase 5 — Exportar a PDF

- PDF de un espacio: portada, las 4 categorías con sus acuerdos, estado y quién confirmó, valores y posturas, notas compartidas (nunca las privadas) e historial de negociados.
- Generado en el servidor, con los colores de la app.

---

## ✅ Fase 6 — Asistente con IA

- **Proveedor: Groq** (plan gratuito), bajo demanda y con cuota (5 por persona cada 24 h y un tope global).
- Revisar un espacio: ortografía, claridad, duplicados, contradicciones, categoría equivocada y **enlaces sugeridos** entre acuerdos.
- Corregir un acuerdo, comparar valores entre personas y **preparar una conversación** sobre un acuerdo en revisión.
- **Privacidad primero**: se envía solo el texto de los acuerdos, nunca nombres de cuenta ni correos; el resultado solo lo ve quien lo pidió y se borra a los 90 días.

---

## ✅ Fase 7 — Espacios y personas

- Tipos de relación del espacio como etiquetas; «Nuevo espacio» por pasos y lista en rejilla.
- **Plantillas** de acuerdos por tipo de espacio (14 en 4 grupos: relaciones, profesional, convivencia y familia, comunidad).
- **Invitaciones** por correo o con enlace de un solo uso que vence en 7 días; la persona acepta o rechaza.
- Página **Personas**; **vínculos** entre miembros (catálogo neutro de 40 tipos, hasta 4 por vínculo, cómo llama cada persona a la otra; sin combinar lo íntimo con el parentesco).
- **Personas externas** (sin cuenta): solo un nombre o alias que anota un miembro, y a qué acuerdos afectan.
- **Mapa de relaciones** con vistas «Red» y «Tarjetas».

---

## ✅ Fase 8 — Acuerdos más claros

- **Visibilidad** por acuerdo (todo el espacio o solo las personas involucradas) y avisos de cada interacción.
- **Enlaces entre acuerdos** (nace de, condiciona a, relacionado) con diagrama propio.
- **Valores** en los principios y la postura de cada persona.
- **Historial y estado**: propuesto, aceptado o en revisión según las confirmaciones («Estoy de acuerdo»); todo queda guardado y se puede volver a una versión anterior.
- **Fecha de revisión** y **acuerdos de prueba**: al llegar la fecha se vuelve a pedir confirmación.
- Campo **«Qué necesito y cómo»** en Negociables, No negociables y Límites.
- **Palabras de seguridad** del espacio, enlazables desde los acuerdos.
- **Búsqueda y filtros** en el espacio; panel **«Pendiente para ti»**.

---

## ✅ Fase 9 — Revisar juntos

- **Repaso de acuerdos**: ronda compartida en la que cada persona responde por cada acuerdo; nada cambia solo, el resumen ofrece atajos.

---

## ✅ Fase 10 — Ayuda y contenido

- **Tutorial paso a paso** en cada sección; quien ya lo vio solo ve las novedades.
- **Guía pública** con fuentes: buenos acuerdos, trabajo en equipo y no monogamias éticas, con tarjetas basadas en estudios académicos.
- Portada nueva con mini mapa de vínculos; textos en español neutro latinoamericano; ejemplos de relaciones, casa, trabajo y comunidad.

---

## ✅ Fase 11 — Cuenta, privacidad y seguridad

- **Entrar con Google** (permisos básicos); confirmación de correo obligatoria.
- **Privacidad, Términos y consentimiento** (18+, datos sensibles) en español e inglés.
- **Eliminar mi cuenta** (los espacios con más personas pasan a otro miembro, con aviso) y **descargar mis datos** (JSON).
- Estadísticas de uso sin cookies (Vercel Analytics); tipos de Supabase generados para el código.

---

## ✅ Fase 12 — Perfil y apariencia

- Avatares de animalitos en la paleta arcoíris, foto de Google o **foto propia** recortada en el navegador (sin metadatos).
- **Modo oscuro** (claro, oscuro o según el sistema).
- Revisión visual en móvil de todas las páginas.

---

## Fase 13 — App instalable

- ✅ **PWA**: instalable, con página «Sin conexión» (no guarda páginas ni datos).
- ✅ **App Android** (Trusted Web Activity, APK directo). Se ve como app a pantalla completa con Chrome, Edge, Samsung Internet o Brave; con otros navegadores, como Firefox, abre en una pestaña.
- ✅ **Avisos push** en el dispositivo: hechos y desplegados; solo dicen de qué se trata, sin nombres. ⏸️ Falta probarlos en la app con un teléfono que tenga Chrome.
- ⏸️ **Google Play**: en pausa.

---

## 🗓️ Más adelante

- Publicar en Google Play (prueba cerrada y ficha de seguridad de datos).
- Acuerdos profesionales como caso de uso completo.

---

## Por qué PolyAgreement

Búsqueda rápida (diciembre 2026) en EE. UU., Europa, Latinoamérica y Venezuela:

- Lo más parecido está en inglés y suele ir unido a apps de citas para relaciones no monógamas (NeuroRelate, PolyLife, Blend).
- En español, en Latinoamérica y en Venezuela no se encontró una app dedicada a acuerdos; solo artículos, cursos y documentos compartidos.
- Las herramientas de equipo (plantillas de "working agreements") no tienen aprobación de todas las partes ni historial.

Lo que nos diferencia: español primero, espacios con varias personas, personas por acuerdo, negociación con aprobación de todos y su historial, y el mismo modelo para relaciones, casa, trabajo y comunidad.
