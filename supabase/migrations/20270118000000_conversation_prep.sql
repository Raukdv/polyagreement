-- "Prepare the conversation" with AI: open questions about one agreement
-- that has an open change proposal or whose review date arrived.
--
-- Stored in space_reviews with kind = 'conversation', like the other AI
-- requests: same daily quota (5 per person, 200 for the app), only the person
-- who asked can read it (existing RLS), deleted after 90 days (existing job).
-- Only the allowed kinds change.

begin;

alter table public.space_reviews drop constraint space_reviews_kind_check;
alter table public.space_reviews add constraint space_reviews_kind_check
  check (kind in ('space', 'agreement', 'values', 'conversation'));

commit;
