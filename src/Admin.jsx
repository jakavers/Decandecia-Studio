import { useCallback, useEffect, useState } from 'react'
import { imagenes, supabase, urlImagen } from './supabase.js'

// Este panel solo es la interfaz: los permisos reales están en supabase/schema.sql (RLS).
export default function Admin() {
  const [userId, setUserId] = useState() // undefined: cargando, null: sin sesión

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_evento, sesion) =>
      setUserId(sesion?.user.id ?? null),
    )
    return () => data.subscription.unsubscribe()
  }, [])

  return (
    <main className="admin">
      <h1>Panel</h1>
      {userId === undefined ? (
        <p role="status">Cargando…</p>
      ) : userId ? (
        <Panel key={userId} userId={userId} />
      ) : (
        <Login />
      )}
      <a href="#">Ver la página</a>
    </main>
  )
}

function Login() {
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function entrar(e) {
    e.preventDefault()
    const datos = new FormData(e.currentTarget)
    setEnviando(true)
    const { error } = await supabase.auth.signInWithPassword({
      email: datos.get('email'),
      password: datos.get('password'),
    })
    setError(error ? `No se pudo entrar: ${error.message}` : '')
    setEnviando(false)
  }

  return (
    <form onSubmit={entrar}>
      <label>
        Correo
        <input name="email" type="email" autoComplete="username" required />
      </label>
      <label>
        Contraseña
        <input name="password" type="password" autoComplete="current-password" required />
      </label>
      <button disabled={enviando}>Entrar</button>
      {error && <p role="alert">{error}</p>}
    </form>
  )
}

function Panel({ userId }) {
  const [esAdmin, setEsAdmin] = useState()
  const [proyectos, setProyectos] = useState([])
  const [editando, setEditando] = useState(null)
  const [version, setVersion] = useState(0) // cambia para vaciar el formulario
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState('')

  const cargar = useCallback(async () => {
    const [admin, lista] = await Promise.all([
      supabase.from('admins').select('user_id').eq('user_id', userId).maybeSingle(),
      supabase.from('proyectos').select().order('creado', { ascending: false }),
    ])
    const fallo = admin.error ?? lista.error
    if (fallo) return setError(fallo.message)
    setEsAdmin(Boolean(admin.data))
    setProyectos(lista.data)
  }, [userId])

  useEffect(() => {
    cargar()
  }, [cargar])

  async function ejecutar(accion) {
    setOcupado(true)
    setError('')
    try {
      await accion()
      await cargar()
    } catch (e) {
      setError(e.message)
    } finally {
      setOcupado(false)
    }
  }

  function abrir(proyecto) {
    setEditando(proyecto)
    setVersion((v) => v + 1)
  }

  function guardar(e) {
    e.preventDefault()
    const datos = new FormData(e.currentTarget)
    const archivo = datos.get('archivo')
    ejecutar(async () => {
      const fila = {
        titulo: datos.get('titulo').trim(),
        descripcion: datos.get('descripcion').trim(),
        publicado: datos.has('publicado'),
      }
      if (archivo.size) {
        fila.imagen = crypto.randomUUID()
        const { error } = await imagenes.upload(fila.imagen, archivo)
        if (error) throw error
      }
      const tabla = supabase.from('proyectos')
      const { error } = await (editando
        ? tabla.update(fila).eq('id', editando.id).select().single()
        : tabla.insert(fila))
      if (error) {
        if (fila.imagen) await imagenes.remove([fila.imagen])
        throw error
      }
      if (fila.imagen && editando?.imagen) await imagenes.remove([editando.imagen])
      abrir(null)
    })
  }

  function borrar(proyecto) {
    if (!window.confirm(`¿Borrar "${proyecto.titulo}"? No se puede deshacer.`)) return
    ejecutar(async () => {
      const { error } = await supabase.from('proyectos').delete().eq('id', proyecto.id)
      if (error) throw error
      if (proyecto.imagen) await imagenes.remove([proyecto.imagen])
      if (editando?.id === proyecto.id) abrir(null)
    })
  }

  return (
    <>
      {error && <p role="alert">{error}</p>}
      {esAdmin === false && <p role="alert">Tu cuenta no tiene permisos de administrador.</p>}
      {esAdmin && (
        <>
          <form key={version} onSubmit={guardar}>
            <h2>{editando ? 'Editar proyecto' : 'Nuevo proyecto'}</h2>
            <label>
              Título
              <input name="titulo" defaultValue={editando?.titulo} pattern=".*\S.*" required />
            </label>
            <label>
              Descripción
              <textarea name="descripcion" rows="4" defaultValue={editando?.descripcion} />
            </label>
            <label>
              Imagen (máximo 5 MB){editando?.imagen && ': déjalo vacío para conservar la actual'}
              <input
                name="archivo"
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
              />
            </label>
            <label className="casilla">
              <input name="publicado" type="checkbox" defaultChecked={editando?.publicado} />
              Publicado
            </label>
            <div className="acciones">
              <button disabled={ocupado}>{ocupado ? 'Guardando…' : 'Guardar'}</button>
              {editando && (
                <button type="button" disabled={ocupado} onClick={() => abrir(null)}>
                  Cancelar
                </button>
              )}
            </div>
          </form>
          <ul className="proyectos">
            {proyectos.map((p) => (
              <li key={p.id}>
                {p.imagen && <img src={urlImagen(p.imagen)} alt="" loading="lazy" />}
                <h2>{p.titulo}</h2>
                <p>{p.publicado ? 'Publicado' : 'Borrador'}</p>
                <div className="acciones">
                  <button
                    disabled={ocupado}
                    aria-label={`Editar ${p.titulo}`}
                    onClick={() => {
                      abrir(p)
                      window.scrollTo(0, 0)
                    }}
                  >
                    Editar
                  </button>
                  <button
                    disabled={ocupado}
                    aria-label={`Borrar ${p.titulo}`}
                    onClick={() => borrar(p)}
                  >
                    Borrar
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
      <button onClick={() => supabase.auth.signOut()}>Cerrar sesión</button>
    </>
  )
}
