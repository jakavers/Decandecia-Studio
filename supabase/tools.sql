-- Categoría Tools. Ya está aplicado en Supabase.
alter table public.productos drop constraint productos_categoria_check;
alter table public.productos add constraint productos_categoria_check check (categoria in
  ('dj', 'baile', 'economia', 'efectos', 'admin', 'ui', 'tools', 'discoteca', 'evento', 'estudio', 'kit'));
