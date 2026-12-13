-- Host-authorized ending, member-only messages/reactions/dedications.
begin;
create function public.mahawijam_end(p_room uuid) returns void language plpgsql security definer set search_path='' as $$
begin
 delete from public.listening_rooms where id=p_room and host_id=auth.uid();
 if not found then raise exception 'Host permission required';end if;
end $$;
revoke all on function public.mahawijam_end(uuid) from public,anon,authenticated;
grant execute on function public.mahawijam_end(uuid) to authenticated;
create table public.room_events (
 id uuid primary key default gen_random_uuid(),room_id uuid not null references public.listening_rooms on delete cascade,
 sender_id uuid not null references auth.users on delete cascade,kind text not null check(kind in ('message','reaction','dedication')),
 body text not null check(length(body) between 1 and 500),track_id uuid references public.tracks on delete set null,
 created_at timestamptz not null default clock_timestamp()
);
create index room_events_room_time on public.room_events(room_id,created_at desc);
alter table public.room_events enable row level security;
revoke all on public.room_events from public,anon,authenticated;
grant select,insert on public.room_events to authenticated;
grant all on public.room_events to service_role;
create policy room_events_read on public.room_events for select to authenticated using(private.is_room_member(room_id));
create policy room_events_send on public.room_events for insert to authenticated with check(private.is_room_member(room_id) and sender_id=(select auth.uid()));
commit;
