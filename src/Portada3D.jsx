import { useEffect, useRef, useState } from 'react'
import { Emblema } from './Logo.jsx'

/** El logotipo en 3D. Mientras carga, o si el equipo no tiene WebGL, se ve el emblema plano. */
export default function Portada3D() {
  const ref = useRef(null)
  const [lista, setLista] = useState(false)

  useEffect(() => {
    let desmontar
    let cancelado = false
    import('./escena3d.js')
      .then(({ montarPortada }) => {
        if (cancelado) return
        desmontar = montarPortada(ref.current)
        setLista(true)
      })
      .catch((e) => console.warn('Sin escena 3D:', e.message))
    return () => {
      cancelado = true
      desmontar?.()
    }
  }, [])

  return (
    <div className="escena" data-lista={lista} aria-hidden="true">
      <canvas ref={ref} />
      <Emblema />
    </div>
  )
}
