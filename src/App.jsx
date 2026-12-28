import { useEffect, useState } from 'react'
import { Avatar } from '@astryxdesign/core/Avatar'
import { Badge } from '@astryxdesign/core/Badge'
import { Banner } from '@astryxdesign/core/Banner'
import { Button } from '@astryxdesign/core/Button'
import { Carousel } from '@astryxdesign/core/Carousel'
import { ClickableCard } from '@astryxdesign/core/ClickableCard'
import { Dialog } from '@astryxdesign/core/Dialog'
import { EmptyState } from '@astryxdesign/core/EmptyState'
import { Heading } from '@astryxdesign/core/Heading'
import { IconButton } from '@astryxdesign/core/IconButton'
import { Skeleton } from '@astryxdesign/core/Skeleton'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import { ToggleButton } from '@astryxdesign/core/ToggleButton'
import { ArrowDown, Check, ExternalLink, LogIn, Search, SearchX, ShoppingBag, X } from 'lucide-react'
import { GALERIAS, PASOS, PRESENTACION, SERVICIOS } from './contenido.js'
import Entrada from './Entrada.jsx'
import IconoRed from './IconoRed.jsx'
import { ICONO_CATEGORIA, REDES } from './iconos.js'
import { Marca, Monograma } from './Logo.jsx'
import Portada3D from './Portada3D.jsx'
import { CATEGORIAS, MAPAS, SISTEMAS, supabase, textoPrecio, urlImagen } from './supabase.js'
import { urlReproductor } from './tiktok.js'
import './App.css'

const externo = { target: '_blank', rel: 'noopener noreferrer' }
const POR_PAGINA = 8

const FILTROS_PROYECTOS = {
  Todos: () => true,
  Sistemas: (p) => p.categoria in SISTEMAS && p.categoria !== 'ui',
  Interfaces: (p) => p.categoria === 'ui' || p.categoria === 'kit',
}

const nombreRed = (url) => {
  const sitio = new URL(url).hostname
  return Object.keys(REDES).find((tipo) => tipo !== 'x' && sitio.includes(tipo))
}

// Pasa la posición del puntero al CSS para que la luz lo siga en los elementos .luz.
function seguirLuz(e) {
  const caja = e.target.closest?.('.luz')
  if (!caja) return
  const { left, top } = caja.getBoundingClientRect()
  caja.style.setProperty('--x', `${e.clientX - left}px`)
  caja.style.setProperty('--y', `${e.clientY - top}px`)
}

const sinTildes = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

function Foto({ producto }) {
  return producto.imagen ? (
    <img className="foto" src={urlImagen(producto.imagen)} alt="" loading="lazy" />
  ) : (
    <span className="foto">
      <Monograma />
    </span>
  )
}

// Capturas de un producto: [{ nombre, url }]. Vacío si solo tiene la foto principal.
const capturas = ({ id }) =>
  (GALERIAS[id]?.nombres ?? []).map((nombre, i) => ({
    nombre,
    url: `./fotos/${GALERIAS[id].fotos}${i + 1}.webp`,
  }))

function Galeria({ producto }) {
  const fotos = capturas(producto)
  const [actual, setActual] = useState(0)
  if (!fotos.length) return <Foto producto={producto} />
  return (
    <div className="galeria">
      <figure>
        <img src={fotos[actual].url} alt={fotos[actual].nombre} />
        <figcaption aria-live="polite">
          {fotos[actual].nombre} ({actual + 1} de {fotos.length})
        </figcaption>
      </figure>
      <ul>
        {fotos.map(({ nombre, url }, i) => (
          <li key={url}>
            <button
              type="button"
              aria-label={`Ver ${nombre}`}
              aria-pressed={i === actual}
              onClick={() => setActual(i)}
            >
              <img src={url} alt="" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

function Miniaturas({ producto }) {
  const fotos = capturas(producto).filter(({ url }) => url !== urlImagen(producto.imagen))
  if (!fotos.length) return null
  const resto = fotos.length - 4
  return (
    <span className="miniaturas">
      {fotos.slice(0, 4).map(({ url }, i) => (
        <span key={url}>
          <img src={url} alt="" loading="lazy" />
          {i === 3 && resto > 0 && <b>+{resto}</b>}
        </span>
      ))}
    </span>
  )
}

function Lista({ puntos }) {
  return (
    <ul className="puntos">
      {puntos.map((p) => (
        <li key={p}>
          <Check />
          {p}
        </li>
      ))}
    </ul>
  )
}

function Tarjetas({ productos, onAbrir }) {
  return (
    <ul className="tarjetas">
      {productos.map((p) => {
        const Icono = ICONO_CATEGORIA[p.categoria]
        return (
          <Entrada como="li" key={p.id}>
            <ClickableCard
              className="tarjeta luz"
              label={`Ver detalles de ${p.nombre}`}
              padding={0}
              height="100%"
              onClick={() => onAbrir({ producto: p })}
            >
              <div className="ficha">
                <div className="marco">
                  <Foto producto={p} />
                </div>
                <div className="datos">
                  <Text type="supporting" color="secondary">
                    <span className="categoria">
                      <Icono /> {CATEGORIAS[p.categoria]}
                    </span>
                  </Text>
                  <h3>{p.nombre}</h3>
                  <Text as="p" color="secondary" maxLines={2} hasTruncateTooltip={false}>
                    {p.descripcion}
                  </Text>
                  <Lista puntos={p.funciones.slice(0, 3)} />
                  <div className="pie">
                    <strong>{textoPrecio(p.precio)}</strong>
                    <span className="ver">Ver detalles</span>
                  </div>
                </div>
              </div>
              {p.destacado && (
                <span className="popular">
                  <Badge variant="info" label="Popular" />
                </span>
              )}
            </ClickableCard>
          </Entrada>
        )
      })}
    </ul>
  )
}

function Proyectos({ productos, onAbrir }) {
  const [filtro, setFiltro] = useState('Todos')
  const [busqueda, setBusqueda] = useState('')
  // Primero los Full Kit, luego lo destacado y, dentro de cada grupo, lo más reciente.
  const esKit = (p) => p.categoria === 'kit'
  const visibles = productos
    .filter(
      (p) =>
        p.imagen &&
        FILTROS_PROYECTOS[filtro](p) &&
        sinTildes(p.nombre).includes(sinTildes(busqueda.trim())),
    )
    .sort((a, b) => esKit(b) - esKit(a) || b.destacado - a.destacado || b.id - a.id)
  return (
    <>
      <div className="filtros">
        {Object.keys(FILTROS_PROYECTOS).map((nombre) => (
          <ToggleButton
            key={nombre}
            size="lg"
            label={nombre}
            isPressed={filtro === nombre}
            onPressedChange={() => setFiltro(nombre)}
          />
        ))}
        <TextInput
          type="search"
          size="lg"
          label="Buscar proyecto"
          isLabelHidden
          placeholder="Buscar proyecto"
          startIcon={Search}
          hasClear
          value={busqueda}
          onChange={setBusqueda}
          containerClassName="buscador al-final"
        />
      </div>
      {visibles.length === 0 && (
        <EmptyState
          icon={<SearchX />}
          title="No hay proyectos con esa búsqueda"
          description="Prueba otro nombre o filtro."
        />
      )}
      <ul className="proyectos">
        {visibles.map((p) => (
          <Entrada como="li" key={`${filtro}${p.id}`}>
            <button className="proyecto luz" onClick={() => onAbrir({ producto: p })}>
              <img src={urlImagen(p.imagen)} alt="" loading="lazy" />
              <Miniaturas producto={p} />
              <span className="pie-proyecto">
                <span>{CATEGORIAS[p.categoria]}</span>
                <strong>{p.nombre}</strong>
                <span className="resumen">{p.descripcion}</span>
                <span className="precio">{textoPrecio(p.precio)}</span>
              </span>
            </button>
          </Entrada>
        ))}
      </ul>
    </>
  )
}

function Sistemas({ productos, onAbrir }) {
  const [categoria, setCategoria] = useState('')
  const [busqueda, setBusqueda] = useState('')
  const [todos, setTodos] = useState(false)
  const visibles = productos.filter(
    (p) =>
      (!categoria || p.categoria === categoria) &&
      sinTildes(p.nombre).includes(sinTildes(busqueda.trim())),
  )
  return (
    <>
      <div className="filtros">
        <TextInput
          type="search"
          size="lg"
          label="Buscar sistema"
          isLabelHidden
          placeholder="Buscar sistema"
          startIcon={Search}
          hasClear
          value={busqueda}
          onChange={setBusqueda}
          containerClassName="buscador"
        />
        {[['', 'Todos'], ...Object.entries(SISTEMAS)].map(([clave, texto]) => {
          const Icono = ICONO_CATEGORIA[clave]
          return (
            <ToggleButton
              key={clave}
              size="lg"
              label={texto}
              icon={Icono && <Icono />}
              isPressed={categoria === clave}
              onPressedChange={() => setCategoria(clave)}
            />
          )
        })}
      </div>
      {visibles.length === 0 && (
        <EmptyState
          icon={<SearchX />}
          title="No hay sistemas con esa búsqueda"
          description="Prueba otro nombre o categoría."
        />
      )}
      <Tarjetas productos={todos ? visibles : visibles.slice(0, POR_PAGINA)} onAbrir={onAbrir} />
      {!todos && visibles.length > POR_PAGINA && (
        <div className="centrado">
          <Button
            size="lg"
            label={`Ver los ${visibles.length} sistemas`}
            icon={<ArrowDown />}
            onClick={() => setTodos(true)}
          />
        </div>
      )}
    </>
  )
}

function Compra({ producto, redes }) {
  const servidor = producto.roblox_url ?? redes.roblox
  return (
    <div className="acciones">
      {redes.discord && (
        <Button
          variant="primary"
          size="lg"
          label={`${producto.precio == null ? 'Cotizar' : 'Comprar'} por Discord`}
          icon={<ShoppingBag />}
          href={redes.discord}
          {...externo}
        />
      )}
      {servidor && (
        <Button
          size="lg"
          label="Ver servidor"
          icon={<IconoRed tipo="roblox" />}
          href={servidor}
          {...externo}
        />
      )}
    </div>
  )
}

function DetalleProducto({ producto, autor, redes, onAbrir }) {
  const video = producto.tiktok_url && urlReproductor(producto.tiktok_url)
  return (
    <>
      <div className="cuerpo">
        <div>
          <Galeria producto={producto} />
          <div className="detalle">
            <Heading level={2}>{producto.nombre}</Heading>
            {autor && (
              <Button
                variant="ghost"
                label={`Creado por ${autor.nombre}`}
                icon={<Foto24 dev={autor} />}
                onClick={() => onAbrir({ dev: autor })}
              />
            )}
            <Text as="p" color="secondary">
              {producto.descripcion}
            </Text>
            <Lista puntos={producto.funciones} />
          </div>
        </div>
        {video && (
          <iframe
            className="tiktok"
            src={video}
            title={`Video de TikTok de ${producto.nombre}`}
            allow="fullscreen; encrypted-media; picture-in-picture"
          />
        )}
      </div>
      <div className="barra-compra">
        <strong>{textoPrecio(producto.precio)}</strong>
        <Compra producto={producto} redes={redes} />
      </div>
    </>
  )
}

const fotoDev = (dev) => (dev.imagen ? urlImagen(dev.imagen) : undefined)

const Foto24 = ({ dev }) => <Avatar src={fotoDev(dev)} name={dev.nombre} size={24} tooltip={false} />

function EnlaceDev({ url }) {
  const tipo = nombreRed(url)
  return (
    <Button
      variant="ghost"
      label={tipo ? REDES[tipo].nombre : 'Contacto'}
      icon={tipo ? <IconoRed tipo={tipo} /> : <ExternalLink />}
      href={url}
      {...externo}
    />
  )
}

function Especialidades({ dev }) {
  return (
    dev.especialidades.length > 0 && (
      <ul className="especialidades" aria-label="Especialidades">
        {dev.especialidades.map((e) => (
          <li key={e}>{e}</li>
        ))}
      </ul>
    )
  )
}

function PerfilDev({ dev, productos, onAbrir }) {
  return (
    <div className="detalle">
      <div className="perfil">
        <Avatar src={fotoDev(dev)} name={dev.nombre} size={96} tooltip={false} />
        <div>
          <Heading level={2}>{dev.nombre}</Heading>
          <Text color="secondary">{dev.rol}</Text>
        </div>
      </div>
      <Text as="p" color="secondary">
        {dev.descripcion}
      </Text>
      <Especialidades dev={dev} />
      {dev.enlace && (
        <div className="acciones">
          <Button
            variant="primary"
            label={`Contactar a ${dev.nombre}`}
            icon={<ExternalLink />}
            href={dev.enlace}
            {...externo}
          />
        </div>
      )}
      {productos.length > 0 && (
        <>
          <Heading level={3}>Sus productos</Heading>
          <Tarjetas productos={productos} onAbrir={onAbrir} />
        </>
      )}
    </div>
  )
}

async function cargarTienda() {
  const [productos, equipo, redes] = await Promise.all([
    supabase
      .from('productos')
      .select(
        'id, nombre, categoria, descripcion, funciones, precio, destacado, roblox_url, tiktok_url, imagen, desarrollador_id',
      )
      .eq('publicado', true)
      .order('creado', { ascending: false })
      .order('id'),
    supabase.from('desarrolladores').select().order('id'),
    supabase.from('redes').select(),
  ])
  const error = productos.error ?? equipo.error ?? redes.error
  if (error) throw error
  return {
    productos: productos.data,
    equipo: equipo.data,
    redes: Object.fromEntries(redes.data.map((r) => [r.tipo, r.url])),
  }
}

export default function App({ botonModo }) {
  const [datos, setDatos] = useState(null)
  const [error, setError] = useState(false)
  const [abierto, setAbierto] = useState(null) // { producto } o { dev }

  useEffect(() => {
    cargarTienda().then(setDatos, (e) => {
      console.error(e)
      setError(true)
    })
  }, [])

  const { productos = [], equipo = [], redes = {} } = datos ?? {}
  const kits = productos.filter((p) => p.categoria === 'kit')
  const enlaces = Object.keys(REDES).filter((tipo) => redes[tipo])

  return (
    <>
      <header>
        <a href="#inicio" aria-label="Decadencia Studio, inicio">
          <Marca />
        </a>
        <nav aria-label="Principal">
          <a href="#proyectos">Proyectos</a>
          <a href="#sistemas">Sistemas</a>
          <a href="#mapas">Mapas</a>
          <a href="#servicios">Servicios</a>
          {equipo.length > 0 && <a href="#equipo">Equipo</a>}
          <a href="#contacto">Contacto</a>
        </nav>
        <div className="utiles">
          <Button variant="ghost" label="Admin" icon={<LogIn />} href="./admin.html" />
          {botonModo}
        </div>
      </header>

      <main onPointerMove={seguirLuz}>
        <section id="inicio" className="portada">
          <div className="mensaje">
            <span className="etiqueta">ROBLOX DEVELOPMENT STUDIO</span>
            <h1>Creamos experiencias que van más allá del juego.</h1>
            <Text as="p" type="large" weight="normal" color="secondary">
              Sistemas, mapas y desarrollo personalizado para Roblox. Desde una pieza individual
              hasta una experiencia completa.
            </Text>
            <div className="acciones">
              <Button variant="primary" size="lg" label="Explorar proyectos" href="#proyectos" />
              <Button
                size="lg"
                label="Conocer el estudio"
                href="#presentacion"
              />
            </div>
          </div>
          <Portada3D />
        </section>

        <section id="presentacion">
          <Entrada className="titulo">
            <Heading level={2}>Esto es lo que hacemos</Heading>
            <Text as="p" type="large" weight="normal" color="secondary">
              Una introducción a Decadencia Studio y a lo que construimos para Roblox.
            </Text>
            <div className="acciones">
              <Button
                size="lg"
                label="Ver en TikTok"
                icon={<IconoRed tipo="tiktok" />}
                href={PRESENTACION}
                {...externo}
              />
            </div>
          </Entrada>
          <Entrada className="pantalla">
            <iframe
              src={urlReproductor(PRESENTACION)}
              title="Video de presentación de Decadencia Studio"
              loading="lazy"
              allow="fullscreen; encrypted-media; picture-in-picture"
            />
          </Entrada>
        </section>

        {kits.map((kit) => (
          <section key={kit.id} className="kit">
            <Entrada className="panel-kit">
              <div>
                <Heading level={2} color="inherit">
                  {kit.nombre}
                </Heading>
                <p>{kit.descripcion}</p>
                <strong>{textoPrecio(kit.precio)}</strong>
                <button onClick={() => setAbierto({ producto: kit })}>Ver qué incluye</button>
              </div>
              <Foto producto={kit} />
            </Entrada>
            {GALERIAS[kit.id] && (
              <Carousel label={`Capturas de ${kit.nombre}`} gap={3} hasSnap>
                {capturas(kit).map(({ nombre, url }) => (
                  <figure key={url}>
                    <img src={url} alt="" loading="lazy" />
                    <figcaption>{nombre}</figcaption>
                  </figure>
                ))}
              </Carousel>
            )}
          </section>
        ))}

        <section id="proyectos">
          <Entrada className="titulo">
            <Heading level={2}>Proyectos</Heading>
            <Text as="p" color="secondary">
              Lo que ya hemos construido.
            </Text>
          </Entrada>
          {error ? (
            <Banner
              status="error"
              title="No se pudieron cargar los productos"
              description="Recarga la página en un momento."
            />
          ) : !datos ? (
            <div className="tarjetas" role="status" aria-label="Cargando productos">
              {Array.from({ length: 8 }, (_, i) => (
                <Skeleton key={i} height={240} index={i} />
              ))}
            </div>
          ) : (
            <Proyectos
              productos={productos.filter((p) => !(p.categoria in MAPAS))}
              onAbrir={setAbierto}
            />
          )}
        </section>

        <section id="sistemas">
          <Entrada className="titulo">
            <Heading level={2}>Catálogo de sistemas</Heading>
            <Text as="p" color="secondary">
              Scripts independientes del mapa. Compra solo la pieza que te falta.
            </Text>
          </Entrada>
          {datos && (
            <Sistemas
              productos={productos.filter((p) => p.categoria in SISTEMAS)}
              onAbrir={setAbierto}
            />
          )}
        </section>

        <section id="mapas">
          <Entrada className="titulo">
            <Heading level={2}>Mapas</Heading>
            <Text as="p" color="secondary">
              Incluyen solo la construcción; los sistemas se compran aparte. También los hacemos a
              medida desde $50 hasta $180 USD.
            </Text>
          </Entrada>
          <Tarjetas productos={productos.filter((p) => p.categoria in MAPAS)} onAbrir={setAbierto} />
        </section>

        <section id="servicios">
          <Entrada className="titulo">
            <Heading level={2}>Servicios</Heading>
            <Text as="p" color="secondary">
              Si no está en el catálogo, lo desarrollamos para ti.
            </Text>
          </Entrada>
          <ul className="servicios">
            {SERVICIOS.map((s) => (
              <Entrada como="li" key={s.nombre}>
                <img src={`./fotos/3d/${s.imagen}.webp`} alt="" loading="lazy" />
                <div>
                  <h3>{s.nombre}</h3>
                  <Text as="p" color="secondary">
                    {s.texto}
                  </Text>
                  <Lista puntos={s.puntos} />
                </div>
              </Entrada>
            ))}
          </ul>
          <ol className="pasos">
            {PASOS.map(([titulo, texto]) => (
              <Entrada como="li" key={titulo}>
                <h3>{titulo}</h3>
                <Text as="p" color="secondary">
                  {texto}
                </Text>
              </Entrada>
            ))}
          </ol>
        </section>

        {equipo.length > 0 && (
          <section id="equipo">
            <Entrada className="titulo">
              <Heading level={2}>Equipo</Heading>
              <Text as="p" color="secondary">
                Los desarrolladores detrás de cada proyecto.
              </Text>
            </Entrada>
            <ul className="equipo">
              {equipo.map((dev) => (
                <Entrada como="li" key={dev.id}>
                  <button className="retrato luz" onClick={() => setAbierto({ dev })}>
                    {dev.imagen ? (
                      <img src={urlImagen(dev.imagen)} alt="" loading="lazy" />
                    ) : (
                      <Monograma />
                    )}
                    <span className="oculto">Ver el perfil de {dev.nombre}</span>
                  </button>
                  <div className="integrante">
                    <h3>{dev.nombre}</h3>
                    <Text color="accent">{dev.rol}</Text>
                    <Text as="p" color="secondary">
                      {dev.descripcion}
                    </Text>
                    <Especialidades dev={dev} />
                    <div className="acciones">
                      <Button label="Ver perfil" onClick={() => setAbierto({ dev })} />
                      {dev.enlace && <EnlaceDev url={dev.enlace} />}
                    </div>
                  </div>
                </Entrada>
              ))}
            </ul>
          </section>
        )}

        <section id="contacto" className="cierre">
          <Entrada>
            <h2>¿Tienes una idea? Hagámosla realidad.</h2>
            <Text as="p" type="large" weight="normal" color="secondary">
              Cuéntanos qué quieres construir y te enviamos una cotización. Respondemos en menos de
              24 horas.
            </Text>
            <div className="acciones">
              {enlaces.map((tipo) => (
                <Button
                  key={tipo}
                  size="lg"
                  variant={tipo === 'discord' ? 'primary' : 'secondary'}
                  label={tipo === 'discord' ? 'Solicitar un proyecto por Discord' : REDES[tipo].nombre}
                  icon={<IconoRed tipo={tipo} />}
                  href={redes[tipo]}
                  {...externo}
                />
              ))}
            </div>
          </Entrada>
        </section>
      </main>

      {enlaces.length > 0 && (
        <nav className="redes-flotantes" aria-label="Redes sociales">
          {enlaces.map((tipo) => (
            <a
              key={tipo}
              href={redes[tipo]}
              title={REDES[tipo].nombre}
              aria-label={REDES[tipo].nombre}
              {...externo}
            >
              <IconoRed tipo={tipo} />
            </a>
          ))}
        </nav>
      )}

      <footer>
        <Marca />
        <Text type="supporting" color="secondary">
          © 2026 Decadencia Studio. Todos los derechos reservados.
        </Text>
      </footer>

      <Dialog
        key={abierto?.dev ? `d${abierto.dev.id}` : `p${abierto?.producto.id}`}
        isOpen={Boolean(abierto)}
        onOpenChange={() => setAbierto(null)}
        width={960}
        maxHeight="92dvh"
        padding={0}
        aria-label={(abierto?.dev ?? abierto?.producto)?.nombre}
      >
        <div className="cerrar">
          <IconButton label="Cerrar" icon={<X />} onClick={() => setAbierto(null)} />
        </div>
        {abierto?.producto && (
          <div className="ventana-producto">
            <DetalleProducto
              producto={abierto.producto}
              autor={equipo.find((d) => d.id === abierto.producto.desarrollador_id)}
              redes={redes}
              onAbrir={setAbierto}
            />
          </div>
        )}
        {abierto?.dev && (
          <PerfilDev
            dev={abierto.dev}
            productos={productos.filter((p) => p.desarrollador_id === abierto.dev.id)}
            onAbrir={setAbierto}
          />
        )}
      </Dialog>
    </>
  )
}
