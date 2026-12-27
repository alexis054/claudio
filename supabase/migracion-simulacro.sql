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
