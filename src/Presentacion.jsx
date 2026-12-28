import { useEffect, useRef, useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Volume2 } from 'lucide-react'

/** Se reproduce solo mientras se ve. Empieza sin sonido: los navegadores bloquean lo contrario. */
export default function Presentacion() {
  const ref = useRef(null)
  const [mudo, setMudo] = useState(true)

  useEffect(() => {
    const video = ref.current
    const quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let enPantalla = false
    const actualizar = () => {
      if (!enPantalla || document.hidden) video.pause()
      else if (!quieto) video.play().catch(() => {}) // si el navegador lo impide, quedan los controles
    }
    const vigilar = new IntersectionObserver(
      ([entrada]) => {
        enPantalla = entrada.isIntersecting
        actualizar()
      },
      { threshold: 0.4 },
    )
    vigilar.observe(video)
    document.addEventListener('visibilitychange', actualizar)
    return () => {
      vigilar.disconnect()
      document.removeEventListener('visibilitychange', actualizar)
    }
  }, [])

  return (
    <div className="pantalla">
      <video
        ref={ref}
        src="./video/presentacion.mp4"
        poster="./video/presentacion.webp"
        aria-label="Video de presentación de Decadencia Studio"
        preload="none"
        controls
        loop
        playsInline
        muted={mudo}
        onVolumeChange={(e) => setMudo(e.currentTarget.muted)}
      />
      {mudo && (
        <div className="sonido">
          <Button label="Activar sonido" icon={<Volume2 />} onClick={() => setMudo(false)} />
        </div>
      )}
    </div>
  )
}
