-- BirdLine — impostazioni del database (da eseguire in Supabase → SQL Editor)
-- Si può eseguire più volte: non cancella dati.

-- =====================================================================
-- 1) DATI DEGLI ANIMALI (tabella user_data, una riga per utente)
--    Ogni utente può leggere, creare, modificare e cancellare SOLO la sua riga.
--    Questa parte si può eseguire da sola, anche senza le notifiche.
--    Se compare l'errore "operator does not exist: uuid = text", la colonna
--    user_id è di tipo testo: sostituisci  (select auth.uid())  con
--    (select auth.uid())::text  nelle 4 regole e riesegui.
-- =====================================================================
alter table public.user_data enable row level security;

drop policy if exists "user_data: leggo solo i miei"     on public.user_data;
drop policy if exists "user_data: creo solo i miei"      on public.user_data;
drop policy if exists "user_data: modifico solo i miei"  on public.user_data;
drop policy if exists "user_data: cancello solo i miei"  on public.user_data;

create policy "user_data: leggo solo i miei" on public.user_data
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "user_data: creo solo i miei" on public.user_data
  for insert to authenticated with check ((select auth.uid()) = user_id);
-- "with check": dopo la modifica la riga deve essere ancora sua (non si può cambiare user_id)
create policy "user_data: modifico solo i miei" on public.user_data
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "user_data: cancello solo i miei" on public.user_data
  for delete to authenticated using ((select auth.uid()) = user_id);

-- chi non ha fatto il login (chiave pubblica "anon") non ha nessun accesso alla tabella
revoke all on public.user_data from anon;


-- =====================================================================
-- 2) NOTIFICHE PUSH (facoltativo: serve solo per le notifiche ad app chiusa)
-- =====================================================================

create table if not exists public.bl_push_subs (
  endpoint   text primary key,
  user_id    uuid not null references auth.users(id) on delete cascade,
  sub        jsonb not null,
  created_at timestamptz default now()
);

create table if not exists public.bl_reminders (
  user_id  uuid not null references auth.users(id) on delete cascade,
  id       text not null,
  app      text not null,
  fire_at  timestamptz not null,
  title    text not null,
  body     text,
  url      text,
  sent     boolean not null default false,
  primary key (user_id, id)
);
create index if not exists bl_reminders_due on public.bl_reminders (sent, fire_at);

-- ogni utente vede e modifica solo le proprie righe
alter table public.bl_push_subs enable row level security;
alter table public.bl_reminders enable row level security;

drop policy if exists "own subs" on public.bl_push_subs;
create policy "own subs" on public.bl_push_subs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own reminders" on public.bl_reminders;
create policy "own reminders" on public.bl_reminders
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- =====================================================================
-- 3) INVIO AUTOMATICO DELLE NOTIFICHE (facoltativo)
-- =====================================================================
-- invio automatico ogni minuto (richiede le estensioni pg_cron e pg_net:
-- Database → Extensions → attivale prima di eseguire questa parte).
-- Sostituisci  IL-TUO-PROGETTO  e  LA-TUA-PAROLA-SEGRETA  (uguale al segreto CRON_SECRET).
select cron.schedule(
  'birdline-send-reminders',
  '* * * * *',
  $$
  select net.http_post(
    url := 'https://IL-TUO-PROGETTO.supabase.co/functions/v1/send-reminders',
    headers := '{"Content-Type":"application/json","x-cron-secret":"LA-TUA-PAROLA-SEGRETA"}'::jsonb,
    body := '{}'::jsonb
  );
  $$
);


-- =====================================================================
-- 4) CONTROLLO (si può eseguire da solo quando vuoi: legge, non cambia niente)
--    Prima tabella: "rls_attiva" deve essere true per tutte le tabelle.
--    Seconda tabella: le regole di ogni tabella. Per user_data devono esserci
--    solo le 4 regole "user_data: ... solo i miei". Se ce ne sono altre (per
--    esempio con "using (true)"), lasciano vedere i dati a tutti: cancellale da
--    Authentication → Policies.
-- =====================================================================
select tablename as tabella, rowsecurity as rls_attiva
from pg_tables
where schemaname = 'public'
order by tablename;

select tablename as tabella, policyname as regola, cmd as azione, roles as chi,
       qual as condizione, with_check as controllo_scrittura
from pg_policies
where schemaname = 'public'
order by tablename, policyname;
