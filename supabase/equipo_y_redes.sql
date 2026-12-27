-- Perfiles de desarrolladores y enlaces editables. Ya está aplicado en Supabase.
create table public.desarrolladores (
  id bigint generated always as identity primary key,
  nombre text not null check (trim(nombre) <> ''),
  rol text not null default '',
  descripcion text not null default '',
  imagen text, -- ruta en el bucket "imagenes"
  enlace text check (enlace ~ '^https://'),
  creado timestamptz not null default now()
);

create table public.redes (
  tipo text primary key check (tipo in
    ('discord', 'roblox', 'instagram', 'tiktok', 'youtube', 'whatsapp', 'x', 'facebook')),
  url text not null check (url ~ '^https://')
);

alter table public.productos
  add column desarrollador_id bigint references public.desarrolladores on delete set null;
create index on public.productos (desarrollador_id);

alter table public.desarrolladores enable row level security;
alter table public.redes enable row level security;

revoke all on public.desarrolladores, public.redes from anon, authenticated;
grant select on public.desarrolladores, public.redes to anon;
grant select, insert, update, delete on public.desarrolladores, public.redes to authenticated;

create policy "todos ven el equipo" on public.desarrolladores
  for select to anon, authenticated using (true);
create policy "admin crea equipo" on public.desarrolladores
  for insert to authenticated with check ((select public.es_admin()));
create policy "admin edita equipo" on public.desarrolladores
  for update to authenticated
  using ((select public.es_admin())) with check ((select public.es_admin()));
create policy "admin borra equipo" on public.desarrolladores
  for delete to authenticated using ((select public.es_admin()));

create policy "todos ven las redes" on public.redes
  for select to anon, authenticated using (true);
create policy "admin crea redes" on public.redes
  for insert to authenticated with check ((select public.es_admin()));
create policy "admin edita redes" on public.redes
  for update to authenticated
  using ((select public.es_admin())) with check ((select public.es_admin()));
create policy "admin borra redes" on public.redes
  for delete to authenticated using ((select public.es_admin()));

insert into public.redes values
  ('discord', 'https://discord.gg/BsbK8gCrT9'),
  ('roblox', 'https://www.roblox.com/es/games/107288715731984/DECADENCIA-STUDIO'),
  ('instagram', 'https://www.instagram.com/jhonadrian39/'),
  ('tiktok', 'https://www.tiktok.com/@adrian_jp5');
