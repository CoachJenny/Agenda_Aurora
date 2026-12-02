-- Auror-Agenda : rappels sur le téléphone.
-- À coller une fois dans Supabase → SQL Editor → Run, APRÈS avoir créé les deux fonctions (abonnement-rappels, envoyer-rappels).

-- 1. Les abonnements : un téléphone = une ligne. Aucune donnée du journal ici.
create table if not exists public.push_subs (
  endpoint   text primary key,                       -- adresse de notification du téléphone
  sub        jsonb not null,                         -- abonnement complet (adresse + clés de chiffrement)
  tz         text not null default 'Europe/Paris',   -- fuseau horaire du téléphone
  slots      jsonb not null default '[]',            -- rappels choisis : [{ k: 'matin', min: 480, days?: [7] }]
  sent       jsonb not null default '{}',            -- dernier jour d'envoi par rappel : { matin: '2026-12-03' }
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Personne ne lit ni n'écrit cette table depuis l'appli : seules les deux fonctions y accèdent (clé de service).
alter table public.push_subs enable row level security;
revoke all on public.push_subs from anon, authenticated;

-- 2. Chaque minute, on demande à la fonction d'envoyer les rappels qui sont à l'heure.
-- (Cette tâche fait aussi de l'activité dans la base : elle aide le projet gratuit à ne pas se mettre en pause.)
create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.unschedule('auror-agenda-rappels') where exists (select 1 from cron.job where jobname = 'auror-agenda-rappels');
select cron.schedule(
  'auror-agenda-rappels',
  '* * * * *',
  $$ select net.http_post(
       url := 'https://qrpzzbufiziiyekfqpvj.supabase.co/functions/v1/envoyer-rappels',
       headers := '{"Content-Type": "application/json"}'::jsonb,
       body := '{}'::jsonb
     ); $$
);
