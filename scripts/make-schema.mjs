// Writes supabase/schema.sql from lib/seed.json, so the database and the local demo start identically.
import { readFileSync, writeFileSync } from "node:fs";

const seed = JSON.parse(readFileSync(new URL("../lib/seed.json", import.meta.url)));
const q = (s) => `'${String(s).replaceAll("'", "''")}'`;

const categories = seed.categories
  .map(([id, mr, en, color], i) => `  (${q(id)}, ${q(mr)}, ${q(en)}, ${q(color)}, ${q(`/illustrations/${id}.svg`)}, ${i})`)
  .join(",\n");
const videos = seed.fireVideos
  .map(([mr, en], i) => `  (${q(`fire-${i + 1}`)}, 'fire', ${q(mr)}, ${q(en)}, ${i}, true)`)
  .join(",\n");

const sql = `-- Run once in Supabase: SQL Editor > New query > paste > Run. Safe to run again.

create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create table if not exists public.categories (
  id text primary key,
  parent_id text references public.categories(id) on delete cascade,
  name_mr text not null check (length(name_mr) between 1 and 120),
  name_en text not null default '',
  color text not null default '#12335b' check (color ~ '^#[0-9a-fA-F]{6}$'),
  image_url text not null default '',
  sort_order int not null default 0,
  enabled boolean not null default true
);

create table if not exists public.videos (
  id text primary key,
  category_id text not null references public.categories(id) on delete cascade,
  title_mr text not null check (length(title_mr) between 1 and 300),
  title_en text not null default '',
  description text not null default '',
  video_url text not null default '',
  thumbnail_url text not null default '',
  subtitle_url text not null default '',
  duration int not null default 0 check (duration >= 0),
  sort_order int not null default 0,
  published boolean not null default false
);

create table if not exists public.settings (
  id int primary key check (id = 1),
  data jsonb not null default '{}'
);

create index if not exists videos_category on public.videos (category_id, sort_order);

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.admins where user_id = (select auth.uid())) $$;

-- Row-level security: visitors read published content only; only administrators write.
alter table public.admins enable row level security;
alter table public.categories enable row level security;
alter table public.videos enable row level security;
alter table public.settings enable row level security;

drop policy if exists "read enabled" on public.categories;
create policy "read enabled" on public.categories for select using (enabled or public.is_admin());
drop policy if exists "admin write" on public.categories;
create policy "admin write" on public.categories for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "read published" on public.videos;
create policy "read published" on public.videos for select using (
  public.is_admin() or (published and exists (
    select 1 from public.categories c
    left join public.categories p on p.id = c.parent_id
    where c.id = category_id and c.enabled and (c.parent_id is null or p.enabled)
  ))
);
drop policy if exists "admin write" on public.videos;
create policy "admin write" on public.videos for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "read settings" on public.settings;
create policy "read settings" on public.settings for select using (true);
drop policy if exists "admin write" on public.settings;
create policy "admin write" on public.settings for all using (public.is_admin()) with check (public.is_admin());

grant select on public.categories, public.videos, public.settings to anon, authenticated;
grant insert, update, delete on public.categories, public.videos, public.settings to authenticated;

-- Media bucket: public playback, administrator-only changes.
insert into storage.buckets (id, name, public, allowed_mime_types)
values ('media', 'media', true, array['video/mp4','video/webm','image/jpeg','image/png','image/webp','text/vtt'])
on conflict (id) do nothing;

drop policy if exists "media admin read" on storage.objects;
create policy "media admin read" on storage.objects for select using (bucket_id = 'media' and public.is_admin());
drop policy if exists "media admin insert" on storage.objects;
create policy "media admin insert" on storage.objects for insert with check (bucket_id = 'media' and public.is_admin());
drop policy if exists "media admin update" on storage.objects;
create policy "media admin update" on storage.objects for update using (bucket_id = 'media' and public.is_admin());
drop policy if exists "media admin delete" on storage.objects;
create policy "media admin delete" on storage.objects for delete using (bucket_id = 'media' and public.is_admin());

-- Default content. Existing rows are left untouched.
insert into public.settings (id, data) values (1, ${q(JSON.stringify(seed.settings))}::jsonb)
on conflict (id) do nothing;

insert into public.categories (id, name_mr, name_en, color, image_url, sort_order) values
${categories}
on conflict (id) do nothing;

insert into public.videos (id, category_id, title_mr, title_en, sort_order, published) values
${videos}
on conflict (id) do nothing;

-- After creating your administrator under Authentication > Users, run (with your email):
-- insert into public.admins (user_id) select id from auth.users where email = 'you@example.com';
`;

writeFileSync(new URL("../supabase/schema.sql", import.meta.url), sql);
console.log("supabase/schema.sql written");
