# Supabase Auth Email Config / Configuración de emails de autenticación en Supabase

Este documento cubre los emails que envía **Supabase Auth**.

This document covers the emails sent by **Supabase Auth**.

---

## Español

### 1. Propósito

Esta guía explica cómo funciona la configuración de correos de autenticación en Supabase y cómo debe comportarse el callback de la app.

Esta guía cubre los correos de autenticación enviados por Supabase Auth:
- confirmación de registro
- recuperación de contraseña
- cambio de email

No cubre los correos diarios enviados por Resend. Esa parte vive en:
- [`email-setup-guide.md`](./email-setup-guide.md)

---

### 2. Dominio y callback correctos

#### Site URL
Debe ser:
- `https://infomanager.lngeneralservices.com`

#### Redirect URLs permitidas
Mantén al menos estas:
- `http://localhost:3000/auth/callback`
- `https://infomanager.lngeneralservices.com/auth/callback`

---

### 3. Callback usado por la app

Ruta actual:
- `/auth/callback`

Archivos:
- `src/app/auth/callback/page.tsx`
- `src/app/auth/callback/auth-callback-content.tsx`

---

### 4. Qué maneja el callback

El callback actual ya interpreta:
- `access_token`
- `refresh_token`
- `type`
- `token_hash`
- `message`
- `error_description`
- parámetros en query string
- parámetros en hash (`#...`)

Eso permite manejar correctamente distintos retornos de Supabase.

---

### 5. Cambio de email: estado actual

El formulario de perfil llama a:
- `supabase.auth.updateUser(...)`

Cuando cambia el email, envía además:
- `emailRedirectTo = https://infomanager.lngeneralservices.com/auth/callback`

Con esto, los nuevos links de confirmación deben incluir:
- `redirect_to=https://infomanager.lngeneralservices.com/auth/callback`

---

### 6. Doble confirmación

En este proyecto está contemplado el flujo con:
- `Secure email change` activado

Eso significa:
1. Supabase manda un correo al email actual
2. Supabase manda otro correo al email nuevo
3. el cambio solo se completa cuando ambos enlaces son aceptados

---

### 7. Mensajes esperados

Un mensaje como este:

`Confirmation link accepted. Please proceed to confirm link sent to the other email`

no es un error del callback.
Significa que:
- la primera confirmación fue aceptada
- todavía falta confirmar el enlace del otro correo

---

### 8. Problemas ya corregidos

#### 8.1 Redirect al root en vez de callback
Antes algunos links usaban:
- `redirect_to=https://infomanager.lngeneralservices.com/`

Ahora el flujo correcto usa:
- `redirect_to=https://infomanager.lngeneralservices.com/auth/callback`

#### 8.2 Página callback insuficiente
Antes el callback no contemplaba todos los formatos de retorno.
Ahora ya maneja query, hash, `message` y `token_hash`.

#### 8.3 Error de Suspense en Next.js
`useSearchParams()` ya fue envuelto correctamente en Suspense.

---

### 9. Checklist de verificación

#### En Supabase Auth
- `Site URL` correcto
- `Redirect URLs` correctos
- `Confirm email` activado si se desea confirmación de signup
- `Secure email change` activado si se desea doble confirmación

#### En la app
- existe `/auth/callback`
- el formulario de perfil usa `emailRedirectTo`
- el usuario entiende que el cambio de email puede requerir dos clics

---

### 10. Resultado esperado

Cuando todo está bien:
1. el usuario cambia el email desde perfil
2. recibe uno o dos correos según configuración
3. el link vuelve a `/auth/callback`
4. la app muestra estado de confirmación
5. al completar ambas confirmaciones, Supabase actualiza el email

---

## English

### 1. Purpose

This guide explains how Supabase authentication email configuration works and how the app callback is expected to behave.

This guide covers the authentication emails sent by Supabase Auth:
- signup confirmation
- password recovery
- email change

It does not cover the daily reminder emails sent with Resend. That flow is documented in:
- [`email-setup-guide.md`](./email-setup-guide.md)

---

### 2. Correct domain and callback

#### Site URL
It should be:
- `https://infomanager.lngeneralservices.com`

#### Allowed redirect URLs
Keep at least these:
- `http://localhost:3000/auth/callback`
- `https://infomanager.lngeneralservices.com/auth/callback`

---

### 3. Callback route used by the app

Current route:
- `/auth/callback`

Files:
- `src/app/auth/callback/page.tsx`
- `src/app/auth/callback/auth-callback-content.tsx`

---

### 4. What the callback currently handles

The current callback already parses:
- `access_token`
- `refresh_token`
- `type`
- `token_hash`
- `message`
- `error_description`
- query-string parameters
- hash parameters (`#...`)

This lets the app correctly handle different kinds of Supabase return flows.

---

### 5. Email change: current state

The profile form calls:
- `supabase.auth.updateUser(...)`

When the email changes, it also sends:
- `emailRedirectTo = https://infomanager.lngeneralservices.com/auth/callback`

Because of that, new confirmation links should include:
- `redirect_to=https://infomanager.lngeneralservices.com/auth/callback`

---

### 6. Double confirmation

This project supports the flow with:
- `Secure email change` enabled

That means:
1. Supabase sends one email to the current address
2. Supabase sends another email to the new address
3. the change completes only after both links are accepted

---

### 7. Expected messages

A message like this:

`Confirmation link accepted. Please proceed to confirm link sent to the other email`

is not a callback error.
It means:
- the first confirmation was accepted
- the other email still needs to be confirmed

---

### 8. Issues already fixed

#### 8.1 Redirecting to root instead of callback
Some links previously used:
- `redirect_to=https://infomanager.lngeneralservices.com/`

Now the correct flow uses:
- `redirect_to=https://infomanager.lngeneralservices.com/auth/callback`

#### 8.2 Incomplete callback page
The callback used to miss some Supabase return formats.
Now it already handles query params, hash params, `message`, and `token_hash`.

#### 8.3 Suspense error in Next.js
`useSearchParams()` is already properly wrapped in Suspense.

---

### 9. Verification checklist

#### In Supabase Auth
- correct `Site URL`
- correct `Redirect URLs`
- `Confirm email` enabled if signup confirmation is desired
- `Secure email change` enabled if double confirmation is desired

#### In the app
- `/auth/callback` exists
- the profile form uses `emailRedirectTo`
- the user understands that email change may require two clicks

---

### 10. Expected result

When everything is configured correctly:
1. the user changes the email from profile
2. they receive one or two emails depending on settings
3. the link returns to `/auth/callback`
4. the app shows confirmation state
5. once both confirmations are complete, Supabase updates the email