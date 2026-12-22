-- PolyAgreement: reminder emails through Resend.
-- Run in the Supabase SQL Editor after 20261225000000_reminders.sql.
--
-- How it works:
--   * The daily pg_cron job (polyagreement-daily-reminders) keeps calling
--     run_due_reminders(). For every due reminder it creates the bell
--     notification AND queues one email.
--   * All emails of a run go to Resend in ONE request (POST /emails/batch,
--     up to 100 per call) through pg_net. At most 50 reminders are handled
--     per run to stay well under Resend's free quota (100/day, shared with
--     other projects); the rest stay due and go out the next day.
--   * Secrets live in Supabase Vault, never in code or in this file:
--       resend_api_key  Resend API key (re_...)
--       email_from      e.g. PolyAgreement <recordatorios@your-domain.com>
--                       (the domain must be verified in Resend)
--       site_url        e.g. https://polyagreement.vercel.app
--     Create them once in the SQL Editor (see README). Without them the
--     job still creates notifications and simply skips the emails.
--   * Every batch is logged in reminder_email_batches; Resend's answer is
--     in net._http_response (kept ~6 hours) for debugging.

create extension if not exists pg_net;

-- ---------------------------------------------------------------------------
-- Log (no client access)
-- ---------------------------------------------------------------------------

create table public.reminder_email_batches (
  id bigint generated always as identity primary key,
  request_id bigint not null,
  emails integer not null,
  created_at timestamptz not null default now()
);

revoke all on table public.reminder_email_batches from anon, authenticated;
alter table public.reminder_email_batches enable row level security;
-- No policies: only the job (table owner) writes and reads it.

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

create or replace function public.html_escape(p_text text)
returns text
language sql
immutable
set search_path = ''
as $$
  select replace(replace(replace(replace(replace(coalesce(p_text, ''),
    '&', '&amp;'), '<', '&lt;'), '>', '&gt;'), '"', '&quot;'), '''', '&#39;');
$$;

-- One Resend email (JSON) for a reminder, in the person's language.
create or replace function public.reminder_email(
  p_to text,
  p_lang text,
  p_first_name text,
  p_title text,
  p_space_name text,
  p_space_id uuid,
  p_days integer,
  p_from text,
  p_site_url text
)
returns jsonb
language plpgsql
stable
set search_path = ''
as $$
declare
  v_en boolean := p_lang = 'en';
  v_lang text := case when p_lang = 'en' then 'en' else 'es' end;
  v_title text := coalesce(nullif(trim(p_title), ''), case when v_en then 'Review agreements' else 'Revisar acuerdos' end);
  v_link text := rtrim(p_site_url, '/') || '/' || v_lang || '/spaces/' || p_space_id::text;
  v_hello text;
  v_body text;
  v_button text;
  v_footer text;
  v_subject text;
  v_html text;
  v_text text;
begin
  v_hello := case
    when v_en then 'Hi' || coalesce(' ' || nullif(trim(p_first_name), ''), '') || ','
    else 'Hola' || coalesce(' ' || nullif(trim(p_first_name), ''), '') || ','
  end;
  v_body := case
    when v_en then format('It''s time to look at the agreements in “%s”. A few minutes together keeps them alive and up to date.', p_space_name)
    else format('Es momento de revisar los acuerdos de «%s». Unos minutos juntos los mantienen vivos y al día.', p_space_name)
  end;
  v_button := case when v_en then 'Open the space' else 'Abrir el espacio' end;
  v_footer := case
    when v_en then format('You get this email because you turned on a reminder every %s days in PolyAgreement. You can turn it off from the space.', p_days)
    else format('Recibes este correo porque activaste un recordatorio cada %s días en PolyAgreement. Puedes desactivarlo desde el espacio.', p_days)
  end;
  v_subject := v_title || ' · ' || p_space_name;

  v_html :=
    '<!DOCTYPE html><html lang="' || v_lang || '"><body style="margin:0;padding:24px;background:#f7f5fb;font-family:Arial,Helvetica,sans-serif;color:#2b2635;">'
    || '<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">'
    || '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #ebe6f2;">'
    || '<tr><td style="height:4px;background:#c9b6f2;background-image:linear-gradient(90deg,#f4a6a6,#f7c59f,#f6e3a1,#b9e4c9,#a8dcd9,#a7c7f2,#c9b6f2);"></td></tr>'
    || '<tr><td style="padding:28px 28px 8px;">'
    || '<p style="margin:0 0 4px;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:#7a7287;">PolyAgreement</p>'
    || '<h1 style="margin:0 0 16px;font-size:22px;line-height:1.3;">' || public.html_escape(v_title) || '</h1>'
    || '<p style="margin:0 0 8px;font-size:15px;line-height:1.6;">' || public.html_escape(v_hello) || '</p>'
    || '<p style="margin:0 0 24px;font-size:15px;line-height:1.6;">' || public.html_escape(v_body) || '</p>'
    || '<a href="' || public.html_escape(v_link) || '" style="display:inline-block;background:#2b2635;color:#ffffff;text-decoration:none;font-size:14px;font-weight:bold;padding:12px 20px;border-radius:10px;">'
    || public.html_escape(v_button) || '</a>'
    || '</td></tr>'
    || '<tr><td style="padding:24px 28px 28px;font-size:12px;line-height:1.5;color:#7a7287;">' || public.html_escape(v_footer) || '</td></tr>'
    || '</table></td></tr></table></body></html>';

  v_text := v_hello || E'\n\n' || v_body || E'\n\n' || v_button || ': ' || v_link || E'\n\n' || v_footer;

  return jsonb_build_object(
    'from', p_from,
    'to', jsonb_build_array(p_to),
    'subject', v_subject,
    'html', v_html,
    'text', v_text
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Daily job: notifications + one email batch
-- ---------------------------------------------------------------------------

create or replace function public.run_due_reminders()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  c_max_per_run constant integer := 50;
  r record;
  v_sent integer := 0;
  v_emails jsonb := '[]'::jsonb;
  v_key text;
  v_from text;
  v_site text;
  v_request bigint;
begin
  select ds.decrypted_secret into v_key from vault.decrypted_secrets ds where ds.name = 'resend_api_key';
  select ds.decrypted_secret into v_from from vault.decrypted_secrets ds where ds.name = 'email_from';
  select ds.decrypted_secret into v_site from vault.decrypted_secrets ds where ds.name = 'site_url';

  for r in
    select sr.space_id, sr.user_id, sr.frequency_days, sr.title,
           s.name as space_name, u.email, p.first_name, p.preferred_language
    from public.space_reminders sr
    join public.spaces s on s.id = sr.space_id
    join auth.users u on u.id = sr.user_id
    left join public.profiles p on p.id = sr.user_id
    where sr.next_run_on <= current_date
    order by sr.next_run_on, sr.created_at
    limit c_max_per_run
    for update of sr
  loop
    perform public.notify(r.user_id, 'reminder', r.space_id, null, null, r.title);

    -- Next run: one period after today (missed days are not piled up).
    update public.space_reminders sr
    set next_run_on = current_date + sr.frequency_days,
        last_sent_at = now()
    where sr.space_id = r.space_id and sr.user_id = r.user_id;

    if v_key is not null and v_from is not null and v_site is not null and r.email is not null then
      v_emails := v_emails || jsonb_build_array(public.reminder_email(
        r.email, r.preferred_language, r.first_name, r.title,
        r.space_name, r.space_id, r.frequency_days, v_from, v_site
      ));
    end if;

    v_sent := v_sent + 1;
  end loop;

  if jsonb_array_length(v_emails) > 0 then
    select net.http_post(
      url := 'https://api.resend.com/emails/batch',
      body := v_emails,
      headers := jsonb_build_object(
        'Authorization', 'Bearer ' || v_key,
        'Content-Type', 'application/json'
      ),
      timeout_milliseconds := 10000
    ) into v_request;

    insert into public.reminder_email_batches (request_id, emails)
    values (v_request, jsonb_array_length(v_emails));
  end if;

  return v_sent;
end;
$$;

-- ---------------------------------------------------------------------------
-- Privileges
-- ---------------------------------------------------------------------------

revoke execute on function public.html_escape(text) from public, anon, authenticated;
revoke execute on function public.reminder_email(text, text, text, text, text, uuid, integer, text, text) from public, anon, authenticated;
revoke execute on function public.run_due_reminders() from public, anon, authenticated;
