import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'

export default function Ventana({ titulo, className, closedby, onCerrar, children }) {
  const ref = useRef(null)

  useEffect(() => {
    const dialogo = ref.current
    dialogo.showModal()
    return () => dialogo.close()
  }, [])

  return (
    <dialog
      ref={ref}
      className={className}
      closedby={closedby}
      aria-label={titulo}
      onCancel={(e) => {
        // El selector de archivos también emite "cancel": solo interesa el del diálogo.
        if (e.target !== ref.current) return
        e.preventDefault()
        onCerrar()
      }}
    >
      <button type="button" className="icono cerrar" aria-label="Cerrar" onClick={onCerrar}>
        <X />
      </button>
      {children}
    </dialog>
  )
}
