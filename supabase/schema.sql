-- Escuela de Conductores Claudio: esquema de base de datos para Supabase.
-- Ejecutar completo en: Supabase → SQL Editor → New query → Run.

-- ============ TABLAS ============
create table public.profiles (
  municipality text not null default 'zarate' check (municipality in ('zarate','campana')),
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique,
  full_name text not null default '',
  role text not null default 'student' check (role in ('student','admin')),
  course text check (course in ('6','10')),
  phone text not null default '',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  last_seen timestamptz
);

create table public.content_items (
  id uuid primary key default gen_random_uuid(),
  category text not null check (category in
    ('manual','leyes','investigacion','videos-maniobras','videos-transito','videos-mecanica','recomendaciones')),
  kind text not null check (kind in ('pdf','video','text')),
  title text not null,
  description text not null default '',
  url text,                -- enlace externo (por ejemplo, video de YouTube "no listado")
  file_path text,          -- archivo subido al almacenamiento privado
  published boolean not null default true,
  sort int not null default 0,
  created_at timestamptz not null default now()
);

create table public.quiz_questions (
  id uuid primary key default gen_random_uuid(),
  question text not null,
  options jsonb not null check (jsonb_typeof(options) = 'array'),
  correct int not null check (correct >= 0),
  explanation text not null default '',
  published boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  score int not null check (score >= 0),
  total int not null check (total > 0),
  created_at timestamptz not null default now()
);

create table public.content_views (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  item_id uuid not null references public.content_items(id) on delete cascade,
  viewed_at timestamptz not null default now()
);

-- ============ FUNCIONES ============
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin' and active);
$$;

-- Crea el perfil automáticamente cuando se crea un usuario de autenticación.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, username, full_name, course, phone, municipality)
  values (
    new.id,
    lower(coalesce(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1))),
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    nullif(new.raw_user_meta_data->>'course', ''),
    coalesce(new.raw_user_meta_data->>'phone', ''),
    case when new.raw_user_meta_data->>'municipality' = 'campana' then 'campana' else 'zarate' end
  );
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- El alumno registra su último ingreso sin poder editar el resto de su perfil.
create or replace function public.touch_last_seen() returns void
language sql security definer set search_path = public as $$
  update public.profiles set last_seen = now() where id = auth.uid();
$$;

-- ============ SEGURIDAD (RLS) ============
alter table public.profiles       enable row level security;
alter table public.content_items  enable row level security;
alter table public.quiz_questions enable row level security;
alter table public.quiz_attempts  enable row level security;
alter table public.content_views  enable row level security;

-- profiles: cada uno ve el suyo; el administrador ve y edita todos.
create policy "profiles_select" on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin());
create policy "profiles_admin_update" on public.profiles for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- contenido y preguntas: alumnos activos leen lo publicado; el administrador gestiona todo.
create policy "content_read" on public.content_items for select to authenticated
  using ((published and exists (select 1 from public.profiles where id = auth.uid() and active)) or public.is_admin());
create policy "content_admin" on public.content_items for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "questions_read" on public.quiz_questions for select to authenticated
  using ((published and exists (select 1 from public.profiles where id = auth.uid() and active)) or public.is_admin());
create policy "questions_admin" on public.quiz_questions for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- intentos y visitas: el alumno inserta y lee los suyos; el administrador lee todos.
create policy "attempts_insert" on public.quiz_attempts for insert to authenticated
  with check (user_id = auth.uid());
create policy "attempts_select" on public.quiz_attempts for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
create policy "views_insert" on public.content_views for insert to authenticated
  with check (user_id = auth.uid());
create policy "views_select" on public.content_views for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

-- ============ ALMACENAMIENTO PRIVADO (PDF y videos) ============
insert into storage.buckets (id, name, public) values ('campus-files', 'campus-files', false)
  on conflict (id) do nothing;

create policy "files_read" on storage.objects for select to authenticated
  using (bucket_id = 'campus-files' and exists (select 1 from public.profiles where id = auth.uid() and active));
create policy "files_admin_write" on storage.objects for insert to authenticated
  with check (bucket_id = 'campus-files' and public.is_admin());
create policy "files_admin_update" on storage.objects for update to authenticated
  using (bucket_id = 'campus-files' and public.is_admin());
create policy "files_admin_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'campus-files' and public.is_admin());

-- ============ DATOS INICIALES (opcional): preguntas de ejemplo ============
insert into public.quiz_questions (question, options, correct, explanation) values
 ('En una esquina sin semáforo ni señales, ¿quién tiene prioridad de paso?', '["El que viene por la derecha","El que viene por la izquierda","El vehículo más grande","El que llegó con mayor velocidad"]', 0, 'Sin señalización, la prioridad es del vehículo que se aproxima desde la derecha.'),
 ('¿Quiénes deben usar cinturón de seguridad?', '["Solo el conductor","Conductor y acompañante delantero","Todos los ocupantes","Solo en ruta"]', 2, 'El cinturón es obligatorio para todos los ocupantes, en ciudad y en ruta.');

-- ============ PRIMER ADMINISTRADOR ============
-- 1) Authentication → Users → Add user (email de Claudio + contraseña, marcar "Auto Confirm User").
-- 2) Ejecutar, con ese email:
--    update public.profiles set role = 'admin', full_name = 'Claudio González'
--    where id = (select id from auth.users where email = 'EMAIL_DE_CLAUDIO');
