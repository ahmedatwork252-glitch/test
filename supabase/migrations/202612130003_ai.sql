-- Server-enforced daily AI quota. No user prompts or messages stored.
begin;
create table private.ai_usage (
 user_id uuid not null references auth.users on delete cascade,
 usage_date date not null,
 requests integer not null default 0 check(requests>=0),
 primary key(user_id,usage_date)
);
create function public.mahawiai_claim() returns boolean
language plpgsql security definer set search_path='' as $$
declare n integer;
begin
 if auth.uid() is null then raise exception 'Authentication required';end if;
 insert into private.ai_usage(user_id,usage_date,requests)
 values(auth.uid(),(now() at time zone 'UTC')::date,1)
 on conflict(user_id,usage_date) do update set requests=private.ai_usage.requests+1
 where private.ai_usage.requests<25 returning requests into n;
 return n is not null;
end $$;
revoke all on function public.mahawiai_claim() from public, anon, authenticated;
grant execute on function public.mahawiai_claim() to authenticated;
commit;
