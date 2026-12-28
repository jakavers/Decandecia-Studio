import { useCallback, useEffect, useRef, useState } from 'react'
import { AlertDialog } from '@astryxdesign/core/AlertDialog'
import { AppShell } from '@astryxdesign/core/AppShell'
import { Avatar } from '@astryxdesign/core/Avatar'
import { Badge } from '@astryxdesign/core/Badge'
import { Banner } from '@astryxdesign/core/Banner'
import { Button } from '@astryxdesign/core/Button'
import { CheckboxInput } from '@astryxdesign/core/CheckboxInput'
import { Dialog } from '@astryxdesign/core/Dialog'
import { EmptyState } from '@astryxdesign/core/EmptyState'
import { FileInput } from '@astryxdesign/core/FileInput'
import { Heading } from '@astryxdesign/core/Heading'
import { IconButton } from '@astryxdesign/core/IconButton'
import { Selector } from '@astryxdesign/core/Selector'
import { SideNav, SideNavItem, SideNavSection } from '@astryxdesign/core/SideNav'
import { Spinner } from '@astryxdesign/core/Spinner'
import { Switch } from '@astryxdesign/core/Switch'
import { Table } from '@astryxdesign/core/Table'
import { Text } from '@astryxdesign/core/Text'
import { TextArea } from '@astryxdesign/core/TextArea'
import { TextInput } from '@astryxdesign/core/TextInput'
import { useToast } from '@astryxdesign/core/Toast'
import {
  KeyRound, Link2, LogOut, Package, Pencil, Plus, Search, Share2, Store, Trash2, Users,
} from 'lucide-react'
import IconoRed from './IconoRed.jsx'
import { ICONO_CATEGORIA, REDES } from './iconos.js'
import { Marca, Monograma } from './Logo.jsx'
import { archivos, CATEGORIAS, imagenes, supabase, textoPrecio, urlImagen } from './supabase.js'
import { normalizarTiktok } from './tiktok.js'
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
export default function Admin({ botonModo }) {
  const [userId, setUserId] = useState() // undefined: cargando, null: sin sesión

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_evento, sesion) =>
      setUserId(sesion?.user.id ?? null),
    )
    return () => data.subscription.unsubscribe()
  }, [])

  if (userId === undefined) return <p role="status">Cargando…</p>
  return userId ? (
    <Panel key={userId} userId={userId} botonModo={botonModo} />
  ) : (
    <Login botonModo={botonModo} />
  )
}

// Los campos de Astryx son controlados; aquí basta un valor inicial y leerlos con FormData al enviar.
const conInicial = (Campo, vacio) =>
  function CampoInicial({ inicial, ...props }) {
    const [valor, setValor] = useState(inicial ?? vacio)
    return <Campo value={valor} onChange={setValor} {...props} />
  }
const Entrada = conInicial(TextInput, '')
const Parrafo = conInicial(TextArea, '')
const Opciones = conInicial(Selector, null)
const Casilla = conInicial(CheckboxInput, false)

function exigir(condicion, mensaje) {
  if (!condicion) throw new Error(mensaje)
}

function leerUrl(datos, campo, inicio = 'https://') {
  const url = texto(datos, campo)
  exigir(!url || url.startsWith(inicio), `El enlace debe empezar por ${inicio}`)
  return url || null
}

function leerNombre(datos) {
  const nombre = texto(datos, 'nombre')
  exigir(nombre, 'Escribe el nombre.')
  return nombre
}

function leerPrecio(datos) {
  const escrito = texto(datos, 'precio').replace(',', '.')
  exigir(!escrito || Number(escrito) >= 0, 'El precio debe ser un número, por ejemplo 12.50')
  return escrito || null
}

function Login({ botonModo }) {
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
      <div className="modo">{botonModo}</div>
      <Monograma />
      <Heading level={1}>Decadencia Studio</Heading>
      <form onSubmit={entrar}>
        <Entrada
          label="Correo"
          type="email"
          size="lg"
          htmlName="email"
          autoComplete="username"
          required
        />
        <Entrada
          label="Contraseña"
          type="password"
          size="lg"
          htmlName="password"
          autoComplete="current-password"
          required
        />
        {error && <Banner status="error" title={error} />}
        <Button
          variant="primary"
          size="lg"
          type="submit"
          label="Entrar"
          width="100%"
          isLoading={enviando}
        />
      </form>
      <Button variant="ghost" label="Volver a la tienda" href="./" />
    </main>
  )
}

const SECCIONES = {
  productos: ['Productos', Package],
  equipo: ['Equipo', Users],
  redes: ['Redes sociales', Share2],
  clave: ['Cambiar contraseña', KeyRound],
}

function Panel({ userId, botonModo }) {
  const [seccion, setSeccion] = useState('productos')
  const [datos, setDatos] = useState(null)
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState('')
  const avisar = useToast()

  const cargar = useCallback(async () => {
    const respuestas = await Promise.all([
      supabase.from('admins').select('user_id').eq('user_id', userId).maybeSingle(),
      supabase.from('productos').select().order('creado', { ascending: false }).order('id'),
      supabase.from('desarrolladores').select().order('id'),
      supabase.from('redes').select(),
    ])
    const fallo = respuestas.find((r) => r.error)
    if (fallo) return setError(fallo.error.message)
    const [admin, productos, equipo, redes] = respuestas.map((r) => r.data)
    setDatos({ esAdmin: Boolean(admin), productos, equipo, redes })
  }, [userId])

  useEffect(() => {
    cargar()
  }, [cargar])

  // Devuelve si la acción salió bien, para saber si se puede cerrar el formulario.
  async function ejecutar(accion, ok) {
    setOcupado(true)
    setError('')
    try {
      await accion()
      await cargar()
      if (ok) avisar({ body: ok })
      return true
    } catch (e) {
      setError(e.message)
      return false
    } finally {
      setOcupado(false)
    }
  }

  const comunes = { ocupado, ejecutar, error }

  return (
    <AppShell
      contentPadding={6}
      sideNav={
        <SideNav
          header={<Marca />}
          footerIcons={botonModo}
          footer={
            <>
              <SideNavItem label="Ver la tienda" icon={Store} href="./" />
              <SideNavItem
                label="Cerrar sesión"
                icon={LogOut}
                onClick={() => supabase.auth.signOut()}
              />
            </>
          }
        >
          <SideNavSection title="Administrar" isHeaderHidden>
            {Object.entries(SECCIONES).map(([clave, [nombre, icono]]) => (
              <SideNavItem
                key={clave}
                label={nombre}
                icon={icono}
                isSelected={seccion === clave}
                onClick={() => {
                  setError('')
                  setSeccion(clave)
                }}
              />
            ))}
          </SideNavSection>
        </SideNav>
      }
    >
      <div className="contenido">
        {error && <Banner status="error" title={error} />}
        {!datos ? (
          !error && <Spinner label="Cargando" />
        ) : !datos.esAdmin ? (
          <Banner status="error" title="Tu cuenta no tiene permisos de administrador." />
        ) : seccion === 'productos' ? (
          <Productos productos={datos.productos} equipo={datos.equipo} {...comunes} />
        ) : seccion === 'equipo' ? (
          <Equipo equipo={datos.equipo} productos={datos.productos} {...comunes} />
        ) : seccion === 'redes' ? (
          <Redes redes={datos.redes} {...comunes} />
        ) : (
          <Clave {...comunes} />
        )}
      </div>
    </AppShell>
  )
}

/** Tabla con buscador, formulario en ventana y borrado. La usan Productos y Equipo. */
function Coleccion({
  titulo, singular, tabla, filas, vacio, columnas, leer, campos, extra, ocupado, ejecutar, error,
}) {
  const [busqueda, setBusqueda] = useState('')
  const [editando, setEditando] = useState(null) // {} = nuevo
  const [borrando, setBorrando] = useState(null)
  const [descartando, setDescartando] = useState(false)
  const cambiado = useRef(false)
  const elegidos = useRef({}) // FileInput no viaja en FormData
  const visibles = filas.filter((f) =>
    f.nombre.toLowerCase().includes(busqueda.trim().toLowerCase()),
  )

  function abrir(fila) {
    cambiado.current = false
    elegidos.current = {}
    setEditando(fila)
  }

  function elegir(campo, archivo) {
    cambiado.current = true
    elegidos.current[campo] = archivo
  }

  function cerrar() {
    if (ocupado) return
    if (cambiado.current) setDescartando(true)
    else setEditando(null)
  }

  async function guardar(e) {
    e.preventDefault()
    const datos = new FormData(e.currentTarget)
    for (const [campo, archivo] of Object.entries(elegidos.current))
      if (archivo) datos.set(campo, archivo)
    const anterior = editando.id ? editando : null
    const bien = await ejecutar(
      async () => guardarFila(tabla, await leer(datos), datos, anterior),
      `${texto(datos, 'nombre')}: guardado`,
    )
    if (bien) setEditando(null)
  }

  return (
    <>
      <div className="barra">
        <Heading level={1}>{titulo}</Heading>
        <TextInput
          type="search"
          label={`Buscar en ${titulo}`}
          isLabelHidden
          placeholder="Buscar por nombre"
          startIcon={Search}
          hasClear
          value={busqueda}
          onChange={setBusqueda}
          containerClassName="buscador"
        />
        <Button
          variant="primary"
          label={`Nuevo ${singular}`}
          icon={<Plus />}
          onClick={() => abrir({})}
        />
      </div>

      {visibles.length === 0 ? (
        <EmptyState
          title={filas.length ? 'Nada coincide con esa búsqueda' : `Agrega tu primer ${singular}`}
          description={filas.length ? 'Prueba con otro nombre.' : vacio}
        />
      ) : (
        <Table
          className="tabla"
          data={visibles}
          idKey="id"
          hasHover
          columns={[
            ...columnas,
            {
              key: 'acciones',
              header: 'Acciones',
              width: { type: 'pixel', value: 140 },
              align: 'end',
              renderCell: (f) => (
                <span className="botones">
                  {extra?.(f)}
                  <IconButton
                    variant="ghost"
                    label={`Editar ${f.nombre}`}
                    icon={<Pencil />}
                    isDisabled={ocupado}
                    onClick={() => abrir(f)}
                  />
                  <IconButton
                    variant="ghost"
                    label={`Borrar ${f.nombre}`}
                    icon={<Trash2 />}
                    isDisabled={ocupado}
                    onClick={() => setBorrando(f)}
                  />
                </span>
              ),
            },
          ]}
        />
      )}

      <Dialog
        isOpen={Boolean(editando)}
        onOpenChange={cerrar}
        purpose="form"
        width={820}
        maxHeight="92dvh"
        padding={0}
        aria-label={`Formulario de ${singular}`}
      >
        {editando && (
          <form
            className="formulario"
            noValidate
            onSubmit={guardar}
            onInput={() => (cambiado.current = true)}
          >
            <Heading level={2}>{editando.id ? editando.nombre : `Nuevo ${singular}`}</Heading>
            {campos(editando, elegir)}
            <div className="final">
              {error && <Banner status="error" title={error} />}
              <Button label="Cancelar" isDisabled={ocupado} onClick={cerrar} />
              <Button variant="primary" type="submit" label="Guardar" isLoading={ocupado} />
            </div>
          </form>
        )}
      </Dialog>

      <AlertDialog
        isOpen={Boolean(borrando)}
        onOpenChange={() => setBorrando(null)}
        title={`¿Borrar "${borrando?.nombre}"?`}
        description="También se borran sus archivos. No se puede deshacer."
        cancelLabel="Cancelar"
        actionLabel="Borrar"
        isActionLoading={ocupado}
        onAction={async () => {
          await ejecutar(() => borrarFila(tabla, borrando), `${borrando.nombre}: borrado`)
          setBorrando(null)
        }}
      />
      <AlertDialog
        isOpen={descartando}
        onOpenChange={setDescartando}
        title="¿Descartar los cambios?"
        description="Lo que escribiste no se guardará."
        cancelLabel="Seguir editando"
        actionLabel="Descartar"
        onAction={() => {
          setDescartando(false)
          setEditando(null)
        }}
      />
    </>
  )
}

function CampoArchivo({ campo, elegir, onElegir, ...props }) {
  const [archivo, setArchivo] = useState(null)
  return (
    <FileInput
      {...props}
      value={archivo}
      onChange={(nuevo) => {
        setArchivo(nuevo)
        elegir(campo, nuevo)
        onElegir?.(nuevo)
      }}
    />
  )
}

function CampoImagen({ fila, elegir }) {
  const actual = fila.imagen && urlImagen(fila.imagen)
  const [vista, setVista] = useState(actual)
  return (
    <div className="ancho campo-imagen">
      {vista && <img src={vista} alt="" />}
      <CampoArchivo
        campo="imagen"
        elegir={elegir}
        label="Imagen"
        description={
          'PNG, JPG, WebP, GIF o AVIF, máximo 5 MB.' +
          (fila.imagen ? ' Si no eliges otra, se conserva la actual.' : '')
        }
        accept={IMAGENES}
        maxSize={5 * 1024 * 1024}
        width="100%"
        onElegir={(archivo) => setVista(archivo ? URL.createObjectURL(archivo) : actual)}
      />
    </div>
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
        vacio="Aparecerá en la tienda en cuanto lo guardes como visible."
        columnas={[
          {
            key: 'nombre',
            header: 'Producto',
            width: { type: 'proportional', value: 1, minWidth: 260 },
            renderCell: (p) => (
              <span className="producto">
                {p.imagen ? (
                  <img src={urlImagen(p.imagen)} alt="" loading="lazy" />
                ) : (
                  <span className="sin-imagen">
                    <Monograma />
                  </span>
                )}
                <Text weight="semibold">{p.nombre}</Text>
              </span>
            ),
          },
          {
            key: 'categoria',
            header: 'Categoría',
            width: { type: 'pixel', value: 150 },
            renderCell: (p) => {
              const Icono = ICONO_CATEGORIA[p.categoria]
              return (
                <Text color="secondary">
                  <span className="con-icono">
                    <Icono /> {CATEGORIAS[p.categoria]}
                  </span>
                </Text>
              )
            },
          },
          {
            key: 'precio',
            header: 'Precio',
            width: { type: 'pixel', value: 110 },
            renderCell: (p) => <Text hasTabularNumbers>{textoPrecio(p.precio)}</Text>,
          },
          {
            key: 'archivo',
            header: 'Archivo',
            width: { type: 'pixel', value: 110 },
            renderCell: (p) => (
              <Badge
                variant={p.archivo ? 'green' : 'neutral'}
                label={p.archivo ? 'Listo' : 'Falta'}
              />
            ),
          },
          {
            key: 'publicado',
            header: 'Visible',
            width: { type: 'pixel', value: 90 },
            renderCell: (p) => (
              <Switch
                label={`Mostrar ${p.nombre} en la tienda`}
                isLabelHidden
                value={p.publicado}
                isDisabled={ocupado}
                onChange={() => publicar(p)}
              />
            ),
          },
        ]}
        leer={async (datos) => ({
          nombre: leerNombre(datos),
          categoria: datos.get('categoria'),
          descripcion: texto(datos, 'descripcion'),
          funciones: datos.get('funciones').split('\n').map((f) => f.trim()).filter(Boolean),
          precio: leerPrecio(datos),
          roblox_url: leerUrl(datos, 'roblox_url', 'https://www.roblox.com/'),
          tiktok_url: await normalizarTiktok(texto(datos, 'tiktok_url')),
          desarrollador_id: datos.get('desarrollador_id') || null,
          destacado: datos.has('destacado'),
          publicado: datos.has('publicado'),
        })}
        campos={(fila, elegir) => <CamposProducto fila={fila} equipo={equipo} elegir={elegir} />}
        extra={(p) =>
          p.archivo && (
            <IconButton
              variant="ghost"
              label={`Enlace para cliente de ${p.nombre}`}
              icon={<Link2 />}
              isDisabled={ocupado}
              onClick={() => crearEnlace(p)}
            />
          )
        }
      />
      <Dialog
        isOpen={Boolean(enlace)}
        onOpenChange={() => setEnlace(null)}
        width={520}
        aria-label="Enlace para cliente"
      >
        <div className="enlace">
          <Heading level={2}>{enlace?.nombre}</Heading>
          <TextInput
            label="Enlace de descarga"
            description="Cópialo y envíaselo al cliente. Vence en 7 días."
            isReadOnly
            value={enlace?.url ?? ''}
            onFocus={(e) => e.target.select()}
            width="100%"
          />
          <Button label="Cerrar" onClick={() => setEnlace(null)} />
        </div>
      </Dialog>
    </>
  )
}

const opciones = (pares) => pares.map(([value, label]) => ({ value, label }))

function CamposProducto({ fila, equipo, elegir }) {
  return (
    <>
      <div className="ancho">
        <Entrada label="Nombre" htmlName="nombre" inicial={fila.nombre} isRequired width="100%" />
      </div>
      <Opciones
        label="Categoría"
        htmlName="categoria"
        options={opciones(Object.entries(CATEGORIAS))}
        inicial={fila.categoria ?? 'dj'}
        width="100%"
      />
      <Entrada
        label="Precio en USD"
        htmlName="precio"
        inputMode="decimal"
        placeholder="Vacío = a cotizar"
        inicial={fila.precio == null ? '' : String(fila.precio)}
        width="100%"
      />
      <Opciones
        label="Desarrollador"
        htmlName="desarrollador_id"
        hasClear
        placeholder="Sin asignar"
        options={opciones(equipo.map((d) => [String(d.id), d.nombre]))}
        inicial={fila.desarrollador_id && String(fila.desarrollador_id)}
        width="100%"
      />
      <Entrada
        label="Servidor de prueba en Roblox"
        htmlName="roblox_url"
        type="url"
        placeholder="Vacío = el servidor general"
        inicial={fila.roblox_url}
        width="100%"
      />
      <div className="ancho">
        <Entrada
          label="Video de TikTok"
          description="Pega el enlace del video. Se verá dentro del producto en la tienda."
          htmlName="tiktok_url"
          type="url"
          placeholder="https://www.tiktok.com/@usuario/video/…"
          inicial={fila.tiktok_url}
          width="100%"
        />
      </div>
      <div className="ancho">
        <Parrafo
          label="Descripción"
          htmlName="descripcion"
          rows={3}
          inicial={fila.descripcion}
          width="100%"
        />
      </div>
      <div className="ancho">
        <Parrafo
          label="Qué incluye"
          description="Una función por línea."
          htmlName="funciones"
          rows={5}
          inicial={fila.funciones?.join('\n')}
          width="100%"
        />
      </div>
      <CampoImagen fila={fila} elegir={elegir} />
      <div className="ancho">
        <CampoArchivo
          campo="archivo"
          elegir={elegir}
          label="Archivo que recibe el cliente"
          description={
            '.rbxm, .rbxl, .rar o .zip, máximo 50 MB. Es privado: no se ve en la tienda.' +
            (fila.archivo ? ' Si no eliges otro, se conserva el actual.' : '')
          }
          accept=".rbxm,.rbxmx,.rbxl,.rar,.zip"
          maxSize={50 * 1024 * 1024}
          width="100%"
        />
      </div>
      <Casilla
        label="Visible en la tienda"
        htmlName="publicado"
        inicial={fila.publicado ?? true}
      />
      <Casilla label="Marcar como popular" htmlName="destacado" inicial={fila.destacado} />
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
      vacio="La sección Equipo aparecerá en la tienda con el primero."
      columnas={[
        {
          key: 'nombre',
          header: 'Desarrollador',
          width: { type: 'proportional', value: 1, minWidth: 260 },
          renderCell: (d) => (
            <span className="producto">
              <Avatar
                src={d.imagen ? urlImagen(d.imagen) : undefined}
                name={d.nombre}
                size={40}
                tooltip={false}
              />
              <Text weight="semibold">{d.nombre}</Text>
            </span>
          ),
        },
        { key: 'rol', header: 'Rol' },
        {
          key: 'productos',
          header: 'Productos',
          width: { type: 'pixel', value: 110 },
          renderCell: (d) => productos.filter((p) => p.desarrollador_id === d.id).length,
        },
      ]}
      leer={(datos) => ({
        nombre: leerNombre(datos),
        rol: texto(datos, 'rol'),
        especialidades: texto(datos, 'especialidades').split(',').map((e) => e.trim()).filter(Boolean),
        descripcion: texto(datos, 'descripcion'),
        enlace: leerUrl(datos, 'enlace'),
      })}
      campos={(fila, elegir) => <CamposDev fila={fila} elegir={elegir} />}
    />
  )
}

function CamposDev({ fila, elegir }) {
  return (
    <>
      <Entrada label="Nombre" htmlName="nombre" inicial={fila.nombre} isRequired width="100%" />
      <Entrada
        label="Rol"
        htmlName="rol"
        placeholder="Programador, modelador…"
        inicial={fila.rol}
        width="100%"
      />
      <div className="ancho">
        <Entrada
          label="Especialidades"
          description="Sepáralas con comas: scripts, mapas, interfaces…"
          htmlName="especialidades"
          inicial={fila.especialidades?.join(', ')}
          width="100%"
        />
      </div>
      <div className="ancho">
        <Parrafo
          label="Descripción"
          htmlName="descripcion"
          rows={4}
          inicial={fila.descripcion}
          width="100%"
        />
      </div>
      <div className="ancho">
        <Entrada
          label="Enlace de contacto"
          description="Discord, Instagram, portafolio… Es opcional."
          htmlName="enlace"
          type="url"
          placeholder="https://"
          inicial={fila.enlace}
          width="100%"
        />
      </div>
      <CampoImagen fila={fila} elegir={elegir} />
    </>
  )
}

function Redes({ redes, ocupado, ejecutar }) {
  const actuales = Object.fromEntries(redes.map((r) => [r.tipo, r.url]))

  function guardar(e) {
    e.preventDefault()
    const datos = new FormData(e.currentTarget)
    ejecutar(async () => {
      const enlaces = Object.keys(REDES).map((tipo) => ({ tipo, url: leerUrl(datos, tipo) }))
      const llenas = enlaces.filter((r) => r.url)
      const vacias = enlaces.filter((r) => !r.url).map((r) => r.tipo)
      const guardado = llenas.length ? await supabase.from('redes').upsert(llenas) : {}
      if (guardado.error) throw guardado.error
      const borrado = vacias.length
        ? await supabase.from('redes').delete().in('tipo', vacias)
        : {}
      if (borrado.error) throw borrado.error
    }, 'Redes sociales: guardadas')
  }

  return (
    <>
      <Heading level={1}>Redes sociales</Heading>
      <Text as="p" color="secondary">
        Deja vacías las que no uses y no saldrán en la tienda. Los botones de compra llevan a
        Discord.
      </Text>
      <form className="redes" noValidate onSubmit={guardar}>
        {Object.entries(REDES).map(([tipo, { nombre }]) => (
          <Entrada
            key={tipo}
            label={tipo === 'roblox' ? 'Servidor de Roblox' : nombre}
            startIcon={<IconoRed tipo={tipo} />}
            htmlName={tipo}
            type="url"
            placeholder="https://"
            inicial={actuales[tipo]}
            width="100%"
          />
        ))}
        <Button variant="primary" type="submit" label="Guardar enlaces" isLoading={ocupado} />
      </form>
    </>
  )
}

const ERRORES_CLAVE = {
  invalid_credentials: 'La contraseña actual no es correcta.',
  same_password: 'La contraseña nueva debe ser distinta de la actual.',
  weak_password: 'Esa contraseña es muy débil. Usa una más larga, con letras y números.',
  over_request_rate_limit: 'Demasiados intentos. Espera unos minutos y prueba otra vez.',
}

function comprobar({ error }) {
  if (error) throw new Error(ERRORES_CLAVE[error.code] ?? error.message)
}

async function cambiarClave(actual, nueva, repetida) {
  exigir(actual, 'Escribe tu contraseña actual.')
  exigir(nueva.length >= 8, 'La contraseña nueva debe tener al menos 8 caracteres.')
  exigir(nueva === repetida, 'Las dos contraseñas nuevas no coinciden.')
  const { data, error } = await supabase.auth.getSession()
  comprobar({ error })
  exigir(data.session, 'Tu sesión terminó. Vuelve a entrar.')
  // Se pide la actual para que nadie la cambie desde una sesión que quedó abierta.
  comprobar(
    await supabase.auth.signInWithPassword({ email: data.session.user.email, password: actual }),
  )
  comprobar(await supabase.auth.updateUser({ password: nueva }))
}

function Clave({ ocupado, ejecutar }) {
  const [version, setVersion] = useState(0) // al cambiar, vacía el formulario

  async function guardar(e) {
    e.preventDefault()
    const datos = new FormData(e.currentTarget)
    const bien = await ejecutar(
      () => cambiarClave(datos.get('actual'), datos.get('nueva'), datos.get('repetida')),
      'Contraseña cambiada',
    )
    if (bien) setVersion((v) => v + 1)
  }

  return (
    <>
      <Heading level={1}>Cambiar contraseña</Heading>
      <Text as="p" color="secondary">
        Es la contraseña con la que entras a este panel. Usa al menos 8 caracteres.
      </Text>
      <form key={version} className="redes" noValidate onSubmit={guardar}>
        <Entrada
          label="Contraseña actual"
          type="password"
          htmlName="actual"
          autoComplete="current-password"
          width="100%"
        />
        <Entrada
          label="Contraseña nueva"
          type="password"
          htmlName="nueva"
          autoComplete="new-password"
          width="100%"
        />
        <Entrada
          label="Repite la contraseña nueva"
          type="password"
          htmlName="repetida"
          autoComplete="new-password"
          width="100%"
        />
        <Button variant="primary" type="submit" label="Cambiar contraseña" isLoading={ocupado} />
      </form>
    </>
  )
}
