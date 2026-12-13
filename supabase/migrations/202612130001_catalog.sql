-- MahawiPlay 8 / GPL-3.0-or-later. Apply to a new Supabase project first.
begin;
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
create table public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 username text unique check(username ~ '^[a-zA-Z0-9_]{3,32}$'), display_name text,
 avatar_url text, created_at timestamptz not null default now()
);
create table public.artists (
 id uuid primary key default gen_random_uuid(), mbid uuid unique, name text not null check(length(name) between 1 and 500),
 biography text, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.artist_aliases (artist_id uuid references public.artists on delete cascade, alias text not null, primary key(artist_id,alias));
create table public.artist_images (
 id uuid primary key default gen_random_uuid(), artist_id uuid not null references public.artists on delete cascade,
 url text not null check(url like 'https://%'), author text not null, license text not null, attribution_url text not null, unique(artist_id,url)
);
create table public.albums (
 id uuid primary key default gen_random_uuid(), mbid uuid unique, title text not null, release_date date,
 cover_url text, updated_at timestamptz not null default now()
);
create table public.album_artists (album_id uuid references public.albums on delete cascade, artist_id uuid references public.artists on delete cascade, primary key(album_id,artist_id));
create table public.tracks (
 id uuid primary key default gen_random_uuid(), mbid uuid unique, title text not null, album_id uuid references public.albums on delete set null,
 duration_ms integer check(duration_ms>0), release_date date, language text, explicit boolean,
 lyrics_available boolean, updated_at timestamptz not null default now()
);
create table public.track_artists (track_id uuid references public.tracks on delete cascade, artist_id uuid references public.artists on delete cascade, position integer not null default 0 check(position>=0), primary key(track_id,artist_id));
create table public.track_sources (
 id uuid primary key default gen_random_uuid(), track_id uuid not null references public.tracks on delete cascade,
 provider text not null, provider_id text not null, capability text not null check(capability in ('metadata','preview','full','local')),
 authorization text not null check(authorization in ('unknown','public_license','user_owned','provider_entitlement')),
 offline_permitted boolean not null default false, verified_at timestamptz, unique(provider,provider_id),
 check(not offline_permitted or authorization in ('public_license','user_owned','provider_entitlement'))
);
create table public.track_availability (source_id uuid references public.track_sources on delete cascade, territory text not null, available boolean not null, checked_at timestamptz not null default now(), primary key(source_id,territory));
create table public.genres (id uuid primary key default gen_random_uuid(), name text unique not null);
create table public.track_genres (track_id uuid references public.tracks on delete cascade, genre_id uuid references public.genres on delete cascade, primary key(track_id,genre_id));
create table public.playlists (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null references auth.users on delete cascade,
 title text not null check(length(title) between 1 and 200), description text, is_public boolean not null default false, created_at timestamptz not null default now()
);
create table public.playlist_tracks (playlist_id uuid references public.playlists on delete cascade, track_id uuid not null references public.tracks on delete cascade, position integer check(position>=0), primary key(playlist_id,position));
create table public.playlist_followers (user_id uuid references auth.users on delete cascade, playlist_id uuid references public.playlists on delete cascade, primary key(user_id,playlist_id));
create table public.playlist_collaborators (playlist_id uuid references public.playlists on delete cascade, user_id uuid references auth.users on delete cascade, primary key(playlist_id,user_id));
create table public.artist_followers (user_id uuid references auth.users on delete cascade, artist_id uuid references public.artists on delete cascade, primary key(user_id,artist_id));
create table public.liked_tracks (user_id uuid references auth.users on delete cascade, track_id uuid references public.tracks on delete cascade, created_at timestamptz not null default now(), primary key(user_id,track_id));
create table public.saved_albums (user_id uuid references auth.users on delete cascade, album_id uuid references public.albums on delete cascade, primary key(user_id,album_id));
create table public.listening_history (id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users on delete cascade, track_id uuid not null references public.tracks on delete cascade, started_at timestamptz not null default now(), played_ms integer not null check(played_ms>=0));
create table public.listening_events (id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users on delete cascade, track_id uuid references public.tracks on delete cascade, event_type text not null check(event_type in ('play','complete','skip','replay','like','dislike','hide','seek')), position_ms integer check(position_ms>=0), occurred_at timestamptz not null default now());
create table public.search_history (id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users on delete cascade, query text not null check(length(query)<=500), created_at timestamptz not null default now());
create table public.recommendations (user_id uuid references auth.users on delete cascade, track_id uuid references public.tracks on delete cascade, score double precision not null, explanation text, generated_at timestamptz not null default now(), primary key(user_id,track_id));
create table public.generated_playlists (id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users on delete cascade, playlist_id uuid references public.playlists on delete cascade, kind text not null, generated_at timestamptz not null default now());
create table public.listening_statistics (user_id uuid references auth.users on delete cascade, period_start date, played_ms bigint not null default 0 check(played_ms>=0), primary key(user_id,period_start));
create table public.user_preferences (user_id uuid primary key references auth.users on delete cascade, languages text[] not null default '{}', favorite_genres uuid[] not null default '{}', allow_external_listening_data boolean not null default false, allow_social_activity boolean not null default false);
create table public.friends (user_id uuid references auth.users on delete cascade, friend_id uuid references auth.users on delete cascade, primary key(user_id,friend_id), check(user_id<>friend_id));
create table public.friend_requests (id uuid primary key default gen_random_uuid(), sender_id uuid not null references auth.users on delete cascade, recipient_id uuid not null references auth.users on delete cascade, status text not null default 'pending' check(status in ('pending','accepted','declined')), check(sender_id<>recipient_id), unique(sender_id,recipient_id));
create table public.conversations (id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now());
create table public.conversation_members (conversation_id uuid references public.conversations on delete cascade, user_id uuid references auth.users on delete cascade, primary key(conversation_id,user_id));
create table public.messages (id uuid primary key default gen_random_uuid(), conversation_id uuid not null references public.conversations on delete cascade, sender_id uuid not null references auth.users on delete cascade, body text not null check(length(body) between 1 and 4000), created_at timestamptz not null default now());
create table public.notifications (id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users on delete cascade, kind text not null, payload jsonb not null default '{}', read_at timestamptz, created_at timestamptz not null default now());
create table public.listening_rooms (
 id uuid primary key default gen_random_uuid(), host_id uuid not null references auth.users on delete cascade,
 mode text not null check(mode in ('jam','just_us')), is_public boolean not null default false,
 track_id uuid references public.tracks on delete set null, position_ms bigint not null default 0 check(position_ms>=0),
 playing boolean not null default false, revision bigint not null default 0 check(revision>=0),
 state_at timestamptz not null default clock_timestamp(), created_at timestamptz not null default now()
);
create table public.room_participants (room_id uuid references public.listening_rooms on delete cascade, user_id uuid references auth.users on delete cascade, joined_at timestamptz not null default now(), primary key(room_id,user_id));
create table public.shared_queues (room_id uuid references public.listening_rooms on delete cascade, position integer check(position>=0), track_id uuid not null references public.tracks on delete cascade, primary key(room_id,position));
create table public.connected_devices (id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users on delete cascade, label text not null, last_seen timestamptz not null default now());
create table public.playback_sessions (id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users on delete cascade, device_id uuid references public.connected_devices on delete set null, track_id uuid references public.tracks on delete set null, position_ms bigint check(position_ms>=0), updated_at timestamptz not null default now());
create table public.download_records (user_id uuid references auth.users on delete cascade, source_id uuid references public.track_sources on delete cascade, completed_at timestamptz, primary key(user_id,source_id));
-- Do not store tokens, private library URLs, device file paths or provider passwords in public tables.
create table public.provider_connections (id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users on delete cascade, provider text not null, label text, connected_at timestamptz not null default now(), unique(user_id,provider));
create index artists_name_idx on public.artists(lower(name));
create index tracks_title_idx on public.tracks(lower(title));
create index tracks_album_idx on public.tracks(album_id);
create index track_artists_artist_idx on public.track_artists(artist_id);
create index track_sources_track_idx on public.track_sources(track_id);
create index listening_history_user_time_idx on public.listening_history(user_id,started_at desc);
create index listening_events_user_time_idx on public.listening_events(user_id,occurred_at desc);
create index search_history_user_time_idx on public.search_history(user_id,created_at desc);
create index messages_conversation_time_idx on public.messages(conversation_id,created_at);
create index room_participants_user_idx on public.room_participants(user_id);
-- Every table has RLS. Default deny for cloud features until corresponding APIs are ready.
do $$
declare t text;
begin
 foreach t in array array['profiles','artists','artist_aliases','artist_images','albums','album_artists','tracks','track_artists','track_sources','track_availability','genres','track_genres','playlists','playlist_tracks','playlist_followers','playlist_collaborators','artist_followers','liked_tracks','saved_albums','listening_history','listening_events','search_history','recommendations','generated_playlists','listening_statistics','user_preferences','friends','friend_requests','conversations','conversation_members','messages','notifications','listening_rooms','room_participants','shared_queues','connected_devices','playback_sessions','download_records','provider_connections'] loop
   execute format('alter table public.%I enable row level security',t);
   execute format('revoke all on public.%I from public, anon, authenticated',t);
   execute format('grant all on public.%I to service_role',t);
 end loop;
 foreach t in array array['artists','artist_aliases','artist_images','albums','album_artists','tracks','track_artists','track_availability','genres','track_genres'] loop
   execute format('grant select on public.%I to anon, authenticated',t);
   execute format('create policy catalog_read on public.%I for select using (true)',t);
 end loop;
 -- Source IDs remain read-only and restricted to authenticated users; no secrets are stored here.
 grant select on public.track_sources to authenticated;
 create policy source_read on public.track_sources for select to authenticated using (capability <> 'local' and authorization <> 'user_owned');
 grant select,insert,update,delete on public.profiles to authenticated;
 create policy own_profile on public.profiles for all to authenticated using ((select auth.uid())=id) with check ((select auth.uid())=id);
 foreach t in array array['artist_followers','liked_tracks','saved_albums','listening_history','listening_events','search_history','user_preferences','connected_devices','provider_connections'] loop
   execute format('grant select,insert,update,delete on public.%I to authenticated',t);
   execute format('create policy owner_only on public.%I for all to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id)',t);
 end loop;
 foreach t in array array['recommendations','generated_playlists','listening_statistics','notifications'] loop
   execute format('grant select on public.%I to authenticated',t);
   execute format('create policy own_read on public.%I for select to authenticated using ((select auth.uid())=user_id)',t);
 end loop;
 grant select,insert,update,delete on public.playlists to authenticated;
 create policy playlist_read on public.playlists for select to authenticated using (owner_id=(select auth.uid()) or is_public);
 create policy playlist_insert on public.playlists for insert to authenticated with check(owner_id=(select auth.uid()));
 create policy playlist_update on public.playlists for update to authenticated using(owner_id=(select auth.uid())) with check(owner_id=(select auth.uid()));
 create policy playlist_delete on public.playlists for delete to authenticated using(owner_id=(select auth.uid()));
 grant select,insert,update,delete on public.playlist_tracks to authenticated;
 create policy playlist_track_read on public.playlist_tracks for select to authenticated using(exists(select 1 from public.playlists p where p.id=playlist_id and (p.owner_id=(select auth.uid()) or p.is_public)));
 create policy playlist_track_owner on public.playlist_tracks for all to authenticated using(exists(select 1 from public.playlists p where p.id=playlist_id and p.owner_id=(select auth.uid()))) with check(exists(select 1 from public.playlists p where p.id=playlist_id and p.owner_id=(select auth.uid())));
end $$;
-- Future Jam uses atomic revision updates on server; no unrestricted client writes.
-- No room/messaging/friend/device-remote grants yet: require verified server functions and invitation checks.
commit;
