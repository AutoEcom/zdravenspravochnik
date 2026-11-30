-- News channel, separate from articles.
-- Apply in the Supabase SQL editor.

create table if not exists public.news (
  id uuid primary key default gen_random_uuid(),
  slug text not null,
  title text not null,
  excerpt text,
  content text not null default '',
  cover_url text,
  cover_image_url text,
  og_image_url text,
  meta_title text,
  meta_description text,
  author_id uuid references public.profiles (id) on delete set null,
  status text not null default 'draft',
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  source_url text,
  source_name text,
  is_featured boolean not null default false,
  constraint news_slug_key unique (slug),
  constraint news_status_check check (status in ('draft', 'published', 'archived')),
  constraint news_source_url_https check (
    source_url is null or source_url ~* '^https://'
  )
);

create index if not exists news_status_published_at_idx
  on public.news (status, published_at desc);

create index if not exists news_featured_idx
  on public.news (is_featured)
  where is_featured = true;

drop trigger if exists set_news_updated_at on public.news;
create trigger set_news_updated_at
before update on public.news
for each row execute function public.set_updated_at();

alter table public.news enable row level security;

drop policy if exists "public read published news" on public.news;
create policy "public read published news"
on public.news
for select
to anon, authenticated
using (status = 'published');

drop policy if exists "admins manage news" on public.news;
create policy "admins manage news"
on public.news
for all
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

drop policy if exists "service role full access news" on public.news;
create policy "service role full access news"
on public.news
for all
to service_role
using (true)
with check (true);

grant select on public.news to anon, authenticated;
grant insert, update, delete on public.news to authenticated;
grant all on public.news to service_role;
