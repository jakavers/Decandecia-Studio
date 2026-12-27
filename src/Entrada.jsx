import { useEffect, useRef } from 'react'

/** Aparece al entrar en pantalla. La animación está en App.css (.entra). */
export default function Entrada({ como: Etiqueta = 'div', className = '', ...props }) {
  const ref = useRef(null)

  useEffect(() => {
    const vigilar = new IntersectionObserver(
      ([entrada]) => {
        if (!entrada.isIntersecting) return
        entrada.target.classList.add('visto')
        vigilar.disconnect()
      },
      { rootMargin: '0px 0px -8%' },
    )
    vigilar.observe(ref.current)
    return () => vigilar.disconnect()
  }, [])

  return <Etiqueta ref={ref} className={`entra ${className}`} {...props} />
}
