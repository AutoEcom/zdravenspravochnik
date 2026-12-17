-- Premium profile media, services, and daily page-view totals.
-- Apply after 014_premium_subscriptions.sql.

alter table public.doctors
  add column if not exists gallery text[] not null default '{}',
  add column if not exists services text[] not null default '{}';

alter table public.facilities
  add column if not exists gallery text[] not null default '{}',
  add column if not exists services text[] not null default '{}';

alter table public.doctors
  drop constraint if exists doctors_gallery_len,
  drop constraint if exists doctors_services_len;

alter table public.facilities
  drop constraint if exists facilities_gallery_len,
  drop constraint if exists facilities_services_len;

alter table public.doctors
  add constraint doctors_gallery_len check (cardinality(gallery) <= 6),
  add constraint doctors_services_len check (cardinality(services) <= 12);

alter table public.facilities
  add constraint facilities_gallery_len check (cardinality(gallery) <= 6),
  add constraint facilities_services_len check (cardinality(services) <= 12);

create table if not exists public.profile_view_days (
  profile_type text not null,
  profile_id uuid not null,
  day date not null,
  views integer not null default 0,
  primary key (profile_type, profile_id, day),
  constraint profile_view_days_type_check check (profile_type in ('doctor', 'facility')),
  constraint profile_view_days_views_check check (views >= 0)
);

create or replace function public.bump_profile_view_day(p_type text, p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_type not in ('doctor', 'facility') then
    return;
  end if;

  insert into public.profile_view_days (profile_type, profile_id, day, views)
  values (p_type, p_id, (timezone('Europe/Sofia', now()))::date, 1)
  on conflict (profile_type, profile_id, day)
  do update set views = public.profile_view_days.views + 1;
end;
$$;

revoke all on table public.profile_view_days from public, anon, authenticated;
revoke all on function public.bump_profile_view_day(text, uuid) from public, anon, authenticated;
grant execute on function public.bump_profile_view_day(text, uuid) to service_role;

alter table public.profile_view_days enable row level security;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'profile-media',
  'profile-media',
  true,
  2097152,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "public read profile media" on storage.objects;
create policy "public read profile media"
on storage.objects
for select
to anon, authenticated
using (bucket_id = 'profile-media');

create or replace function public.freeze_doctor_ownership()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if coalesce(auth.role(), '') <> 'authenticated' then
    return new;
  end if;

  new.profile_id := old.profile_id;
  new.slug := old.slug;
  new.full_name := old.full_name;
  new.title := old.title;
  new.photo_url := old.photo_url;
  new.gallery := old.gallery;
  new.services := old.services;
  new.address := old.address;
  new.specialties := old.specialties;
  new.cities := old.cities;
  new.status := old.status;
  new.is_featured := old.is_featured;
  new.is_premium := old.is_premium;
  new.plan := old.plan;
  new.stripe_customer_id := old.stripe_customer_id;
  new.stripe_subscription_id := old.stripe_subscription_id;
  new.subscription_status := old.subscription_status;
  new.current_period_end := old.current_period_end;
  new.rating := old.rating;
  new.review_count := old.review_count;
  new.is_claimed := old.is_claimed;
  new.claimed_by := old.claimed_by;
  new.created_at := old.created_at;
  return new;
end;
$$;

create or replace function public.freeze_facility_ownership()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if coalesce(auth.role(), '') <> 'authenticated' then
    return new;
  end if;

  new.slug := old.slug;
  new.name := old.name;
  new.facility_type := old.facility_type;
  new.photo_url := old.photo_url;
  new.gallery := old.gallery;
  new.services := old.services;
  new.address := old.address;
  new.specialties := old.specialties;
  new.cities := old.cities;
  new.status := old.status;
  new.is_featured := old.is_featured;
  new.is_premium := old.is_premium;
  new.plan := old.plan;
  new.stripe_customer_id := old.stripe_customer_id;
  new.stripe_subscription_id := old.stripe_subscription_id;
  new.subscription_status := old.subscription_status;
  new.current_period_end := old.current_period_end;
  new.rating := old.rating;
  new.review_count := old.review_count;
  new.is_claimed := old.is_claimed;
  new.claimed_by := old.claimed_by;
  new.created_at := old.created_at;
  return new;
end;
$$;
