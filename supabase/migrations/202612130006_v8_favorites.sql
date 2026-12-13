-- V8 shared favorites. Only room members can see or save them.
begin;
create table public.room_favorites (
 room_id uuid not null references public.listening_rooms on delete cascade,
 user_id uuid not null references auth.users on delete cascade,
 track_id uuid not null references public.tracks on delete cascade,
 created_at timestamptz not null default clock_timestamp(),
 primary key(room_id,user_id,track_id),
 foreign key(room_id,user_id) references public.room_participants(room_id,user_id) on delete cascade
);
alter table public.room_favorites enable row level security;
revoke all on public.room_favorites from public,anon,authenticated;
grant select,insert,delete on public.room_favorites to authenticated;
grant all on public.room_favorites to service_role;
create policy room_favorites_read on public.room_favorites for select to authenticated using(private.is_room_member(room_id));
create policy room_favorites_insert on public.room_favorites for insert to authenticated with check(private.is_room_member(room_id) and user_id=(select auth.uid()));
create policy room_favorites_delete on public.room_favorites for delete to authenticated using(private.is_room_member(room_id) and user_id=(select auth.uid()));
commit;
