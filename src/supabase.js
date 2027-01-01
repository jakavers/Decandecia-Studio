import { createClient } from '@supabase/supabase-js'

export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
)

export const imagenes = supabase.storage.from('imagenes')
export const archivos = supabase.storage.from('archivos')

// Las fotos del catálogo inicial viven en public/fotos; las del panel, en Supabase.
export const urlImagen = (ruta) =>
  ruta.startsWith('fotos/') ? `./${ruta}` : imagenes.getPublicUrl(ruta).data.publicUrl

export const textoPrecio = (precio) => (precio == null ? 'A cotizar' : `$${precio} USD`)

export const SISTEMAS = {
  dj: 'DJ / Música',
  baile: 'Baile',
  economia: 'Economía',
  efectos: 'Efectos',
  admin: 'Admin',
  ui: 'Pantallas',
  tools: 'Tools',
}
export const MAPAS = { discoteca: 'Discotecas', evento: 'Eventos', estudio: 'Estudios' }
export const CATEGORIAS = { ...SISTEMAS, ...MAPAS, kit: 'Full Kit' }
