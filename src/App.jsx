import { useEffect, useState } from 'react'
import Admin from './Admin.jsx'
import { supabase, urlImagen } from './supabase.js'
import './App.css'

function Inicio() {
  const [proyectos, setProyectos] = useState(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    supabase
      .from('proyectos')
      .select('id, titulo, descripcion, imagen')
      .eq('publicado', true)
      .order('creado', { ascending: false })
      .then(({ data, error }) => {
        if (error) console.error(error)
        setError(Boolean(error))
        setProyectos(data)
      })
  }, [])

  return (
    <main>
      <h1>Decandecia Studio</h1>
      {error ? (
        <p role="alert">No se pudieron cargar los proyectos. Intenta de nuevo más tarde.</p>
      ) : !proyectos ? (
        <p role="status">Cargando…</p>
      ) : proyectos.length === 0 ? (
        <p>Pronto verás aquí nuestros proyectos.</p>
      ) : (
        <ul className="proyectos">
          {proyectos.map((p) => (
            <li key={p.id}>
              {p.imagen && <img src={urlImagen(p.imagen)} alt="" loading="lazy" />}
              <h2>{p.titulo}</h2>
              <p>{p.descripcion}</p>
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}

export default function App() {
  const [hash, setHash] = useState(window.location.hash)

  useEffect(() => {
    const alCambiar = () => setHash(window.location.hash)
    window.addEventListener('hashchange', alCambiar)
    return () => window.removeEventListener('hashchange', alCambiar)
  }, [])

  return hash === '#admin' ? <Admin /> : <Inicio />
}
