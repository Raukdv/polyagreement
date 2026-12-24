"""Builds the branded Supabase Auth email templates (ES + EN) from one layout.

Edit the texts in TEMPLATES below, then run from the repo root:
    python supabase/email-templates/build.py
and paste each regenerated file (everything below its first comment) into
Supabase → Authentication → Emails, with the subject from that comment.
Colors are the hex versions of the app tokens in src/app/globals.css.
"""
import io
import os

OUT = os.path.dirname(os.path.abspath(__file__))

FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif"
INK = "#0a0a0a"
MUTED = "#6d6a73"
BORDER = "#e5e3e9"
PAGE = "#f6f4f9"
PRIMARY = "#6b4cae"
# rb-*-400 from globals.css: red, orange, yellow, green, teal, blue, violet
STRIPE = ["#fe9a9a", "#f6a56d", "#d8b758", "#7fd091", "#40d2d2", "#7dc0ff", "#c6a9fc"]


def text(size, color=INK, weight="400", margin="0 0 16px", line="1.6"):
    return (
        f"margin:{margin};font-family:{FONT};font-size:{size}px;font-weight:{weight};"
        f"line-height:{line};color:{color};"
    )


def button(url, label):
    return (
        '<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 20px;">'
        f'<tr><td style="border-radius:10px;background:{PRIMARY};">'
        f'<a href="{url}" style="display:inline-block;padding:12px 22px;border-radius:10px;'
        f"font-family:{FONT};font-size:15px;font-weight:600;line-height:1.2;color:#ffffff;"
        f'text-decoration:none;">{label}</a>'
        "</td></tr></table>"
    )


def section(lang, heading, intro, url, label, note, first):
    size = 22 if first else 18
    pad = "28px 28px 8px" if first else "24px 28px 8px"
    return (
        f'<tr><td lang="{lang}" style="padding:{pad};">'
        f'<h1 style="{text(size, weight="700", margin="0 0 12px", line="1.3")}">{heading}</h1>'
        f'<p style="{text(15)}">{intro}</p>'
        f"{button(url, label)}"
        f'<p style="{text(13, MUTED)}">{note}</p>'
        "</td></tr>"
    )


def page(t):
    url = (
        "{{ .SiteURL }}/confirm?token_hash={{ .TokenHash }}"
        f"&type={t['type']}&redirect_to={{{{ .RedirectTo }}}}"
    )
    stripe = "".join(
        f'<td width="14%" height="4" style="height:4px;line-height:4px;font-size:0;background:{c};">&nbsp;</td>'
        for c in STRIPE
    )
    es, en = t["es"], t["en"]
    return "\n".join([
        "<!--",
        f"  Supabase → Authentication → Emails → \"{t['panel']}\".",
        f"  Subject: {t['subject']}",
        *( [f"  {t['when']}"] if t.get("when") else [] ),
        "  Paste everything below this comment into Body → Source.",
        "  Built from one layout (PolyAgreement colors, same look as the reminder emails).",
        "-->",
        "<!DOCTYPE html>",
        '<html lang="es">',
        "<head>",
        '<meta charset="utf-8">',
        '<meta name="viewport" content="width=device-width, initial-scale=1">',
        '<meta name="color-scheme" content="light">',
        '<meta name="supported-color-schemes" content="light">',
        f"<title>{t['subject']}</title>",
        "</head>",
        f'<body style="margin:0;padding:0;background:{PAGE};">',
        f'<div style="display:none;max-height:0;overflow:hidden;opacity:0;">{t["preheader"]}</div>',
        f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:{PAGE};">',
        '<tr><td align="center" style="padding:32px 16px;">',
        '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:520px;">',
        # Brand row: logo + name.
        '<tr><td style="padding:0 4px 16px;">',
        '<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>',
        '<td style="vertical-align:middle;"><img src="{{ .SiteURL }}/apple-icon.png" width="36" height="36" alt="" '
        'style="display:block;border:0;border-radius:9px;"></td>',
        f'<td style="vertical-align:middle;padding-left:10px;font-family:{FONT};font-size:17px;font-weight:600;color:{INK};">PolyAgreement</td>',
        "</tr></table>",
        "</td></tr>",
        # Card.
        f'<tr><td style="background:#ffffff;border:1px solid {BORDER};border-radius:16px;overflow:hidden;">',
        f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>{stripe}</tr></table>',
        '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">',
        section("es", es["heading"], es["intro"], url, es["button"], es["note"], True),
        f'<tr><td style="padding:0 28px;"><div style="height:1px;line-height:1px;font-size:0;background:{BORDER};">&nbsp;</div></td></tr>',
        section("en", en["heading"], en["intro"], url, en["button"], en["note"], False),
        "</table>",
        "</td></tr>",
        # Footer: fallback link + why you got this.
        f'<tr><td style="padding:20px 12px 0;text-align:center;">',
        f'<p style="{text(12, MUTED, margin="0 0 6px", line="1.5")}">¿El botón no funciona? Copia este enlace en tu navegador · Button not working? Paste this link into your browser:</p>',
        f'<p style="{text(12, MUTED, margin="0 0 16px", line="1.5")}word-break:break-all;"><a href="{url}" style="color:{PRIMARY};">{url}</a></p>',
        f'<p style="{text(12, MUTED, margin="0", line="1.5")}">Recibiste este correo por tu cuenta de PolyAgreement. · You got this email because of your PolyAgreement account.</p>',
        "</td></tr>",
        "</table>",
        "</td></tr></table>",
        "</body>",
        "</html>",
        "",
    ])


TEMPLATES = {
    "change-email.html": {
        "panel": "Change email address",
        "type": "email_change",
        "subject": "Confirma tu correo nuevo · Confirm your new email",
        "preheader": "Abre el enlace para terminar el cambio de correo. · Open the link to finish changing your email.",
        "es": {
            "heading": "Confirma tu correo nuevo",
            "intro": "Pediste cambiar el correo de tu cuenta de PolyAgreement a <strong>{{ .NewEmail }}</strong>. Abre este enlace para terminar el cambio:",
            "button": "Confirmar correo",
            "note": "El enlace sirve una sola vez y vence pronto. Si no pediste este cambio, ignora este correo.",
        },
        "en": {
            "heading": "Confirm your new email",
            "intro": "You asked to change your PolyAgreement email to <strong>{{ .NewEmail }}</strong>. Open this link to finish the change:",
            "button": "Confirm email",
            "note": "The link works once and expires soon. If you didn't ask for this change, ignore this email.",
        },
    },
    "reset-password.html": {
        "panel": "Reset password",
        "type": "recovery",
        "subject": "Recupera tu contraseña · Reset your password",
        "preheader": "Abre el enlace para elegir una contraseña nueva. · Open the link to choose a new password.",
        "es": {
            "heading": "Recupera tu contraseña",
            "intro": "Pediste recuperar la contraseña de tu cuenta de PolyAgreement. Abre este enlace para elegir una nueva:",
            "button": "Elegir una contraseña nueva",
            "note": "El enlace sirve una sola vez y vence pronto. Si no lo pediste, ignora este correo: tu contraseña sigue igual.",
        },
        "en": {
            "heading": "Reset your password",
            "intro": "You asked to reset the password of your PolyAgreement account. Open this link to choose a new one:",
            "button": "Choose a new password",
            "note": "The link works once and expires soon. If you didn't ask for it, ignore this email: your password stays the same.",
        },
    },
    "confirm-signup.html": {
        "panel": "Confirm sign up",
        "type": "signup",
        "subject": "Confirma tu cuenta · Confirm your account",
        "when": "Only sent when \"Confirm email\" is on (it is off for now).",
        "preheader": "Abre el enlace para activar tu cuenta. · Open the link to activate your account.",
        "es": {
            "heading": "Confirma tu cuenta",
            "intro": "Te damos la bienvenida a PolyAgreement. Abre este enlace para activar tu cuenta:",
            "button": "Confirmar cuenta",
            "note": "El enlace sirve una sola vez y vence pronto. Si no creaste una cuenta, ignora este correo.",
        },
        "en": {
            "heading": "Confirm your account",
            "intro": "Welcome to PolyAgreement. Open this link to activate your account:",
            "button": "Confirm account",
            "note": "The link works once and expires soon. If you didn't create an account, ignore this email.",
        },
    },
}

for name, t in TEMPLATES.items():
    path = os.path.join(OUT, name)
    io.open(path, "w", encoding="utf-8", newline="\n").write(page(t))
    print("wrote", name)
