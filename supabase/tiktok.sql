-- Video de TikTok por producto. Ejecutar en Supabase (SQL Editor) ANTES de publicar la web.
alter table public.productos
  add column if not exists tiktok_url text
  check (tiktok_url ~ '^https://www\.tiktok\.com/@[^/]*/(video|photo)/[0-9]+$');
