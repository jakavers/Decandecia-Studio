import { useEffect, useState } from 'react'
import { BENEFICIOS, DISCORD, GALERIA_KIT, PASOS, REDES, ROBLOX, SERVICIOS } from './contenido.js'
import { CATEGORIAS, MAPAS, SISTEMAS, supabase, textoPrecio, urlImagen } from './supabase.js'
import './App.css'

const externo = { target: '_blank', rel: 'noopener noreferrer' }

function Compra({ producto }) {
  return (
    <div className="compra">
      <strong className="precio">{textoPrecio(producto.precio)}</strong>
      <a className="boton secundario" href={producto.roblox_url ?? ROBLOX} {...externo}>
        Ver servidor<span className="oculto"> de {producto.nombre}</span>
      </a>
      <a className="boton" href={DISCORD} {...externo}>
        {producto.precio == null ? 'Cotizar' : 'Comprar'}
        <span className="oculto"> {producto.nombre} por Discord</span>
      </a>
    </div>
  )
}

function Tarjeta({ producto }) {
  const lista = (funciones) => (
    <ul className="funciones">
      {funciones.map((f) => (
        <li key={f}>{f}</li>
      ))}
    </ul>
  )
  const extra = producto.funciones.slice(4)
  return (
    <li className="tarjeta">
      {producto.imagen && <img src={urlImagen(producto.imagen)} alt="" loading="lazy" />}
      <div className="etiquetas">
        <span>{CATEGORIAS[producto.categoria]}</span>
        {producto.destacado && <span className="popular">Popular</span>}
      </div>
      <h3>{producto.nombre}</h3>
      <p>{producto.descripcion}</p>
      {lista(producto.funciones.slice(0, 4))}
      {extra.length > 0 && (
        <details>
          <summary>+{extra.length} funciones más</summary>
          {lista(extra)}
        </details>
      )}
      <Compra producto={producto} />
    </li>
  )
}

function Catalogo({ productos, categorias }) {
  const [categoria, setCategoria] = useState('')
  const [busqueda, setBusqueda] = useState('')
  const normal = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
  const visibles = productos.filter(
    (p) =>
      (categoria ? p.categoria === categoria : p.categoria in categorias) &&
      normal(p.nombre).includes(normal(busqueda.trim())),
  )
  return (
    <>
      <div className="filtros">
        {[['', 'Todos'], ...Object.entries(categorias)].map(([clave, texto]) => (
          <button
            key={clave}
            className="secundario"
            aria-pressed={categoria === clave}
            onClick={() => setCategoria(clave)}
          >
            {texto}
          </button>
        ))}
        <input
          type="search"
          aria-label="Buscar por nombre"
          placeholder="Buscar…"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
        />
      </div>
      {visibles.length === 0 && <p role="status">No se encontraron productos.</p>}
      <ul className="tarjetas">
        {visibles.map((p) => (
          <Tarjeta key={p.id} producto={p} />
        ))}
      </ul>
    </>
  )
}

function Kit({ producto }) {
  return (
    <div className="kit">
      {producto.imagen && <img src={urlImagen(producto.imagen)} alt="" loading="lazy" />}
      <div>
        <h3>{producto.nombre}</h3>
        <p>{producto.descripcion}</p>
        <ul className="funciones">
          {producto.funciones.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
        <Compra producto={producto} />
      </div>
    </div>
  )
}

export default function App() {
  const [productos, setProductos] = useState(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    supabase
      .from('productos')
      .select('id, nombre, categoria, descripcion, funciones, precio, destacado, roblox_url, imagen')
      .eq('publicado', true)
      .order('creado', { ascending: false })
      .order('id')
      .then(({ data, error }) => {
        if (error) console.error(error)
        setError(Boolean(error))
        setProductos(data)
      })
  }, [])

  const estado = error ? (
    <p role="alert">No se pudieron cargar los productos. Intenta de nuevo más tarde.</p>
  ) : (
    !productos && <p role="status">Cargando…</p>
  )

  return (
    <>
      <header>
        <a className="marca" href="#inicio">
          <span aria-hidden="true">&lt;/&gt;</span> Decadencia Studio
        </a>
        <nav aria-label="Principal">
          <a href="#sistemas">Sistemas</a>
          <a href="#fullkit">Full Kit</a>
          <a href="#mapas">Mapas</a>
          <a href="#servicios">Servicios</a>
          <a href="#contacto">Contacto</a>
        </nav>
      </header>

      <main>
        <section id="inicio" className="portada">
          <p className="antetitulo">Especialistas en servidores de discoteca en Roblox</p>
          <h1>
            Mapas, sistemas y <em>desarrollo a medida</em>
          </h1>
          <p>
            Compra modelos de mapas para discotecas, sistemas por separado o contrátame como
            programador para crear tu servidor completo.
          </p>
          <div className="acciones">
            <a className="boton" href="#sistemas">
              Ver sistemas
            </a>
            <a className="boton secundario" href="#mapas">
              Ver mapas
            </a>
          </div>
        </section>

        <section id="sistemas">
          <h2>Sistemas por separado</h2>
          <p>
            Scripts y sistemas independientes del mapa. Compra solo lo que necesites e intégralo en
            tu modelo.
          </p>
          {estado || <Catalogo productos={productos} categorias={SISTEMAS} />}
        </section>

        <section id="fullkit">
          <h2>Full Kit</h2>
          <p>
            Todo lo que necesita un servidor profesional en un solo paquete: interfaz moderna,
            paneles y sistemas integrados.
          </p>
          {estado ||
            productos.filter((p) => p.categoria === 'kit').map((p) => <Kit key={p.id} producto={p} />)}
          <ul className="galeria">
            {GALERIA_KIT.map((nombre, i) => (
              <li key={nombre}>
                <img src={`./fotos/kit${i + 1}.webp`} alt="" loading="lazy" />
                {nombre}
              </li>
            ))}
          </ul>
        </section>

        <section id="mapas">
          <h2>Mapas listos para tu servidor</h2>
          <div className="kit">
            <img src="./fotos/mapas.webp" alt="" loading="lazy" />
            <div>
              <h3>Se hacen mapas a medida</h3>
              <p>
                <strong className="precio">$50 a $180 USD</strong>
              </p>
              <p>
                Los modelos incluyen solo el mapa. Los sistemas (economía, DJ, luces, etc.) se
                compran por separado o con mis servicios de desarrollo.
              </p>
            </div>
          </div>
          {estado || <Catalogo productos={productos} categorias={MAPAS} />}
        </section>

        <section id="servicios">
          <h2>Contrátame como desarrollador</h2>
          <p>Te ayudo a crear, mejorar o completar tu servidor de discoteca en Roblox.</p>
          <ul className="tarjetas">
            {SERVICIOS.map((s) => (
              <li key={s.nombre} className="tarjeta">
                <h3>{s.nombre}</h3>
                <p>{s.texto}</p>
                <ul className="funciones">
                  {s.puntos.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
                <a className="boton secundario" href={DISCORD} {...externo}>
                  Solicitar cotización
                  <span className="oculto"> de {s.nombre}</span>
                </a>
              </li>
            ))}
          </ul>
          <h3>¿Cómo trabajo?</h3>
          <ol className="bloques">
            {PASOS.map(([titulo, texto]) => (
              <li key={titulo}>
                <strong>{titulo}</strong>
                <p>{texto}</p>
              </li>
            ))}
          </ol>
          <h3>¿Por qué Decadencia Studio?</h3>
          <ul className="bloques">
            {BENEFICIOS.map(([titulo, texto]) => (
              <li key={titulo}>
                <strong>{titulo}</strong>
                <p>{texto}</p>
              </li>
            ))}
          </ul>
        </section>

        <section id="contacto">
          <h2>¿Listo para empezar?</h2>
          <p>Escríbenos por Discord o redes sociales. Respondemos en menos de 24 horas.</p>
          <div className="acciones">
            {REDES.map(([nombre, url], i) => (
              <a key={nombre} className={i ? 'boton secundario' : 'boton'} href={url} {...externo}>
                {nombre}
              </a>
            ))}
          </div>
        </section>
      </main>

      <footer>© 2026 Decadencia Studio. Todos los derechos reservados.</footer>
    </>
  )
}
