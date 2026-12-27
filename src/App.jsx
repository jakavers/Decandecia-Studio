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
import { ArrowDown, Check, ExternalLink, Search, SearchX, ShoppingBag, X } from 'lucide-react'
import { GALERIA_KIT, PASOS, SERVICIOS } from './contenido.js'
import IconoRed from './IconoRed.jsx'
import { ICONO_CATEGORIA, REDES } from './iconos.js'
import { Emblema, Marca, Monograma } from './Logo.jsx'
import { CATEGORIAS, MAPAS, SISTEMAS, supabase, textoPrecio, urlImagen } from './supabase.js'
import { urlReproductor } from './tiktok.js'
import './App.css'

const externo = { target: '_blank', rel: 'noopener noreferrer' }
const POR_PAGINA = 12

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
          <li key={p.id}>
            <ClickableCard
              className="tarjeta"
              label={`${p.nombre}, ${textoPrecio(p.precio)}`}
              padding={0}
              height="100%"
              onClick={() => onAbrir({ producto: p })}
            >
              <Foto producto={p} />
              <div className="ficha">
                <Text weight="semibold">{p.nombre}</Text>
                <div className="pie">
                  <Text type="supporting" color="secondary">
                    <span className="categoria">
                      <Icono /> {CATEGORIAS[p.categoria]}
                    </span>
                  </Text>
                  <Text weight="bold" color="accent">
                    {textoPrecio(p.precio)}
                  </Text>
                </div>
              </div>
              {p.destacado && (
                <span className="popular">
                  <Badge variant="info" label="Popular" />
                </span>
              )}
            </ClickableCard>
          </li>
        )
      })}
    </ul>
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
      <Foto producto={producto} />
      <div className="cuerpo">
        <div className="detalle">
          <Heading level={2}>{producto.nombre}</Heading>
          <Text type="large" weight="bold" color="accent">
            {textoPrecio(producto.precio)}
          </Text>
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
          <Compra producto={producto} redes={redes} />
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
    </>
  )
}

const fotoDev = (dev) => (dev.imagen ? urlImagen(dev.imagen) : undefined)

const Foto24 = ({ dev }) => <Avatar src={fotoDev(dev)} name={dev.nombre} size={24} tooltip={false} />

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
  const portadas = productos.filter((p) => p.imagen && p.categoria in SISTEMAS).slice(0, 14)
  const enlaces = Object.keys(REDES).filter((tipo) => redes[tipo])

  return (
    <>
      <header>
        <a href="#inicio" aria-label="Decadencia Studio, inicio">
          <Marca />
        </a>
        <nav aria-label="Principal">
          <a href="#sistemas">Sistemas</a>
          <a href="#mapas">Mapas</a>
          <a href="#servicios">Servicios</a>
          {equipo.length > 0 && <a href="#equipo">Equipo</a>}
          <a href="#contacto">Contacto</a>
        </nav>
        {botonModo}
      </header>

      <main>
        <section id="inicio" className="portada">
          <div className="mensaje">
            <h1>Monta tu discoteca en Roblox</h1>
            <Text as="p" type="large" weight="normal" color="secondary">
              Sistemas, mapas y desarrollo a medida. Compra solo la pieza que te falta o encárganos
              el servidor completo.
            </Text>
            <div className="acciones">
              <Button variant="primary" size="lg" label="Ver sistemas" href="#sistemas" />
              {redes.roblox && (
                <Button
                  size="lg"
                  label="Probar en Roblox"
                  icon={<IconoRed tipo="roblox" />}
                  href={redes.roblox}
                  {...externo}
                />
              )}
            </div>
          </div>
          <Emblema />
        </section>

        <div className="cinta" aria-hidden="true">
          <div>
            {[...portadas, ...portadas].map((p, i) => (
              <img key={i} src={urlImagen(p.imagen)} alt="" />
            ))}
          </div>
        </div>

        <section id="sistemas">
          <Heading level={2}>Sistemas</Heading>
          <Text as="p" color="secondary">
            Scripts independientes del mapa. Toca uno para ver todo lo que incluye.
          </Text>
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
            <Sistemas
              productos={productos.filter((p) => p.categoria in SISTEMAS)}
              onAbrir={setAbierto}
            />
          )}
        </section>

        {kits.map((kit) => (
          <section key={kit.id} className="kit">
            <div className="panel-kit">
              <div>
                <Heading level={2} color="inherit">
                  {kit.nombre}
                </Heading>
                <p>{kit.descripcion}</p>
                <strong>{textoPrecio(kit.precio)}</strong>
                <button onClick={() => setAbierto({ producto: kit })}>Ver qué incluye</button>
              </div>
              <Foto producto={kit} />
            </div>
            <Carousel label="Paneles del Full Kit" gap={3} hasSnap>
              {GALERIA_KIT.map((nombre, i) => (
                <figure key={nombre}>
                  <img src={`./fotos/kit${i + 1}.webp`} alt="" loading="lazy" />
                  <figcaption>{nombre}</figcaption>
                </figure>
              ))}
            </Carousel>
          </section>
        ))}

        <section id="mapas">
          <Heading level={2}>Mapas</Heading>
          <Text as="p" color="secondary">
            Incluyen solo la construcción; los sistemas se compran por separado. También hacemos
            mapas a medida desde $50 hasta $180 USD.
          </Text>
          <Tarjetas productos={productos.filter((p) => p.categoria in MAPAS)} onAbrir={setAbierto} />
        </section>

        <section id="servicios">
          <Heading level={2}>Servicios</Heading>
          <Text as="p" color="secondary">
            Si no encuentras lo que buscas en el catálogo, lo desarrollamos para ti.
          </Text>
          <ul className="servicios">
            {SERVICIOS.map((s) => (
              <li key={s.nombre}>
                <s.icono />
                <div>
                  <h3>{s.nombre}</h3>
                  <Text as="p" color="secondary">
                    {s.texto}
                  </Text>
                </div>
                <Lista puntos={s.puntos} />
              </li>
            ))}
          </ul>
          <ol className="pasos">
            {PASOS.map(([titulo, texto]) => (
              <li key={titulo}>
                <h3>{titulo}</h3>
                <Text as="p" color="secondary">
                  {texto}
                </Text>
              </li>
            ))}
          </ol>
        </section>

        {equipo.length > 0 && (
          <section id="equipo">
            <Heading level={2}>Equipo</Heading>
            <Text as="p" color="secondary">
              Los desarrolladores detrás de cada sistema.
            </Text>
            <ul className="equipo">
              {equipo.map((dev) => (
                <li key={dev.id}>
                  <ClickableCard
                    label={`Perfil de ${dev.nombre}`}
                    padding={6}
                    height="100%"
                    onClick={() => setAbierto({ dev })}
                  >
                    <div className="integrante">
                      <Avatar src={fotoDev(dev)} name={dev.nombre} size={128} tooltip={false} />
                      <Text type="large" weight="semibold">
                        {dev.nombre}
                      </Text>
                      <Text color="secondary">{dev.rol}</Text>
                    </div>
                  </ClickableCard>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section id="contacto">
          <div className="cierre">
            <Monograma />
            <Heading level={2}>Hablemos de tu servidor</Heading>
            <Text as="p" color="secondary">
              Respondemos en menos de 24 horas.
            </Text>
            <div className="acciones">
              {enlaces.map((tipo) => (
                <Button
                  key={tipo}
                  size="lg"
                  variant={tipo === 'discord' ? 'primary' : 'secondary'}
                  label={REDES[tipo].nombre}
                  icon={<IconoRed tipo={tipo} />}
                  href={redes[tipo]}
                  {...externo}
                />
              ))}
            </div>
          </div>
        </section>
      </main>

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
