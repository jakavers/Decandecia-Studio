import { useEffect, useState } from 'react'
import { Check, ExternalLink, Search, ShoppingBag, Star } from 'lucide-react'
import { GALERIA_KIT, PASOS, SERVICIOS } from './contenido.js'
import IconoRed from './IconoRed.jsx'
import { ICONO_CATEGORIA, REDES } from './iconos.js'
import { CATEGORIAS, MAPAS, SISTEMAS, supabase, textoPrecio, urlImagen } from './supabase.js'
import { urlReproductor } from './tiktok.js'
import Ventana from './Ventana.jsx'
import './App.css'

const externo = { target: '_blank', rel: 'noopener noreferrer' }
const POR_PAGINA = 12

const sinTildes = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

function Foto({ producto }) {
  const Icono = ICONO_CATEGORIA[producto.categoria]
  return producto.imagen ? (
    <img className="foto" src={urlImagen(producto.imagen)} alt="" loading="lazy" />
  ) : (
    <span className="foto">
      <Icono />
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
            <button className="tarjeta" onClick={() => onAbrir({ producto: p })}>
              <Foto producto={p} />
              {p.destacado && (
                <span className="popular">
                  <Star /> Popular
                </span>
              )}
              <strong>{p.nombre}</strong>
              <span className="pie">
                <span className="categoria">
                  <Icono /> {CATEGORIAS[p.categoria]}
                </span>
                <span className="precio">{textoPrecio(p.precio)}</span>
              </span>
            </button>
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
        <label className="buscador">
          <Search />
          <input
            type="search"
            aria-label="Buscar sistema"
            placeholder="Buscar sistema"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
        </label>
        {[['', 'Todos'], ...Object.entries(SISTEMAS)].map(([clave, texto]) => {
          const Icono = ICONO_CATEGORIA[clave]
          return (
            <button
              key={clave}
              className="filtro"
              aria-pressed={categoria === clave}
              onClick={() => setCategoria(clave)}
            >
              {Icono && <Icono />} {texto}
            </button>
          )
        })}
      </div>
      {visibles.length === 0 && (
        <p role="status">No hay sistemas con esa búsqueda. Prueba otro nombre o categoría.</p>
      )}
      <Tarjetas productos={todos ? visibles : visibles.slice(0, POR_PAGINA)} onAbrir={onAbrir} />
      {!todos && visibles.length > POR_PAGINA && (
        <button className="boton secundario centrado" onClick={() => setTodos(true)}>
          Ver los {visibles.length} sistemas
        </button>
      )}
    </>
  )
}

function Compra({ producto, redes }) {
  const servidor = producto.roblox_url ?? redes.roblox
  return (
    <div className="compra">
      <span className="precio">{textoPrecio(producto.precio)}</span>
      {servidor && (
        <a className="boton secundario" href={servidor} {...externo}>
          <IconoRed tipo="roblox" /> Ver servidor
        </a>
      )}
      {redes.discord && (
        <a className="boton" href={redes.discord} {...externo}>
          <ShoppingBag /> {producto.precio == null ? 'Cotizar' : 'Comprar'} por Discord
        </a>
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
          <h2>{producto.nombre}</h2>
          {autor && (
            <button className="autor" onClick={() => onAbrir({ dev: autor })}>
              <Avatar dev={autor} /> Creado por {autor.nombre}
            </button>
          )}
          <p>{producto.descripcion}</p>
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

function Avatar({ dev }) {
  return dev.imagen ? (
    <img className="avatar" src={urlImagen(dev.imagen)} alt="" loading="lazy" />
  ) : (
    <span className="avatar" aria-hidden="true">
      {dev.nombre[0]}
    </span>
  )
}

function PerfilDev({ dev, productos, onAbrir }) {
  return (
    <div className="detalle">
      <div className="perfil">
        <Avatar dev={dev} />
        <div>
          <h2>{dev.nombre}</h2>
          <p>{dev.rol}</p>
        </div>
      </div>
      <p>{dev.descripcion}</p>
      {dev.enlace && (
        <a className="boton secundario" href={dev.enlace} {...externo}>
          <ExternalLink /> Contactar a {dev.nombre}
        </a>
      )}
      {productos.length > 0 && (
        <>
          <h3>Sus productos</h3>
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

export default function App() {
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
        <a className="marca" href="#inicio">
          <span className="ecualizador" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          Decadencia Studio
        </a>
        <nav aria-label="Principal">
          <a href="#sistemas">Sistemas</a>
          <a href="#mapas">Mapas</a>
          <a href="#servicios">Servicios</a>
          {equipo.length > 0 && <a href="#equipo">Equipo</a>}
          <a href="#contacto">Contacto</a>
        </nav>
      </header>

      <main>
        <section id="inicio" className="portada">
          <div className="luces" aria-hidden="true">
            <i />
            <i />
            <i />
          </div>
          <div>
            <h1>Monta tu discoteca en Roblox</h1>
            <p>
              Sistemas, mapas y desarrollo a medida. Compra solo la pieza que te falta o encárganos
              el servidor completo.
            </p>
            <div className="acciones">
              <a className="boton" href="#sistemas">
                <Search /> Ver sistemas
              </a>
              {redes.roblox && (
                <a className="boton secundario" href={redes.roblox} {...externo}>
                  <IconoRed tipo="roblox" /> Probar en Roblox
                </a>
              )}
            </div>
          </div>
          <img src="./fotos/mapas.webp" width="1119" height="1200" alt="" />
        </section>

        <section id="sistemas">
          <h2>Sistemas</h2>
          <p>Scripts independientes del mapa. Toca uno para ver todo lo que incluye.</p>
          {error ? (
            <p role="alert">No se pudieron cargar los productos. Recarga la página en un momento.</p>
          ) : !datos ? (
            <p role="status">Cargando productos…</p>
          ) : (
            <Sistemas
              productos={productos.filter((p) => p.categoria in SISTEMAS)}
              onAbrir={setAbierto}
            />
          )}
        </section>

        {kits.map((kit) => (
          <section key={kit.id} className="kit">
            <div>
              <h2>{kit.nombre}</h2>
              <p>{kit.descripcion}</p>
              <div className="compra">
                <span className="precio">{textoPrecio(kit.precio)}</span>
                <button className="boton oscuro" onClick={() => setAbierto({ producto: kit })}>
                  Ver qué incluye
                </button>
              </div>
            </div>
            <Foto producto={kit} />
          </section>
        ))}
        {kits.length > 0 && (
          <ul className="galeria" aria-label="Paneles del Full Kit" tabIndex="0">
            {GALERIA_KIT.map((nombre, i) => (
              <li key={nombre}>
                <img src={`./fotos/kit${i + 1}.webp`} alt="" loading="lazy" />
                {nombre}
              </li>
            ))}
          </ul>
        )}

        <section id="mapas">
          <h2>Mapas</h2>
          <p>
            Incluyen solo la construcción; los sistemas se compran por separado. También hacemos
            mapas a medida desde $50 hasta $180 USD.
          </p>
          <Tarjetas productos={productos.filter((p) => p.categoria in MAPAS)} onAbrir={setAbierto} />
        </section>

        <section id="servicios">
          <h2>Servicios</h2>
          <p>Si no encuentras lo que buscas en el catálogo, lo desarrollamos para ti.</p>
          <ul className="servicios">
            {SERVICIOS.map((s) => (
              <li key={s.nombre}>
                <s.icono />
                <div>
                  <h3>{s.nombre}</h3>
                  <p>{s.texto}</p>
                </div>
                <Lista puntos={s.puntos} />
              </li>
            ))}
          </ul>
          <ol className="pasos">
            {PASOS.map(([titulo, texto]) => (
              <li key={titulo}>
                <h3>{titulo}</h3>
                <p>{texto}</p>
              </li>
            ))}
          </ol>
        </section>

        {equipo.length > 0 && (
          <section id="equipo">
            <h2>Equipo</h2>
            <p>Los desarrolladores detrás de cada sistema.</p>
            <ul className="equipo">
              {equipo.map((dev) => (
                <li key={dev.id}>
                  <button onClick={() => setAbierto({ dev })}>
                    <Avatar dev={dev} />
                    <strong>{dev.nombre}</strong>
                    <span>{dev.rol}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section id="contacto">
          <h2>Hablemos de tu servidor</h2>
          <p>Respondemos en menos de 24 horas.</p>
          <div className="acciones">
            {enlaces.map((tipo) => (
              <a
                key={tipo}
                className={tipo === 'discord' ? 'boton' : 'boton secundario'}
                href={redes[tipo]}
                {...externo}
              >
                <IconoRed tipo={tipo} /> {REDES[tipo].nombre}
              </a>
            ))}
          </div>
        </section>
      </main>

      <footer>© 2026 Decadencia Studio. Todos los derechos reservados.</footer>

      {abierto?.producto && (
        <Ventana
          key={`p${abierto.producto.id}`}
          className="ventana-producto"
          titulo={abierto.producto.nombre}
          closedby="any"
          onCerrar={() => setAbierto(null)}
        >
          <DetalleProducto
            producto={abierto.producto}
            autor={equipo.find((d) => d.id === abierto.producto.desarrollador_id)}
            redes={redes}
            onAbrir={setAbierto}
          />
        </Ventana>
      )}
      {abierto?.dev && (
        <Ventana
          key={`d${abierto.dev.id}`}
          titulo={abierto.dev.nombre}
          closedby="any"
          onCerrar={() => setAbierto(null)}
        >
          <PerfilDev
            dev={abierto.dev}
            productos={productos.filter((p) => p.desarrollador_id === abierto.dev.id)}
            onAbrir={setAbierto}
          />
        </Ventana>
      )}
    </>
  )
}
