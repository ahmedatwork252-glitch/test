\set ON_ERROR_STOP on
insert into auth.users(id) values ('00000000-0000-4000-8000-000000000001'),('00000000-0000-4000-8000-000000000002'),('00000000-0000-4000-8000-000000000003');
insert into public.artists(mbid,name) values('00000000-0000-4000-8000-000000000011','SQL test artist');
set role authenticated;
set request.jwt.claim.sub='00000000-0000-4000-8000-000000000001';
insert into public.user_preferences(user_id,languages) values(auth.uid(),array['so']);
select public.mahawijam_create('just_us',false) as created \gset
select (:'created'::jsonb->>'room_id') as rid, (:'created'::jsonb->>'invite') as invite \gset
select set_config('mahawi.test.room',:'rid',false);
select set_config('mahawi.test.invite',:'invite',false);
select public.mahawijam_state(:'rid',0,null,2000,true);
set request.jwt.claim.sub='00000000-0000-4000-8000-000000000002';
do $$
begin
 if exists(select 1 from public.user_preferences) then raise exception 'RLS leaked another account';end if;
 if exists(select 1 from public.listening_rooms) then raise exception 'Private room exposed';end if;
 begin
  perform public.mahawijam_join(current_setting('mahawi.test.room')::uuid,'invalid');
  raise exception 'Invalid invitation was accepted';
 exception when others then
  if sqlerrm<>'Invalid or expired invitation' then raise;end if;
 end;
end $$;
select public.mahawijam_join(:'rid',:'invite');
do $$
begin
 if not exists(select 1 from public.listening_rooms where id=current_setting('mahawi.test.room')::uuid and revision=1 and position_ms=2000 and playing) then raise exception 'Room state not visible to joined participant';end if;
 begin
  perform public.mahawijam_state(current_setting('mahawi.test.room')::uuid,1,null,9000,false);
  raise exception 'Nonhost update accepted';
 exception when others then
  if sqlerrm<>'Host permission or revision conflict' then raise;end if;
 end;
end $$;
set request.jwt.claim.sub='00000000-0000-4000-8000-000000000003';
do $$
begin
 begin
  perform public.mahawijam_join(current_setting('mahawi.test.room')::uuid,current_setting('mahawi.test.invite'));
  raise exception 'Third participant allowed in Just Us';
 exception when others then
  if sqlerrm<>'Room full' then raise;end if;
 end;
end $$;
reset role;
select 'RLS and room authorization tests passed' as result;

-- Verify the quota function enforces a fixed daily allowance per authenticated account.
set role authenticated;
set request.jwt.claim.sub='00000000-0000-4000-8000-000000000001';
do $$begin
 for i in 1..25 loop
  if not public.mahawiai_claim() then raise exception 'Quota denied too early';end if;
 end loop;
 if public.mahawiai_claim() then raise exception 'Quota exceeded';end if;
end$$;
set request.jwt.claim.sub='00000000-0000-4000-8000-000000000002';
do $$begin
 if not public.mahawiai_claim() then raise exception 'Quota leaked between accounts';end if;
end$$;
reset role;
select 'AI rate-limit tests passed' as result;
