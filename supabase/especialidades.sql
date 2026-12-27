-- Especialidades de cada desarrollador. Ya está aplicado en Supabase.
alter table public.desarrolladores add column especialidades text[] not null default '{}';
