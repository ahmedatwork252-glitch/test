-- V4 user-owned history and explicitly saved preferences. No raw microphone audio or lyrics.
begin;
create table public.recognition_history (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users on delete cascade,
 track_id uuid references public.tracks on delete set null, title text not null check(length(title) between 1 and 400),
 artist text not null check(length(artist) between 1 and 400), provider text not null,
 recognized_at timestamptz not null default now(), saved boolean not null default false
);
create table public.ai_conversation_history (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users on delete cascade,
 role text not null check(role in ('user','assistant')), body text not null check(length(body) between 1 and 4000),
 created_at timestamptz not null default now()
);
create table public.ai_saved_memories (
 user_id uuid not null references auth.users on delete cascade, key text not null check(length(key) between 1 and 100),
 value text not null check(length(value)<=1000), updated_at timestamptz not null default now(),primary key(user_id,key)
);
create table public.lyrics_references (
 user_id uuid not null references auth.users on delete cascade, track_id uuid not null references public.tracks on delete cascade,
 provider text not null, provider_id text not null, synced boolean not null default false,
 updated_at timestamptz not null default now(), primary key(user_id,track_id,provider)
);
create index recognition_user_at on public.recognition_history(user_id,recognized_at desc);
create index ai_history_user_at on public.ai_conversation_history(user_id,created_at desc);
do $$ declare t text; begin
 foreach t in array array['recognition_history','ai_conversation_history','ai_saved_memories','lyrics_references'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from public,anon,authenticated',t);
 execute format('grant all on public.%I to service_role',t);
 execute format('grant select,insert,update,delete on public.%I to authenticated',t);
 execute format('create policy own_rows on public.%I for all to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id)',t);
 end loop;end $$;
commit;
