-- LA BIBLE · Vocabulaire — schéma Supabase
-- À coller dans Supabase → SQL Editor → Run.

create table if not exists public.words (
  id       text primary key,          -- slug du mot français (ex. "s-abattirent")
  fr       text not null,             -- mot français
  base     text,                      -- forme de base
  cat      text,                      -- catégorie (nom, verbe…)
  genre    text,                      -- m / f / m/f / —
  hard     boolean default false,     -- ★ mot difficile
  ru       text,                      -- russe
  ro       text,                      -- roumain
  en       text,                      -- anglais
  ref      text,                      -- référence Segond 21 (Gn 7:11)
  sort     text,                      -- clé de tri (accents ignorés)
  chapter  int,                       -- chapitre (nombre) ou null
  created_at timestamptz default now()
);

-- Activer la sécurité par ligne
alter table public.words enable row level security;

-- Lecture publique (tout le monde peut voir le vocabulaire)
drop policy if exists "public read" on public.words;
create policy "public read" on public.words for select using (true);

-- Aucune policy d'écriture pour le public :
-- les ajouts passent par la fonction Netlify (clé service_role, qui contourne RLS).
