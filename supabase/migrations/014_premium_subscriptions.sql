-- Premium subscriptions for claimed doctors and facilities.
-- Apply after 013_profile_requests.sql.

alter table public.doctors
  add column if not exists plan text not null default 'free',
  add column if not exists stripe_customer_id text,
  add column if not exists stripe_subscription_id text,
  add column if not exists subscription_status text,
  add column if not exists current_period_end timestamptz;

alter table public.facilities
  add column if not exists plan text not null default 'free',
  add column if not exists stripe_customer_id text,
  add column if not exists stripe_subscription_id text,
  add column if not exists subscription_status text,
  add column if not exists current_period_end timestamptz;

alter table public.doctors
  drop constraint if exists doctors_plan_check,
  drop constraint if exists doctors_subscription_status_check;

alter table public.facilities
  drop constraint if exists facilities_plan_check,
  drop constraint if exists facilities_subscription_status_check;

alter table public.doctors
  add constraint doctors_plan_check check (plan in ('free', 'premium')),
  add constraint doctors_subscription_status_check check (
    subscription_status is null
    or subscription_status in (
      'incomplete',
      'incomplete_expired',
      'trialing',
      'active',
      'past_due',
      'canceled',
      'unpaid',
      'paused'
    )
  );

alter table public.facilities
  add constraint facilities_plan_check check (plan in ('free', 'premium')),
  add constraint facilities_subscription_status_check check (
    subscription_status is null
    or subscription_status in (
      'incomplete',
      'incomplete_expired',
      'trialing',
      'active',
      'past_due',
      'canceled',
      'unpaid',
      'paused'
    )
  );

create unique index if not exists doctors_stripe_customer_idx
  on public.doctors (stripe_customer_id)
  where stripe_customer_id is not null;

create unique index if not exists doctors_stripe_subscription_idx
  on public.doctors (stripe_subscription_id)
  where stripe_subscription_id is not null;

create unique index if not exists facilities_stripe_customer_idx
  on public.facilities (stripe_customer_id)
  where stripe_customer_id is not null;

create unique index if not exists facilities_stripe_subscription_idx
  on public.facilities (stripe_subscription_id)
  where stripe_subscription_id is not null;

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
