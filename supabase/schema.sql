-- Run once in Supabase: SQL Editor > New query > paste > Run. Safe to run again.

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
insert into public.settings (id, data) values (1, '{"app_name":"आपत्ती सज्ज महाराष्ट्र","tagline":"योग्य माहिती. योग्य कृती. सुरक्षित जीवन.","logo_primary":"","logo_secondary":"","color_primary":"#12335b","color_accent":"#c2410c","color_background":"#f7f5f0","contacts":[{"label":"आपत्कालीन मदत","number":"112"},{"label":"अग्निशमन दल","number":"101"},{"label":"रुग्णवाहिका","number":"108"},{"label":"जिल्हा नियंत्रण कक्ष","number":"1077"}],"autoplay_next":true,"home_circle_size":"large","home_show_tagline":true,"home_show_contacts":true}'::jsonb)
on conflict (id) do nothing;

insert into public.categories (id, name_mr, name_en, color, image_url, sort_order) values
  ('fire', 'आग', 'Fire', '#c62828', '/illustrations/fire.svg', 0),
  ('flood', 'पूर', 'Flood', '#1565c0', '/illustrations/flood.svg', 1),
  ('earthquake', 'भूकंप', 'Earthquake', '#795548', '/illustrations/earthquake.svg', 2),
  ('lightning', 'वीज पडणे', 'Lightning Strike', '#4527a0', '/illustrations/lightning.svg', 3),
  ('cyclone', 'वादळ व चक्रीवादळ', 'Storm and Cyclone', '#00695c', '/illustrations/cyclone.svg', 4),
  ('heatwave', 'उष्णतेची लाट', 'Heat Wave', '#e65100', '/illustrations/heatwave.svg', 5),
  ('landslide', 'दरड कोसळणे', 'Landslide', '#8d5524', '/illustrations/landslide.svg', 6),
  ('drought', 'दुष्काळ', 'Drought', '#a66a00', '/illustrations/drought.svg', 7),
  ('gas-leak', 'गॅस गळती', 'Gas Leak', '#6a1b9a', '/illustrations/gas-leak.svg', 8),
  ('electrical', 'विद्युत अपघात', 'Electrical Accident', '#b7791f', '/illustrations/electrical.svg', 9),
  ('road-accident', 'रस्ते अपघात', 'Road Accident', '#37474f', '/illustrations/road-accident.svg', 10),
  ('first-aid', 'प्रथमोपचार', 'First Aid', '#2e7d32', '/illustrations/first-aid.svg', 11),
  ('stampede', 'चेंगराचेंगरी', 'Stampede', '#ad1457', '/illustrations/stampede.svg', 12),
  ('industrial', 'औद्योगिक आपत्ती', 'Industrial Disaster', '#455a64', '/illustrations/industrial.svg', 13),
  ('drowning', 'पाण्यात बुडणे', 'Drowning', '#0277bd', '/illustrations/drowning.svg', 14),
  ('forest-fire', 'वनवा', 'Forest Fire', '#bf360c', '/illustrations/forest-fire.svg', 15),
  ('biological', 'जैविक आपत्ती', 'Biological Disaster', '#558b2f', '/illustrations/biological.svg', 16),
  ('preparedness', 'आपत्कालीन तयारी', 'Emergency Preparedness', '#00838f', '/illustrations/preparedness.svg', 17)
on conflict (id) do nothing;

insert into public.videos (id, category_id, title_mr, title_en, sort_order, published) values
  ('fire-1', 'fire', 'आग लागल्यास काय करावे?', 'What to do in case of fire', 0, true),
  ('fire-2', 'fire', 'धुरापासून स्वतःचा बचाव कसा करावा?', 'How to protect yourself from smoke', 1, true),
  ('fire-3', 'fire', 'अग्निशामक यंत्र कसे वापरावे?', 'How to use a fire extinguisher', 2, true),
  ('fire-4', 'fire', 'अंगावरील कपड्यांना आग लागल्यास काय करावे?', 'What to do if your clothes catch fire', 3, true),
  ('fire-5', 'fire', 'आगीमध्ये अडकल्यास काय करावे?', 'What to do if trapped in a fire', 4, true),
  ('fire-6', 'fire', 'स्वयंपाकघरात आग लागल्यास काय करावे?', 'Kitchen fire', 5, true),
  ('fire-7', 'fire', 'गॅस गळती झाल्यास काय करावे?', 'What to do in a gas leak', 6, true),
  ('fire-8', 'fire', 'विजेमुळे आग लागल्यास काय करावे?', 'Electrical fire', 7, true),
  ('fire-9', 'fire', 'तेलाला आग लागल्यास काय करावे?', 'Oil fire', 8, true),
  ('fire-10', 'fire', 'इमारतीला आग लागल्यास बाहेर कसे पडावे?', 'Evacuating a building on fire', 9, true),
  ('fire-11', 'fire', 'भाजलेल्या व्यक्तीला प्रथमोपचार कसे द्यावेत?', 'First aid for burns', 10, true),
  ('fire-12', 'fire', 'अग्निशामक यंत्रांचे प्रकार', 'Types of fire extinguishers', 11, true),
  ('fire-13', 'fire', 'अग्निशमन दलाला मदतीसाठी कसे बोलवावे?', 'How to call the fire brigade', 12, true),
  ('fire-14', 'fire', 'शाळेत आग लागल्यास काय करावे?', 'Fire at school', 13, true),
  ('fire-15', 'fire', 'वाहनाला आग लागल्यास काय करावे?', 'Vehicle fire', 14, true),
  ('fire-16', 'fire', 'शेतात आग लागल्यास काय करावे?', 'Farm fire', 15, true),
  ('fire-17', 'fire', 'जंगलात आग लागल्यास काय करावे?', 'Forest fire', 16, true),
  ('fire-18', 'fire', 'घरात आग लागू नये म्हणून काय काळजी घ्यावी?', 'Preventing fire at home', 17, true),
  ('fire-19', 'fire', 'अग्निशमन दलाला आपण कशी मदत करू शकतो?', 'How we can help the fire brigade', 18, true),
  ('fire-20', 'fire', 'आगीपासून बचावासाठी सराव कसा करावा?', 'Fire drills', 19, true)
on conflict (id) do nothing;

-- After creating your administrator under Authentication > Users, run (with your email):
-- insert into public.admins (user_id) select id from auth.users where email = 'you@example.com';
