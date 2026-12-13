-- Optional Mahawi Jam backend, not yet connected to the Android room client.
-- GPL-3.0-or-later. No audio or credentials are transferred by the room API.
begin;
create table private.room_invites (
 room_id uuid primary key references public.listening_rooms on delete cascade,
 token_hash bytea not null, expires_at timestamptz not null
);
create function private.is_room_member(p_room uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.room_participants where room_id=p_room and user_id=auth.uid());
$$;
revoke all on function private.is_room_member(uuid) from public, anon, authenticated;
grant usage on schema private to authenticated;
grant execute on function private.is_room_member(uuid) to authenticated;
grant select on public.listening_rooms,public.room_participants,public.shared_queues to authenticated;
create policy room_read on public.listening_rooms for select to authenticated using(private.is_room_member(id));
create policy participants_read on public.room_participants for select to authenticated using(private.is_room_member(room_id));
create policy queue_read on public.shared_queues for select to authenticated using(private.is_room_member(room_id));

create function public.mahawijam_create(p_mode text default 'jam',p_public boolean default false)
returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); rid uuid; secret text:=gen_random_uuid()::text;
begin
 if u is null then raise exception 'Authentication required';end if;
 if p_mode not in ('jam','just_us') then raise exception 'Invalid mode';end if;
 if p_mode='just_us' and p_public then raise exception 'Just Us must be private';end if;
 insert into public.listening_rooms(host_id,mode,is_public) values(u,p_mode,p_public) returning id into rid;
 insert into public.room_participants(room_id,user_id) values(rid,u);
 insert into private.room_invites(room_id,token_hash,expires_at)
 values(rid,sha256(convert_to(secret,'UTF8')),clock_timestamp()+interval '24 hours');
 return jsonb_build_object('room_id',rid,'invite',secret);
end $$;

create function public.mahawijam_join(p_room uuid,p_invite text default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); r public.listening_rooms%rowtype;
begin
 if u is null then raise exception 'Authentication required';end if;
 select * into r from public.listening_rooms where id=p_room for update;
 if not found then raise exception 'Room unavailable';end if;
 if exists(select 1 from public.room_participants where room_id=p_room and user_id=u) then return to_jsonb(r);end if;
 if not r.is_public and not exists(select 1 from private.room_invites where room_id=p_room and token_hash=sha256(convert_to(p_invite,'UTF8')) and expires_at>clock_timestamp()) then raise exception 'Invalid or expired invitation';end if;
 if r.mode='just_us' and (select count(*) from public.room_participants where room_id=p_room)>=2 then raise exception 'Room full';end if;
 if (select count(*) from public.room_participants where room_id=p_room)>=50 then raise exception 'Room full';end if;
 insert into public.room_participants(room_id,user_id) values(p_room,u);
 return to_jsonb(r);
end $$;

create function public.mahawijam_state(p_room uuid,p_expected_revision bigint,p_track uuid,p_position_ms bigint,p_playing boolean)
returns jsonb language plpgsql security definer set search_path='' as $$
declare r public.listening_rooms%rowtype;
begin
 if auth.uid() is null or p_position_ms<0 or p_position_ms>86400000 or p_position_ms is null or p_playing is null then raise exception 'Invalid playback state';end if;
 update public.listening_rooms set track_id=p_track,position_ms=p_position_ms,playing=p_playing,revision=revision+1,state_at=clock_timestamp()
 where id=p_room and host_id=auth.uid() and revision=p_expected_revision returning * into r;
 if not found then raise exception 'Host permission or revision conflict';end if;
 return to_jsonb(r);
end $$;

create function public.mahawijam_queue(p_room uuid,p_expected_revision bigint,p_tracks uuid[])
returns jsonb language plpgsql security definer set search_path='' as $$
declare r public.listening_rooms%rowtype;
begin
 if auth.uid() is null or p_tracks is null or cardinality(p_tracks)>200 then raise exception 'Invalid queue';end if;
 update public.listening_rooms set revision=revision+1 where id=p_room and host_id=auth.uid() and revision=p_expected_revision returning * into r;
 if not found then raise exception 'Host permission or revision conflict';end if;
 delete from public.shared_queues where room_id=p_room;
 insert into public.shared_queues(room_id,position,track_id)
 select p_room,(ordinality-1)::integer,t from unnest(p_tracks) with ordinality as a(t,ordinality);
 return to_jsonb(r);
end $$;

create function public.mahawijam_transfer(p_room uuid,p_new_host uuid,p_expected_revision bigint)
returns jsonb language plpgsql security definer set search_path='' as $$
declare r public.listening_rooms%rowtype;
begin
 if auth.uid() is null then raise exception 'Authentication required';end if;
 select * into r from public.listening_rooms where id=p_room and host_id=auth.uid() and revision=p_expected_revision for update;
 if not found then raise exception 'Host permission or revision conflict';end if;
 if not exists(select 1 from public.room_participants where room_id=p_room and user_id=p_new_host) then raise exception 'New host is not a participant';end if;
 update public.listening_rooms set host_id=p_new_host,revision=revision+1 where id=p_room returning * into r;
 return to_jsonb(r);
end $$;

create function public.mahawijam_leave(p_room uuid)
returns void language plpgsql security definer set search_path='' as $$
declare r public.listening_rooms%rowtype;
begin
 if auth.uid() is null then raise exception 'Authentication required';end if;
 select * into r from public.listening_rooms where id=p_room for update;
 if not found then return;end if;
 if r.host_id=auth.uid() then
   if exists(select 1 from public.room_participants where room_id=p_room and user_id<>auth.uid()) then raise exception 'Transfer host or close room first';end if;
   delete from public.listening_rooms where id=p_room;
 else delete from public.room_participants where room_id=p_room and user_id=auth.uid();end if;
end $$;
create function public.mahawijam_clock() returns timestamptz
language sql stable set search_path='' as $$ select statement_timestamp(); $$;
revoke all on function public.mahawijam_create(text,boolean),public.mahawijam_join(uuid,text),public.mahawijam_state(uuid,bigint,uuid,bigint,boolean),public.mahawijam_queue(uuid,bigint,uuid[]),public.mahawijam_transfer(uuid,uuid,bigint),public.mahawijam_leave(uuid),public.mahawijam_clock() from public,anon,authenticated;
grant execute on function public.mahawijam_create(text,boolean),public.mahawijam_join(uuid,text),public.mahawijam_state(uuid,bigint,uuid,bigint,boolean),public.mahawijam_queue(uuid,bigint,uuid[]),public.mahawijam_transfer(uuid,uuid,bigint),public.mahawijam_leave(uuid),public.mahawijam_clock() to authenticated;
-- Supabase Realtime publication is available in hosted projects; skip only when testing on ordinary PostgreSQL.
do $$begin
 if exists(select 1 from pg_publication where pubname='supabase_realtime') then
  alter publication supabase_realtime add table public.listening_rooms,public.room_participants,public.shared_queues;
 end if;
end$$;
commit;
