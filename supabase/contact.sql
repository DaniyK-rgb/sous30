-- Table des messages du formulaire « Nous contacter » (version 2.2.1).
-- À coller une seule fois dans Supabase : SQL Editor -> New query -> Run.
-- Le public peut seulement ÉCRIRE un message (jamais lire, modifier ou effacer).
-- Le robot (contact.py, avec la clé secrète) les lit, les envoie par e-mail puis les efface après 30 jours.

create table if not exists public.contact_messages (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  name text not null check (char_length(name) between 1 and 60),
  email text not null check (char_length(email) between 5 and 120 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]{2,}$'),
  topic text not null check (topic in ('bug', 'prix', 'question', 'aide', 'partenariat', 'autre')),
  message text not null check (char_length(message) between 10 and 3000),
  lang text not null default 'fr' check (lang in ('fr', 'en')),
  sent_at timestamptz
);

alter table public.contact_messages enable row level security;

revoke all on public.contact_messages from anon, authenticated;
grant insert (name, email, topic, message, lang) on public.contact_messages to anon, authenticated;

drop policy if exists "ecrire un message" on public.contact_messages;
create policy "ecrire un message" on public.contact_messages
  for insert to anon, authenticated with check (sent_at is null);

-- Anti-spam : 3 messages par adresse et par heure, 30 messages par heure pour tout le site.
create or replace function public.contact_limit() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.contact_messages where created_at > now() - interval '1 hour') >= 30
     or (select count(*) from public.contact_messages
         where lower(email) = lower(new.email) and created_at > now() - interval '1 hour') >= 3 then
    raise exception 'trop de messages' using errcode = 'P0001';
  end if;
  return new;
end $$;
revoke execute on function public.contact_limit() from public, anon, authenticated;

drop trigger if exists contact_limit on public.contact_messages;
create trigger contact_limit before insert on public.contact_messages
  for each row execute function public.contact_limit();
