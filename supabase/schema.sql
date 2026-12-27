-- Run once in a dedicated Supabase project's SQL Editor.
-- The Express API checks each action. Only the API can call the two RPCs.
begin;
create schema if not exists fixnearby;
revoke all on schema fixnearby from public, anon, authenticated;
create table if not exists fixnearby.revision (
  id int primary key check (id=1), version bigint not null
);
insert into fixnearby.revision values (1,0) on conflict do nothing;
alter table fixnearby.revision enable row level security;

-- Each row holds one typed entity from shared/model.ts. seq preserves display order.
do $$
declare k text;
begin
  foreach k in array array['users','categories','pros','jobs','reviews','messages','notices','reports'] loop
    execute format('create table if not exists fixnearby.%I (
      id text primary key, seq integer not null, data jsonb not null,
      check (data ? ''id'' and data->>''id'' = id)
    )',k);
    execute format('alter table fixnearby.%I enable row level security',k);
  end loop;
end $$;
revoke all on all tables in schema fixnearby from public, anon, authenticated;
insert into fixnearby.categories(id,seq,data) values
  ('s0',1,'{"id":"s0","name":"Plumbing","active":true}'::jsonb),
  ('s1',2,'{"id":"s1","name":"Electrical services","active":true}'::jsonb),
  ('s2',3,'{"id":"s2","name":"Carpentry","active":true}'::jsonb),
  ('s3',4,'{"id":"s3","name":"Painting","active":true}'::jsonb),
  ('s4',5,'{"id":"s4","name":"Appliance repair","active":true}'::jsonb),
  ('s5',6,'{"id":"s5","name":"Home renovation","active":true}'::jsonb),
  ('s6',7,'{"id":"s6","name":"Heating and air conditioning","active":true}'::jsonb),
  ('s7',8,'{"id":"s7","name":"Furniture assembly","active":true}'::jsonb),
  ('s8',9,'{"id":"s8","name":"Locksmith services","active":true}'::jsonb),
  ('s9',10,'{"id":"s9","name":"General handyman services","active":true}'::jsonb)
on conflict do nothing;

create or replace function public.fix_read() returns jsonb
language sql stable security definer set search_path='' as $$
  select jsonb_build_object('version', version, 'state',jsonb_build_object(
    'users', (select coalesce(jsonb_agg(data order by seq),'[]'::jsonb) from fixnearby.users),
    'categories', (select coalesce(jsonb_agg(data order by seq),'[]'::jsonb) from fixnearby.categories),
    'pros', (select coalesce(jsonb_agg(data order by seq),'[]'::jsonb) from fixnearby.pros),
    'jobs', (select coalesce(jsonb_agg(data order by seq),'[]'::jsonb) from fixnearby.jobs),
    'reviews', (select coalesce(jsonb_agg(data order by seq),'[]'::jsonb) from fixnearby.reviews),
    'messages', (select coalesce(jsonb_agg(data order by seq),'[]'::jsonb) from fixnearby.messages),
    'notices', (select coalesce(jsonb_agg(data order by seq),'[]'::jsonb) from fixnearby.notices),
    'reports', (select coalesce(jsonb_agg(data order by seq),'[]'::jsonb) from fixnearby.reports)
  )) from fixnearby.revision where id=1;
$$;

-- Commit only when nobody has changed the snapshot since it was read.
-- Entities are append/update only. Reports close and categories deactivate in place.
create or replace function public.fix_write(expected_version bigint, payload jsonb) returns boolean
language plpgsql security definer set search_path='' as $$
declare k text;
begin
  update fixnearby.revision set version=version+1 where id=1 and version=expected_version;
  if not found then return false; end if;
  foreach k in array array['users','categories','pros','jobs','reviews','messages','notices','reports'] loop
    if jsonb_typeof(payload->k) is distinct from 'array' then
      raise exception 'Invalid collection %', k;
    end if;
    execute format('insert into fixnearby.%I as old (id,seq,data)
      select item->>''id'', n::integer, item from jsonb_array_elements($1) with ordinality as rows(item,n)
      on conflict (id) do update set seq=excluded.seq, data=excluded.data
      where old.data is distinct from excluded.data or old.seq <> excluded.seq',k) using (payload->k);
  end loop;
  return true;
end $$;
revoke all on function public.fix_read() from public,anon,authenticated;
revoke all on function public.fix_write(bigint,jsonb) from public,anon,authenticated;
grant execute on function public.fix_read() to service_role;
grant execute on function public.fix_write(bigint,jsonb) to service_role;

-- No direct client policies. The API checks the profile or booking before serving a file.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('fixnearby','fixnearby',false,1200000,array['image/jpeg'])
on conflict (id) do update set public=false,file_size_limit=1200000,allowed_mime_types=array['image/jpeg'];
commit;
