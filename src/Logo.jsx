import { useId } from 'react'

const S =
  'M73 43C71 35 65 32 58 32C49 32 43 37 43 45C43 62 75 56 75 73C75 82 68 87 58 87C49 87 43 83 41 76'

function Letras({ id }) {
  return (
    <>
      {/* La máscara abre el hueco entre la D y la S. */}
      <mask id={`${id}m`} maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100">
        <path fill="#fff" stroke="none" d="M0 0h100v100H0z" />
        <path d={S} fill="none" stroke="#000" strokeWidth="20" />
      </mask>
      <path mask={`url(#${id}m)`} d="M14 12H52A38 38 0 0 1 80 76" strokeWidth="12" />
      <path d="M20 12V88" strokeWidth="12" />
      <path d={S} strokeWidth="11" />
    </>
  )
}

function Lienzo({ id, viewBox, alto, ...props }) {
  return (
    <svg viewBox={viewBox} fill="none" stroke={`url(#${id})`} aria-hidden="true" {...props}>
      <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={alto * 0.6} y2={alto}>
        <stop offset="0" stopColor="var(--logo-1)" />
        <stop offset=".5" stopColor="var(--logo-2)" />
        <stop offset="1" stopColor="var(--logo-3)" />
      </linearGradient>
      {props.children}
    </svg>
  )
}

export function Monograma() {
  const id = useId()
  return (
    <Lienzo id={id} viewBox="8 2 88 96" alto={100} className="monograma">
      <Letras id={id} />
    </Lienzo>
  )
}

export function Emblema() {
  const id = useId()
  return (
    <Lienzo id={id} viewBox="0 0 200 200" alto={200} className="emblema">
      <path
        strokeWidth="4"
        d="M134.5 14.7A92 92 0 0 1 189.3 77.7M189.3 122.3A92 92 0 0 1 134.5 185.3M65.5 185.3A92 92 0 0 1 10.7 122.3M10.7 77.7A92 92 0 0 1 65.5 14.7"
      />
      <g className="orbita">
        <circle cx="100" cy="100" r="80" strokeWidth="1" strokeDasharray="150 17.5" opacity=".6" />
        <circle cx="100" cy="20" r="3" fill="var(--logo-1)" stroke="none" />
        <circle cx="169.3" cy="140" r="3" fill="var(--logo-2)" stroke="none" />
        <circle cx="30.7" cy="140" r="3" fill="var(--logo-2)" stroke="none" />
      </g>
      <path strokeWidth="6" d="M20 86 6 100l14 14M180 86l14 14-14 14" />
      <path
        className="destello"
        fill="var(--logo-1)"
        stroke="none"
        d="M100 0q1.5 10 12 12q-10.5 1.5-12 12q-1.5-10.5-12-12q10.5-2 12-12z"
      />
      <g transform="translate(51 48) scale(1.04)">
        <Letras id={id} />
      </g>
    </Lienzo>
  )
}

export function Marca() {
  return (
    <span className="marca">
      <Monograma />
      <span>Decadencia Studio</span>
    </span>
  )
}
