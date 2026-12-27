-- Simulacro de examen: bancos de preguntas por municipio e intentos del simulacro.
-- Se puede correr más de una vez sin problemas.

alter table public.quiz_questions add column if not exists bank text not null default 'zarate';
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'quiz_questions_bank_check') then
    alter table public.quiz_questions add constraint quiz_questions_bank_check check (bank in ('zarate', 'campana', 'ambos'));
  end if;
end $$;

alter table public.quiz_attempts add column if not exists mode text not null default 'practica';
alter table public.quiz_attempts add column if not exists bank text;
alter table public.quiz_attempts add column if not exists passed boolean;
alter table public.quiz_attempts add column if not exists seconds int;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'quiz_attempts_mode_check') then
    alter table public.quiz_attempts add constraint quiz_attempts_mode_check check (mode in ('practica', 'simulacro'));
  end if;
end $$;
create index if not exists quiz_attempts_user_mode_idx on public.quiz_attempts (user_id, mode, created_at desc);

-- Municipio de cada alumno (define con qué examen y banco de preguntas practica).
alter table public.profiles add column if not exists municipality text not null default 'zarate';
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'profiles_municipality_check') then
    alter table public.profiles add constraint profiles_municipality_check check (municipality in ('zarate', 'campana'));
  end if;
end $$;

-- Al crear un alumno desde el panel, se guarda el municipio.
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
