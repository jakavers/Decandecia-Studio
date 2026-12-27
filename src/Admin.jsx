import { useCallback, useEffect, useState } from 'react'
import { archivos, CATEGORIAS, imagenes, supabase, textoPrecio, urlImagen } from './supabase.js'

const SEMANA = 7 * 24 * 60 * 60

async function subir(bucket, archivo) {
  // Nombre aleatorio: evita choques y que se pueda adivinar la ruta. Se conserva la extensión.
  const ruta = crypto.randomUUID() + (archivo.name.match(/\.\w+$/)?.[0] ?? '')
  const { error } = await bucket.upload(ruta, archivo)
  if (error) throw error
  return ruta
}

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
      <h1>Administrador</h1>
      {userId === undefined ? (
        <p role="status">Cargando…</p>
      ) : userId ? (
        <Panel key={userId} userId={userId} />
      ) : (
        <Login />
      )}
      <a href="./">Ver la tienda</a>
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
  const [productos, setProductos] = useState([])
  const [editando, setEditando] = useState(null)
  const [version, setVersion] = useState(0) // cambia para vaciar el formulario
  const [enlace, setEnlace] = useState(null)
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState('')

  const cargar = useCallback(async () => {
    const [admin, lista] = await Promise.all([
      supabase.from('admins').select('user_id').eq('user_id', userId).maybeSingle(),
      supabase.from('productos').select().order('creado', { ascending: false }).order('id'),
    ])
    const fallo = admin.error ?? lista.error
    if (fallo) return setError(fallo.message)
    setEsAdmin(Boolean(admin.data))
    setProductos(lista.data)
  }, [userId])

  useEffect(() => {
    cargar()
  }, [cargar])

  async function ejecutar(accion) {
    setOcupado(true)
    setError('')
    setEnlace(null)
    try {
      await accion()
    } catch (e) {
      setError(e.message)
    } finally {
      setOcupado(false)
    }
  }

  function abrir(producto) {
    setEditando(producto)
    setVersion((v) => v + 1)
    window.scrollTo(0, 0)
  }

  function guardar(e) {
    e.preventDefault()
    const datos = new FormData(e.currentTarget)
    ejecutar(async () => {
      const fila = {
        nombre: datos.get('nombre').trim(),
        categoria: datos.get('categoria'),
        descripcion: datos.get('descripcion').trim(),
        funciones: datos.get('funciones').split('\n').map((f) => f.trim()).filter(Boolean),
        precio: datos.get('precio') || null,
        roblox_url: datos.get('roblox_url').trim() || null,
        destacado: datos.has('destacado'),
        publicado: datos.has('publicado'),
      }
      const nuevos = [] // para no dejar archivos sueltos si algo falla
      try {
        for (const [campo, bucket] of [['imagen', imagenes], ['archivo', archivos]]) {
          if (!datos.get(campo).size) continue
          fila[campo] = await subir(bucket, datos.get(campo))
          nuevos.push([campo, bucket])
        }
        const tabla = supabase.from('productos')
        const { error } = await (editando
          ? tabla.update(fila).eq('id', editando.id).select().single()
          : tabla.insert(fila))
        if (error) throw error
      } catch (e) {
        for (const [campo, bucket] of nuevos) await bucket.remove([fila[campo]])
        throw e
      }
      for (const [campo, bucket] of nuevos)
        if (editando?.[campo]) await bucket.remove([editando[campo]])
      abrir(null)
      await cargar()
    })
  }

  function borrar(producto) {
    if (!window.confirm(`¿Borrar "${producto.nombre}"? No se puede deshacer.`)) return
    ejecutar(async () => {
      const { error } = await supabase.from('productos').delete().eq('id', producto.id)
      if (error) throw error
      if (producto.imagen) await imagenes.remove([producto.imagen])
      if (producto.archivo) await archivos.remove([producto.archivo])
      if (editando?.id === producto.id) abrir(null)
      await cargar()
    })
  }

  function crearEnlace(producto) {
    ejecutar(async () => {
      const extension = producto.archivo.match(/\.\w+$/)?.[0] ?? ''
      const { data, error } = await archivos.createSignedUrl(producto.archivo, SEMANA, {
        download: producto.nombre + extension,
      })
      if (error) throw error
      setEnlace({ id: producto.id, url: data.signedUrl })
    })
  }

  return (
    <>
      {error && <p role="alert">{error}</p>}
      {esAdmin === false && <p role="alert">Tu cuenta no tiene permisos de administrador.</p>}
      {esAdmin && (
        <>
          <form key={version} onSubmit={guardar}>
            <h2>{editando ? `Editar: ${editando.nombre}` : 'Nuevo producto'}</h2>
            <label>
              Nombre
              <input name="nombre" defaultValue={editando?.nombre} pattern=".*\S.*" required />
            </label>
            <label>
              Categoría
              <select name="categoria" defaultValue={editando?.categoria}>
                {Object.entries(CATEGORIAS).map(([clave, texto]) => (
                  <option key={clave} value={clave}>
                    {texto}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Precio en USD (vacío = a cotizar)
              <input
                name="precio"
                type="number"
                min="0"
                step="0.01"
                defaultValue={editando?.precio}
              />
            </label>
            <label>
              Descripción
              <textarea name="descripcion" rows="3" defaultValue={editando?.descripcion} />
            </label>
            <label>
              Funciones (una por línea)
              <textarea name="funciones" rows="5" defaultValue={editando?.funciones.join('\n')} />
            </label>
            <label>
              Enlace del servidor en Roblox (opcional)
              <input
                name="roblox_url"
                type="url"
                pattern="https://www\.roblox\.com/.*"
                title="Debe empezar por https://www.roblox.com/"
                defaultValue={editando?.roblox_url}
              />
            </label>
            <label>
              Imagen, máximo 5 MB{editando?.imagen && ' (vacío = conservar la actual)'}
              <input
                name="imagen"
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
              />
            </label>
            <label>
              Archivo privado .rbxm, máximo 50 MB
              {editando?.archivo && ' (vacío = conservar el actual)'}
              <input name="archivo" type="file" accept=".rbxm,.rbxmx,.rbxl,.rar,.zip" />
            </label>
            <label className="casilla">
              <input name="destacado" type="checkbox" defaultChecked={editando?.destacado} />
              Popular
            </label>
            <label className="casilla">
              <input name="publicado" type="checkbox" defaultChecked={editando?.publicado} />
              Publicado
            </label>
            <div className="acciones">
              <button disabled={ocupado}>{ocupado ? 'Guardando…' : 'Guardar'}</button>
              {editando && (
                <button
                  type="button"
                  className="secundario"
                  disabled={ocupado}
                  onClick={() => abrir(null)}
                >
                  Cancelar
                </button>
              )}
            </div>
          </form>

          <h2>Productos ({productos.length})</h2>
          <ul className="tarjetas">
            {productos.map((p) => (
              <li key={p.id} className="tarjeta">
                {p.imagen && <img src={urlImagen(p.imagen)} alt="" loading="lazy" />}
                <h3>{p.nombre}</h3>
                <p>
                  {CATEGORIAS[p.categoria]} · {textoPrecio(p.precio)} ·{' '}
                  {p.publicado ? 'Publicado' : 'Borrador'} ·{' '}
                  {p.archivo ? 'Con archivo' : 'Sin archivo'}
                </p>
                <div className="acciones">
                  <button
                    className="secundario"
                    disabled={ocupado}
                    aria-label={`Editar ${p.nombre}`}
                    onClick={() => abrir(p)}
                  >
                    Editar
                  </button>
                  <button
                    className="secundario"
                    disabled={ocupado}
                    aria-label={`Borrar ${p.nombre}`}
                    onClick={() => borrar(p)}
                  >
                    Borrar
                  </button>
                  {p.archivo && (
                    <button
                      disabled={ocupado}
                      aria-label={`Enlace de descarga de ${p.nombre}`}
                      onClick={() => crearEnlace(p)}
                    >
                      Enlace para cliente
                    </button>
                  )}
                </div>
                {enlace?.id === p.id && (
                  <label>
                    Cópialo y envíaselo al cliente. Vence en 7 días.
                    <input readOnly value={enlace.url} onFocus={(e) => e.target.select()} />
                  </label>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
      <button className="secundario" onClick={() => supabase.auth.signOut()}>
        Cerrar sesión
      </button>
    </>
  )
}
