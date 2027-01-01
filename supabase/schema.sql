-- Estructura y permisos de la tienda. Ya está aplicada en el proyecto de Supabase.
create table public.admins (
  user_id uuid primary key references auth.users on delete cascade
);

create table public.productos (
  id bigint generated always as identity primary key,
  nombre text not null check (trim(nombre) <> ''),
  categoria text not null check (categoria in
    ('dj', 'baile', 'economia', 'efectos', 'admin', 'ui', 'tools', 'discoteca', 'evento', 'estudio', 'kit')),
  descripcion text not null default '',
  funciones text[] not null default '{}',
  precio numeric(10, 2) check (precio >= 0), -- USD; vacío = a cotizar
  destacado boolean not null default false,
  roblox_url text check (roblox_url like 'https://www.roblox.com/%'),
  imagen text, -- 'fotos/...' (carpeta public) o ruta en el bucket "imagenes"
  archivo text, -- ruta en el bucket privado "archivos"
  publicado boolean not null default false,
  creado timestamptz not null default now()
);

alter table public.admins enable row level security;
alter table public.productos enable row level security;

revoke all on public.admins, public.productos from anon, authenticated;
grant select on public.productos to anon;
grant select, insert, update, delete on public.productos to authenticated;
-- Nadie puede hacerse admin desde la página: solo desde el panel de Supabase.
grant select on public.admins to authenticated;

create policy "ver si soy admin" on public.admins
  for select to authenticated using (user_id = (select auth.uid()));

create function public.es_admin() returns boolean
  language sql stable set search_path = ''
  as $$ select exists (select 1 from public.admins where user_id = (select auth.uid())) $$;

create policy "todos ven lo publicado" on public.productos
  for select to anon, authenticated using (publicado);
create policy "admin gestiona productos" on public.productos
  for all to authenticated
  using ((select public.es_admin())) with check ((select public.es_admin()));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('imagenes', 'imagenes', true, 5242880,
   array['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/avif']),
  ('archivos', 'archivos', false, 52428800, null);

create policy "admin gestiona imagenes y archivos" on storage.objects
  for all to authenticated
  using (bucket_id in ('imagenes', 'archivos') and (select public.es_admin()))
  with check (bucket_id in ('imagenes', 'archivos') and (select public.es_admin()));
