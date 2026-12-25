-- Novedades normativas SOLO PARA ALUMNOS. Se puede ejecutar más de una vez.
-- Supabase → SQL Editor → pegar todo → Run.
create table if not exists public.news (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(title) between 3 and 200),
  summary text not null check (length(summary) between 3 and 1500),
  area text not null check (area in ('nacional','provincial','zarate','campana')),
  source_name text not null default '',
  source_url text not null default '' check (source_url = '' or source_url ~* '^https?://'),
  published_at date not null default current_date,
  published boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.news add column if not exists kind text not null default '';        -- Ley, Decreto, Ordenanza…
alter table public.news add column if not exists image_path text;                      -- foto en el bucket privado campus-files
alter table public.news add column if not exists auto boolean not null default false;  -- true = lo cargó un proceso automático (borrador)
alter table public.news add column if not exists review boolean not null default false;     -- coincidencia dudosa: pide una mirada rápida
alter table public.news add column if not exists dismissed boolean not null default false;  -- descartada: no se vuelve a proponer
alter table public.news add column if not exists source_ref text;                      -- identificador único de la norma, evita duplicados
drop index if exists public.news_source_ref_key;
create unique index news_source_ref_key on public.news (source_ref);   -- varios NULL permitidos; las automáticas no se repiten
create index if not exists news_published_idx on public.news (published, published_at desc);

alter table public.news enable row level security;
drop policy if exists "news_public_read" on public.news;   -- la versión anterior era pública
drop policy if exists "news_student_read" on public.news;
drop policy if exists "news_admin_write" on public.news;

-- Leen solo alumnos activos (o el administrador), y solo lo publicado.
create policy "news_student_read" on public.news for select to authenticated
  using ((published and exists (select 1 from public.profiles where id = auth.uid() and active)) or public.is_admin());
create policy "news_admin_write" on public.news for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Favoritas de cada alumno (privadas: cada uno ve solo las suyas).
create table if not exists public.news_favorites (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  news_id uuid not null references public.news(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, news_id)
);
alter table public.news_favorites enable row level security;
drop policy if exists "fav_own_read" on public.news_favorites;
drop policy if exists "fav_own_insert" on public.news_favorites;
drop policy if exists "fav_own_delete" on public.news_favorites;
create policy "fav_own_read" on public.news_favorites for select to authenticated using (user_id = auth.uid());
create policy "fav_own_insert" on public.news_favorites for insert to authenticated with check (user_id = auth.uid());
create policy "fav_own_delete" on public.news_favorites for delete to authenticated using (user_id = auth.uid());
