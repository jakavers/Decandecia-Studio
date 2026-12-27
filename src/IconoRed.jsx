import { REDES } from './iconos.js'

export default function IconoRed({ tipo }) {
  return (
    <svg className="icono-red" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d={REDES[tipo].trazo} />
    </svg>
  )
}
