-- Pegar completo en Supabase > SQL Editor > Run. Se ejecuta una sola vez.
begin;

create table public.admins (
  user_id uuid primary key references auth.users on delete cascade
);

create table public.proyectos (
  id bigint generated always as identity primary key,
  titulo text not null check (trim(titulo) <> ''),
  descripcion text not null default '',
  imagen text, -- ruta dentro del bucket "imagenes"
  publicado boolean not null default false,
  creado timestamptz not null default now()
);

alter table public.admins enable row level security;
alter table public.proyectos enable row level security;

revoke all on public.admins, public.proyectos from anon, authenticated;
grant select on public.proyectos to anon;
grant select, insert, update, delete on public.proyectos to authenticated;
-- Nadie puede hacerse admin desde la página: solo desde el SQL Editor.
grant select on public.admins to authenticated;

create policy "ver si soy admin" on public.admins
  for select to authenticated using (user_id = (select auth.uid()));

create function public.es_admin() returns boolean
  language sql stable set search_path = ''
  as $$ select exists (select 1 from public.admins where user_id = (select auth.uid())) $$;

create policy "todos ven lo publicado" on public.proyectos
  for select to anon, authenticated using (publicado);
create policy "admin gestiona proyectos" on public.proyectos
  for all to authenticated
  using ((select public.es_admin())) with check ((select public.es_admin()));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('imagenes', 'imagenes', true, 5242880,
        array['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/avif']);

create policy "admin gestiona imagenes" on storage.objects
  for all to authenticated
  using (bucket_id = 'imagenes' and (select public.es_admin()))
  with check (bucket_id = 'imagenes' and (select public.es_admin()));

commit;
