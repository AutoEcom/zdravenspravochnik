-- Requests to be included in the directory. A request is not a public profile.
-- Apply in the Supabase SQL editor.

create table if not exists public.profile_requests (
  id uuid primary key default gen_random_uuid(),
  kind text not null,
  name text not null,
  city_slug text not null,
  specialty_slug text,
  facility_type text,
  phone text not null,
  email text not null,
  address text,
  website text,
  description text,
  accepts_nhif boolean not null default false,
  accepts_children boolean not null default false,
  online_consultation boolean not null default false,
  status text not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profile_requests_kind_check check (kind in ('doctor', 'facility')),
  constraint profile_requests_status_check check (status in ('pending', 'approved', 'rejected')),
  constraint profile_requests_facility_type_check check (
    facility_type is null
    or facility_type in ('hospital', 'clinic', 'practice', 'laboratory', 'pharmacy', 'other')
  ),
  constraint profile_requests_website_check check (
    website is null or website ~* '^https?://'
  )
);

create index if not exists profile_requests_status_created_idx
  on public.profile_requests (status, created_at desc);

drop trigger if exists set_profile_requests_updated_at on public.profile_requests;
create trigger set_profile_requests_updated_at
before update on public.profile_requests
for each row execute function public.set_updated_at();

alter table public.profile_requests enable row level security;

drop policy if exists "admins read profile requests" on public.profile_requests;
create policy "admins read profile requests"
on public.profile_requests
for select
to authenticated
using (
  exists (
    select 1
    from public.profiles
    where profiles.id = auth.uid()
      and profiles.role = 'admin'
  )
);

drop policy if exists "admins update profile requests" on public.profile_requests;
create policy "admins update profile requests"
on public.profile_requests
for update
to authenticated
using (
  exists (
    select 1
    from public.profiles
    where profiles.id = auth.uid()
      and profiles.role = 'admin'
  )
)
with check (
  exists (
    select 1
    from public.profiles
    where profiles.id = auth.uid()
      and profiles.role = 'admin'
  )
);

drop policy if exists "service role full access profile requests" on public.profile_requests;
create policy "service role full access profile requests"
on public.profile_requests
for all
to service_role
using (true)
with check (true);

grant select, update on public.profile_requests to authenticated;
grant all on public.profile_requests to service_role;
