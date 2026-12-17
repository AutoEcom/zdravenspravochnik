-- SEO fields for premium profiles, and a smaller profile-media bucket.
-- Apply after 015_premium_profile_media.sql.
-- Does not change the article-covers bucket.

alter table public.doctors
  add column if not exists meta_title text,
  add column if not exists meta_description text;

alter table public.facilities
  add column if not exists meta_title text,
  add column if not exists meta_description text;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'profile-media',
  'profile-media',
  true,
  1572864,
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
  new.meta_title := old.meta_title;
  new.meta_description := old.meta_description;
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
  new.meta_title := old.meta_title;
  new.meta_description := old.meta_description;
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
