import { useCallback, useEffect, useRef, useState } from 'react'
import {
  FileCheck, FileX, Link2, LogOut, Package, Pencil, Plus, Save, Search, Share2, Store, Trash2, Users,
} from 'lucide-react'
import IconoRed from './IconoRed.jsx'
import { ICONO_CATEGORIA, REDES } from './iconos.js'
import { archivos, CATEGORIAS, imagenes, supabase, textoPrecio, urlImagen } from './supabase.js'
import { normalizarTiktok } from './tiktok.js'
import Ventana from './Ventana.jsx'
import './Admin.css'

const SEMANA = 7 * 24 * 60 * 60
const BUCKETS = { imagen: imagenes, archivo: archivos }
const IMAGENES = 'image/png,image/jpeg,image/webp,image/gif,image/avif'

const texto = (datos, campo) => datos.get(campo).trim()

async function subir(bucket, archivo) {
  // Nombre aleatorio: evita choques y que se pueda adivinar la ruta. Se conserva la extensión.
  const ruta = crypto.randomUUID() + (archivo.name.match(/\.\w+$/)?.[0] ?? '')
  const { error } = await bucket.upload(ruta, archivo)
  if (error) throw error
  return ruta
}

async function guardarFila(tabla, fila, datos, anterior) {
  const nuevos = [] // para no dejar archivos sueltos si algo falla
  try {
    for (const [campo, bucket] of Object.entries(BUCKETS)) {
      if (!datos.get(campo)?.size) continue
      fila[campo] = await subir(bucket, datos.get(campo))
      nuevos.push([campo, bucket])
    }
    const { error } = await (anterior
      ? supabase.from(tabla).update(fila).eq('id', anterior.id).select().single()
      : supabase.from(tabla).insert(fila))
    if (error) throw error
  } catch (e) {
    for (const [campo, bucket] of nuevos) await bucket.remove([fila[campo]])
    throw e
  }
  for (const [campo, bucket] of nuevos)
    if (anterior?.[campo]) await bucket.remove([anterior[campo]])
}

async function borrarFila(tabla, fila) {
  const { error } = await supabase.from(tabla).delete().eq('id', fila.id)
  if (error) throw error
  for (const [campo, bucket] of Object.entries(BUCKETS))
    if (fila[campo]) await bucket.remove([fila[campo]])
}

// Este panel solo es la interfaz: los permisos reales están en supabase/*.sql (RLS).
export default function Admin() {
  const [userId, setUserId] = useState() // undefined: cargando, null: sin sesión

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_evento, sesion) =>
      setUserId(sesion?.user.id ?? null),
    )
    return () => data.subscription.unsubscribe()
  }, [])

  if (userId === undefined) return <p role="status">Cargando…</p>
  return userId ? <Panel key={userId} userId={userId} /> : <Login />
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
    setError(
      error?.code === 'invalid_credentials'
        ? 'Correo o contraseña incorrectos.'
        : error
          ? `No se pudo entrar: ${error.message}`
          : '',
    )
    setEnviando(false)
  }

  return (
    <main className="login">
      <h1>Decadencia Studio</h1>
      <form onSubmit={entrar}>
        <label>
          Correo
          <input name="email" type="email" autoComplete="username" required />
        </label>
        <label>
          Contraseña
          <input name="password" type="password" autoComplete="current-password" required />
        </label>
        {error && <p role="alert">{error}</p>}
        <button className="boton" disabled={enviando}>
          {enviando ? 'Entrando…' : 'Entrar'}
        </button>
      </form>
      <a href="./">Volver a la tienda</a>
    </main>
  )
}

const SECCIONES = {
  productos: ['Productos', Package],
  equipo: ['Equipo', Users],
  redes: ['Redes sociales', Share2],
}

function Panel({ userId }) {
  const [seccion, setSeccion] = useState('productos')
  const [datos, setDatos] = useState(null)
  const [ocupado, setOcupado] = useState(false)
  const [aviso, setAviso] = useState(null) // { error } o { ok }

  const cargar = useCallback(async () => {
    const respuestas = await Promise.all([
      supabase.from('admins').select('user_id').eq('user_id', userId).maybeSingle(),
      supabase.from('productos').select().order('creado', { ascending: false }).order('id'),
      supabase.from('desarrolladores').select().order('id'),
      supabase.from('redes').select(),
    ])
    const fallo = respuestas.find((r) => r.error)
    if (fallo) return setAviso({ error: fallo.error.message })
    const [admin, productos, equipo, redes] = respuestas.map((r) => r.data)
    setDatos({ esAdmin: Boolean(admin), productos, equipo, redes })
  }, [userId])

  useEffect(() => {
    cargar()
  }, [cargar])

  useEffect(() => {
    if (!aviso?.ok) return
    const espera = setTimeout(() => setAviso(null), 4000)
    return () => clearTimeout(espera)
  }, [aviso])

  // Devuelve si la acción salió bien, para saber si se puede cerrar el formulario.
  async function ejecutar(accion, ok) {
    setOcupado(true)
    setAviso(null)
    try {
      await accion()
      await cargar()
      if (ok) setAviso({ ok })
      return true
    } catch (e) {
      setAviso({ error: e.message })
      return false
    } finally {
      setOcupado(false)
    }
  }

  const comunes = { ocupado, ejecutar, error: aviso?.error }

  return (
    <div className="panel">
      <aside>
        <strong className="marca">Decadencia Studio</strong>
        <nav aria-label="Secciones">
          {Object.entries(SECCIONES).map(([clave, [nombre, Icono]]) => (
            <button
              key={clave}
              aria-current={seccion === clave ? 'page' : undefined}
              onClick={() => setSeccion(clave)}
            >
              <Icono /> {nombre}
            </button>
          ))}
        </nav>
        <div className="salida">
          <a href="./">
            <Store /> Ver la tienda
          </a>
          <button onClick={() => supabase.auth.signOut()}>
            <LogOut /> Cerrar sesión
          </button>
        </div>
      </aside>

      <main>
        {aviso?.error && <p role="alert">{aviso.error}</p>}
        <p role="status" className="aviso">
          {aviso?.ok}
        </p>
        {!datos ? (
          !aviso && <p>Cargando…</p>
        ) : !datos.esAdmin ? (
          <p role="alert">Tu cuenta no tiene permisos de administrador.</p>
        ) : seccion === 'productos' ? (
          <Productos productos={datos.productos} equipo={datos.equipo} {...comunes} />
        ) : seccion === 'equipo' ? (
          <Equipo equipo={datos.equipo} productos={datos.productos} {...comunes} />
        ) : (
          <Redes redes={datos.redes} {...comunes} />
        )}
      </main>
    </div>
  )
}

/** Lista con buscador, formulario en ventana y borrado. La usan Productos y Equipo. */
function Coleccion({
  titulo, singular, tabla, filas, vacio, leer, campos, resumen, extra, ocupado, ejecutar, error,
}) {
  const [busqueda, setBusqueda] = useState('')
  const [editando, setEditando] = useState(null) // {} = nuevo
  const cambiado = useRef(false)
  const visibles = filas.filter((f) =>
    f.nombre.toLowerCase().includes(busqueda.trim().toLowerCase()),
  )

  function abrir(fila) {
    cambiado.current = false
    setEditando(fila)
  }

  function cerrar() {
    if (ocupado) return
    if (cambiado.current && !window.confirm('¿Descartar los cambios sin guardar?')) return
    setEditando(null)
  }

  async function guardar(e) {
    e.preventDefault()
    const datos = new FormData(e.currentTarget)
    const anterior = editando.id ? editando : null
    const bien = await ejecutar(
      async () => guardarFila(tabla, await leer(datos), datos, anterior),
      `${texto(datos, 'nombre')}: guardado`,
    )
    if (bien) setEditando(null)
  }

  function borrar(fila) {
    if (window.confirm(`¿Borrar "${fila.nombre}"? No se puede deshacer.`))
      ejecutar(() => borrarFila(tabla, fila), `${fila.nombre}: borrado`)
  }

  return (
    <>
      <div className="barra">
        <h1>{titulo}</h1>
        <label className="buscador">
          <Search />
          <input
            type="search"
            aria-label={`Buscar en ${titulo}`}
            placeholder="Buscar por nombre"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
        </label>
        <button className="boton" onClick={() => abrir({})}>
          <Plus /> Nuevo {singular}
        </button>
      </div>

      {visibles.length === 0 && <p>{filas.length ? 'Nada coincide con esa búsqueda.' : vacio}</p>}
      <ul className="filas">
        {visibles.map((f) => (
          <li key={f.id}>
            {f.imagen ? (
              <img src={urlImagen(f.imagen)} alt="" loading="lazy" />
            ) : (
              <span className="sin-imagen" />
            )}
            {resumen(f)}
            <div className="botones">
              {extra?.(f)}
              <button
                className="icono"
                title="Editar"
                aria-label={`Editar ${f.nombre}`}
                disabled={ocupado}
                onClick={() => abrir(f)}
              >
                <Pencil />
              </button>
              <button
                className="icono"
                title="Borrar"
                aria-label={`Borrar ${f.nombre}`}
                disabled={ocupado}
                onClick={() => borrar(f)}
              >
                <Trash2 />
              </button>
            </div>
          </li>
        ))}
      </ul>

      {editando && (
        <Ventana titulo={`Formulario de ${singular}`} onCerrar={cerrar}>
          <form className="formulario" onSubmit={guardar} onChange={() => (cambiado.current = true)}>
            <h2>{editando.id ? editando.nombre : `Nuevo ${singular}`}</h2>
            {error && <p role="alert">{error}</p>}
            {campos(editando)}
            <div className="final">
              <button type="button" className="boton secundario" disabled={ocupado} onClick={cerrar}>
                Cancelar
              </button>
              <button className="boton" disabled={ocupado}>
                <Save /> {ocupado ? 'Guardando…' : 'Guardar'}
              </button>
            </div>
          </form>
        </Ventana>
      )}
    </>
  )
}

function CampoImagen({ fila }) {
  const [vista, setVista] = useState(fila.imagen && urlImagen(fila.imagen))
  return (
    <label className="ancho campo-imagen">
      {vista && <img src={vista} alt="" />}
      <span>
        Imagen
        <small>
          PNG, JPG, WebP, GIF o AVIF, máximo 5 MB.
          {fila.imagen && ' Déjalo vacío para conservar la actual.'}
        </small>
        <input
          name="imagen"
          type="file"
          accept={IMAGENES}
          onChange={(e) => {
            const [archivo] = e.target.files
            setVista(archivo ? URL.createObjectURL(archivo) : fila.imagen && urlImagen(fila.imagen))
          }}
        />
      </span>
    </label>
  )
}

function Productos({ productos, equipo, ...comunes }) {
  const { ocupado, ejecutar } = comunes
  const [enlace, setEnlace] = useState(null)

  const publicar = (p) =>
    ejecutar(
      async () => {
        const { error } = await supabase
          .from('productos')
          .update({ publicado: !p.publicado })
          .eq('id', p.id)
          .select()
          .single()
        if (error) throw error
      },
      p.publicado ? `${p.nombre}: oculto en la tienda` : `${p.nombre}: publicado`,
    )

  const crearEnlace = (p) =>
    ejecutar(async () => {
      const extension = p.archivo.match(/\.\w+$/)?.[0] ?? ''
      const { data, error } = await archivos.createSignedUrl(p.archivo, SEMANA, {
        download: p.nombre + extension,
      })
      if (error) throw error
      setEnlace({ nombre: p.nombre, url: data.signedUrl })
    })

  return (
    <>
      <Coleccion
        {...comunes}
        titulo="Productos"
        singular="producto"
        tabla="productos"
        filas={productos}
        vacio="Todavía no hay productos. Crea el primero con el botón de arriba."
        leer={async (datos) => ({
          nombre: texto(datos, 'nombre'),
          categoria: datos.get('categoria'),
          descripcion: texto(datos, 'descripcion'),
          funciones: datos.get('funciones').split('\n').map((f) => f.trim()).filter(Boolean),
          precio: datos.get('precio') || null,
          roblox_url: texto(datos, 'roblox_url') || null,
          tiktok_url: await normalizarTiktok(texto(datos, 'tiktok_url')),
          desarrollador_id: datos.get('desarrollador_id') || null,
          destacado: datos.has('destacado'),
          publicado: datos.has('publicado'),
        })}
        campos={(fila) => <CamposProducto fila={fila} equipo={equipo} />}
        resumen={(fila) => <ResumenProducto fila={fila} />}
        extra={(p) => (
          <>
            {p.archivo && (
              <button
                className="icono"
                title="Enlace para cliente"
                aria-label={`Enlace para cliente de ${p.nombre}`}
                disabled={ocupado}
                onClick={() => crearEnlace(p)}
              >
                <Link2 />
              </button>
            )}
            <button
              role="switch"
              className="interruptor"
              title={p.publicado ? 'Visible en la tienda' : 'Oculto en la tienda'}
              aria-checked={p.publicado}
              aria-label={`Publicar ${p.nombre}`}
              disabled={ocupado}
              onClick={() => publicar(p)}
            />
          </>
        )}
      />
      {enlace && (
        <Ventana titulo="Enlace para cliente" className="corta" onCerrar={() => setEnlace(null)}>
          <div className="formulario">
            <h2>{enlace.nombre}</h2>
            <label className="ancho">
              Enlace de descarga
              <small>Cópialo y envíaselo al cliente. Vence en 7 días.</small>
              <input readOnly value={enlace.url} onFocus={(e) => e.target.select()} />
            </label>
          </div>
        </Ventana>
      )}
    </>
  )
}

function ResumenProducto({ fila }) {
  const Icono = ICONO_CATEGORIA[fila.categoria]
  return (
    <div className="resumen">
      <strong>{fila.nombre}</strong>
      <span>
        <Icono /> {CATEGORIAS[fila.categoria]}
      </span>
      <span className={fila.archivo ? undefined : 'falta'}>
        {fila.archivo ? <FileCheck /> : <FileX />} {fila.archivo ? 'Con archivo' : 'Sin archivo'}
      </span>
      <span className="precio">{textoPrecio(fila.precio)}</span>
    </div>
  )
}

function CamposProducto({ fila, equipo }) {
  return (
    <>
      <label className="ancho">
        Nombre
        <input name="nombre" defaultValue={fila.nombre} pattern=".*\S.*" required />
      </label>
      <label>
        Categoría
        <select name="categoria" defaultValue={fila.categoria}>
          {Object.entries(CATEGORIAS).map(([clave, nombre]) => (
            <option key={clave} value={clave}>
              {nombre}
            </option>
          ))}
        </select>
      </label>
      <label>
        Precio en USD
        <input
          name="precio"
          type="number"
          min="0"
          step="0.01"
          placeholder="Vacío = a cotizar"
          defaultValue={fila.precio}
        />
      </label>
      <label>
        Desarrollador
        <select name="desarrollador_id" defaultValue={fila.desarrollador_id ?? ''}>
          <option value="">Sin asignar</option>
          {equipo.map((d) => (
            <option key={d.id} value={d.id}>
              {d.nombre}
            </option>
          ))}
        </select>
      </label>
      <label>
        Servidor de prueba en Roblox
        <input
          name="roblox_url"
          type="url"
          placeholder="Vacío = el servidor general"
          pattern="https://www\.roblox\.com/.*"
          title="Debe empezar por https://www.roblox.com/"
          defaultValue={fila.roblox_url}
        />
      </label>
      <label className="ancho">
        Video de TikTok
        <small>Pega el enlace del video. Se verá dentro del producto en la tienda. Es opcional.</small>
        <input
          name="tiktok_url"
          type="url"
          placeholder="https://www.tiktok.com/@usuario/video/…"
          pattern="https://([a-z]+\.)?tiktok\.com/.+"
          title="Debe ser un enlace de TikTok que empiece por https://"
          defaultValue={fila.tiktok_url}
        />
      </label>
      <label className="ancho">
        Descripción
        <textarea name="descripcion" rows="3" defaultValue={fila.descripcion} />
      </label>
      <label className="ancho">
        Qué incluye
        <small>Una función por línea.</small>
        <textarea name="funciones" rows="5" defaultValue={fila.funciones?.join('\n')} />
      </label>
      <CampoImagen fila={fila} />
      <label className="ancho">
        Archivo que recibe el cliente
        <small>
          .rbxm, .rbxl, .rar o .zip, máximo 50 MB. Es privado: no se ve en la tienda.
          {fila.archivo && ' Déjalo vacío para conservar el actual.'}
        </small>
        <input name="archivo" type="file" accept=".rbxm,.rbxmx,.rbxl,.rar,.zip" />
      </label>
      <label className="casilla">
        <input name="publicado" type="checkbox" defaultChecked={fila.publicado ?? true} />
        Visible en la tienda
      </label>
      <label className="casilla">
        <input name="destacado" type="checkbox" defaultChecked={fila.destacado} />
        Marcar como popular
      </label>
    </>
  )
}

function Equipo({ equipo, productos, ...comunes }) {
  return (
    <Coleccion
      {...comunes}
      titulo="Equipo"
      singular="desarrollador"
      tabla="desarrolladores"
      filas={equipo}
      vacio="Agrega a tus desarrolladores. La sección Equipo aparecerá en la tienda con el primero."
      leer={(datos) => ({
        nombre: texto(datos, 'nombre'),
        rol: texto(datos, 'rol'),
        descripcion: texto(datos, 'descripcion'),
        enlace: texto(datos, 'enlace') || null,
      })}
      campos={(fila) => <CamposDev fila={fila} />}
      resumen={(fila) => (
        <div className="resumen">
          <strong>{fila.nombre}</strong>
          <span>{fila.rol}</span>
          <span>
            <Package /> Productos: {productos.filter((p) => p.desarrollador_id === fila.id).length}
          </span>
        </div>
      )}
    />
  )
}

function CamposDev({ fila }) {
  return (
    <>
      <label>
        Nombre
        <input name="nombre" defaultValue={fila.nombre} pattern=".*\S.*" required />
      </label>
      <label>
        Especialidad
        <input name="rol" placeholder="Programador, modelador…" defaultValue={fila.rol} />
      </label>
      <label className="ancho">
        Descripción
        <textarea name="descripcion" rows="4" defaultValue={fila.descripcion} />
      </label>
      <label className="ancho">
        Enlace de contacto
        <small>Discord, Instagram, portafolio… Es opcional.</small>
        <CampoUrl name="enlace" defaultValue={fila.enlace} />
      </label>
      <CampoImagen fila={fila} />
    </>
  )
}

function CampoUrl(props) {
  return (
    <input
      type="url"
      placeholder="https://"
      pattern="https://.+"
      title="Debe empezar por https://"
      {...props}
    />
  )
}

function Redes({ redes, ocupado, ejecutar }) {
  const actuales = Object.fromEntries(redes.map((r) => [r.tipo, r.url]))

  function guardar(e) {
    e.preventDefault()
    const datos = new FormData(e.currentTarget)
    const tipos = Object.keys(REDES)
    const llenas = tipos
      .map((tipo) => ({ tipo, url: texto(datos, tipo) }))
      .filter((red) => red.url)
    const vacias = tipos.filter((tipo) => !texto(datos, tipo))
    ejecutar(async () => {
      const tabla = () => supabase.from('redes')
      const guardado = llenas.length ? await tabla().upsert(llenas) : {}
      if (guardado.error) throw guardado.error
      const borrado = vacias.length ? await tabla().delete().in('tipo', vacias) : {}
      if (borrado.error) throw borrado.error
    }, 'Redes sociales: guardadas')
  }

  return (
    <>
      <div className="barra">
        <h1>Redes sociales</h1>
      </div>
      <p>
        Deja vacías las que no uses y no saldrán en la tienda. Los botones de compra llevan a
        Discord.
      </p>
      <form className="redes" onSubmit={guardar}>
        {Object.entries(REDES).map(([tipo, { nombre }]) => (
          <label key={tipo}>
            <span>
              <IconoRed tipo={tipo} /> {tipo === 'roblox' ? 'Servidor de Roblox' : nombre}
            </span>
            <CampoUrl name={tipo} defaultValue={actuales[tipo]} />
          </label>
        ))}
        <button className="boton" disabled={ocupado}>
          <Save /> {ocupado ? 'Guardando…' : 'Guardar enlaces'}
        </button>
      </form>
    </>
  )
}
