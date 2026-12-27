const PUBLICACION = /^https:\/\/(?:www\.|m\.)?tiktok\.com\/(@[^/?#]*)\/(video|photo)\/(\d+)/

export const urlReproductor = (url) => {
  const id = url.match(PUBLICACION)?.[3]
  return id && `https://www.tiktok.com/player/v1/${id}?rel=0`
}

/** Deja el enlace en su forma larga y sin rastreo. Los cortos (vm.tiktok.com) se consultan a TikTok. */
export async function normalizarTiktok(url) {
  if (!url) return null
  const largo = url.match(PUBLICACION)
  if (largo) return `https://www.tiktok.com/${largo[1]}/${largo[2]}/${largo[3]}`

  const datos = await fetch(`https://www.tiktok.com/oembed?url=${encodeURIComponent(url)}`)
    .then((r) => r.json())
    .catch(() => null)
  const id = datos?.embed_product_id
  if (!/^\d+$/.test(id))
    throw new Error(
      'No se encontró ese video de TikTok. Revisa que sea público o abre el video en el navegador y copia el enlace completo.',
    )
  return `https://www.tiktok.com/@/video/${id}`
}
