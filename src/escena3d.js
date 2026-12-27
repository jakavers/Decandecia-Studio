import {
  AdditiveBlending, BackSide, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture,
  Color, DirectionalLight, ExtrudeGeometry, Group, Mesh, MeshBasicMaterial,
  MeshPhysicalMaterial, MeshStandardMaterial, OctahedronGeometry, PerspectiveCamera,
  PMREMGenerator, PointLight, Points, PointsMaterial, Scene, Shape, SRGBColorSpace,
  TorusGeometry, WebGLRenderer, ACESFilmicToneMapping,
} from 'three'
import { LETRA_D, LETRA_S } from './logo3d.js'

const CIAN = 0x66d9ff
const AZUL = 0x168bff

/** Estudio de luces que se refleja en el metal: paneles brillantes dentro de una caja oscura. */
export function entorno(renderer) {
  const sala = new Scene()
  const caja = new BoxGeometry()
  const panel = (color, fuerza, [x, y, z], [w, h, d]) => {
    const malla = new Mesh(caja, new MeshBasicMaterial({ color: new Color(color).multiplyScalar(fuerza) }))
    malla.position.set(x, y, z)
    malla.scale.set(w, h, d)
    sala.add(malla)
  }
  sala.add(new Mesh(new BoxGeometry(20, 20, 20), new MeshBasicMaterial({ color: 0x04090f, side: BackSide })))
  // Panel suave tras la cámara: sin él, las caras frontales reflejan la oscuridad.
  panel(0x8fd8f8, 0.8, [-3.5, 4, 9.6], [9, 9, 0.2])
  panel(AZUL, 0.35, [3, -4, 9.6], [12, 9, 0.2])
  panel(0xffffff, 9, [0, 9, 2], [9, 0.2, 3])
  panel(CIAN, 7, [-9, 2, 3], [0.2, 9, 3])
  panel(AZUL, 8, [9, 0, 2], [0.2, 10, 4])
  panel(0xffffff, 5, [4, 3, 9], [1, 7, 0.2])
  panel(CIAN, 3, [-4, -2, 9], [5, 1, 0.2])
  panel(AZUL, 3, [0, -9, 0], [12, 0.2, 6])
  const generador = new PMREMGenerator(renderer)
  const textura = generador.fromScene(sala, 0.02).texture
  generador.dispose()
  return textura
}

export const metal = (color = 0x9fdcf7, extra) =>
  new MeshStandardMaterial({ color, metalness: 1, roughness: 0.2, ...extra })

// Sin "transmission": obliga a dibujar la escena dos veces y pesa mucho en móviles.
export const cristal = (color = CIAN, extra) =>
  new MeshPhysicalMaterial({
    color,
    metalness: 0,
    roughness: 0.04,
    clearcoat: 0.35,
    ior: 1.9,
    transparent: true,
    opacity: 0.32,
    envMapIntensity: 1.8,
    emissive: color,
    emissiveIntensity: 0.22,
    ...extra,
  })

function solido(puntos, grosor, bisel) {
  const forma = new Shape()
  forma.moveTo(puntos[0], puntos[1])
  for (let i = 2; i < puntos.length; i += 2) forma.lineTo(puntos[i], puntos[i + 1])
  const geometria = new ExtrudeGeometry(forma, {
    depth: grosor,
    bevelThickness: bisel,
    bevelSize: bisel,
    bevelOffset: -bisel,
    bevelSegments: 4,
  })
  geometria.translate(0, 0, -grosor / 2)
  return geometria
}

/** El logotipo DS en volumen: mide unas 2 unidades de alto. */
export function logo() {
  const grupo = new Group()
  grupo.add(
    new Mesh(solido(LETRA_D, 11, 1.4), metal(0x8fd4f5)),
    new Mesh(solido(LETRA_S, 15, 1.4), metal(0xe6f8ff, { roughness: 0.26 })),
  )
  grupo.scale.setScalar(0.024)
  return grupo
}

function halo() {
  const lienzo = document.createElement('canvas')
  lienzo.width = lienzo.height = 64
  const ctx = lienzo.getContext('2d')
  const degradado = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
  degradado.addColorStop(0, '#fff')
  degradado.addColorStop(0.35, 'rgba(255,255,255,.35)')
  degradado.addColorStop(1, 'transparent')
  ctx.fillStyle = degradado
  ctx.fillRect(0, 0, 64, 64)
  return new CanvasTexture(lienzo)
}

function particulas(cantidad) {
  const posiciones = new Float32Array(cantidad * 3)
  for (let i = 0; i < cantidad; i++) {
    const angulo = Math.random() * Math.PI * 2
    const radio = 1.6 + Math.random() * 2.2
    posiciones.set(
      [Math.cos(angulo) * radio, (Math.random() - 0.5) * 3.8, Math.sin(angulo) * radio],
      i * 3,
    )
  }
  const geometria = new BufferGeometry()
  geometria.setAttribute('position', new BufferAttribute(posiciones, 3))
  return new Points(
    geometria,
    new PointsMaterial({
      color: CIAN,
      map: halo(),
      size: 0.075,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    }),
  )
}

// Los < > del logotipo, tallados en cristal.
const FLECHA = [-9, 0, 5, 15, 11, 10, 1.5, 0, 11, -10, 5, -15]

function flecha(lado) {
  const malla = new Mesh(solido(FLECHA, 5, 1.2), cristal(CIAN, { opacity: 0.55 }))
  malla.scale.set(0.022 * lado, 0.022, 0.022)
  malla.position.set(-1.62 * lado, 0, 0)
  if (lado < 0) malla.material.side = BackSide
  return malla
}

function anillo(radio, grosor, arco, material, [x, y, z]) {
  const malla = new Mesh(new TorusGeometry(radio, grosor, 10, 120, arco), material)
  malla.rotation.set(x, y, z)
  return malla
}

export function crearRenderer(canvas, opciones) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, ...opciones })
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.outputColorSpace = SRGBColorSpace
  return renderer
}

export function luces(escena) {
  const principal = new DirectionalLight(0xffffff, 1.6)
  principal.position.set(2, 4, 5)
  const contra = new PointLight(AZUL, 26, 12)
  contra.position.set(3, -1.5, -2.5)
  const borde = new PointLight(CIAN, 22, 12)
  borde.position.set(-3, 1.5, 2)
  escena.add(principal, contra, borde)
  return borde
}

/** Monta la escena de la portada. Lanza un error si no hay WebGL. Devuelve cómo desmontarla. */
export function montarPortada(canvas) {
  const quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const tactil = window.matchMedia('(pointer: coarse)').matches
  const renderer = crearRenderer(canvas, { powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, tactil ? 1.5 : 1.75))

  const escena = new Scene()
  escena.environment = entorno(renderer)
  const foco = luces(escena)
  const camara = new PerspectiveCamera(34, 1, 0.1, 40)

  const pieza = new Group()
  const ds = logo()
  const orbitas = [
    anillo(1.78, 0.022, Math.PI * 1.7, metal(0xbfeaff), [1.25, 0.25, 0]),
    anillo(2.02, 0.01, Math.PI * 2, metal(CIAN, { emissive: CIAN, emissiveIntensity: 0.7 }), [1.45, -0.35, 0]),
    anillo(2.2, 0.045, Math.PI * 0.55, cristal(AZUL, { opacity: 0.6 }), [1.2, 0.1, 1]),
  ]
  const nube = particulas(tactil ? 120 : 260)

  const fragmentos = new Group()
  const facetas = new OctahedronGeometry(1, 0)
  for (let i = 0; i < 9; i++) {
    const angulo = (i / 9) * Math.PI * 2
    const f = new Mesh(facetas, i % 3 ? cristal(i % 2 ? CIAN : AZUL, { opacity: 0.6, flatShading: true }) : metal())
    f.position.set(Math.cos(angulo) * 2.1, Math.sin(i * 2.4) * 1.15, Math.sin(angulo) * 1.5)
    f.scale.setScalar(0.05 + (i % 4) * 0.028)
    f.scale.y *= 1.7
    fragmentos.add(f)
  }
  pieza.add(ds, flecha(1), flecha(-1), ...orbitas, fragmentos, nube)
  escena.add(pieza)

  const puntero = { x: 0, y: 0 }
  const mover = (e) => {
    puntero.x = (e.clientX / window.innerWidth) * 2 - 1
    puntero.y = (e.clientY / window.innerHeight) * 2 - 1
  }

  let ultimo = 0
  function dibujar(ms) {
    const t = ms / 1000
    ds.rotation.y = Math.sin(t * 0.45) * 0.55 - 0.15
    ds.rotation.x = Math.sin(t * 0.35) * 0.08
    ds.position.y = Math.sin(t * 0.9) * 0.07
    orbitas[0].rotation.z = t * 0.22
    orbitas[1].rotation.z = -t * 0.12
    orbitas[2].rotation.z = 1 - t * 0.3
    fragmentos.rotation.y = t * 0.1
    for (const [i, f] of fragmentos.children.entries()) f.rotation.set(t * 0.3 + i, t * 0.4, 0)
    nube.rotation.y = -t * 0.035
    foco.position.x = -3 + Math.sin(t * 0.6) * 2.5
    // La cámara persigue el puntero y el scroll con suavidad, igual a cualquier tasa de refresco.
    const paso = 1 - Math.exp(-(ms - ultimo) / 350)
    ultimo = ms
    pieza.rotation.y += (puntero.x * 0.28 - pieza.rotation.y) * paso
    pieza.rotation.x += (puntero.y * 0.16 - pieza.rotation.x) * paso
    pieza.position.y += (Math.min(window.scrollY, 900) * 0.0011 - pieza.position.y) * paso
    renderer.render(escena, camara)
  }

  const medir = new ResizeObserver(() => {
    const { clientWidth: ancho, clientHeight: alto } = canvas
    if (!ancho || !alto) return
    renderer.setSize(ancho, alto, false)
    camara.aspect = ancho / alto
    camara.position.z = 6.7 / Math.min(1, camara.aspect)
    camara.updateProjectionMatrix()
    if (quieto) dibujar(1800)
  })
  medir.observe(canvas)

  // Fuera de pantalla no se dibuja, para no gastar batería.
  const vigilar = new IntersectionObserver(([entrada]) =>
    renderer.setAnimationLoop(entrada.isIntersecting && !quieto ? dibujar : null),
  )
  vigilar.observe(canvas)
  if (!quieto && !tactil) window.addEventListener('pointermove', mover, { passive: true })

  return () => {
    medir.disconnect()
    vigilar.disconnect()
    window.removeEventListener('pointermove', mover)
    renderer.setAnimationLoop(null)
    escena.traverse((o) => {
      o.geometry?.dispose()
      o.material?.map?.dispose()
      o.material?.dispose()
    })
    escena.environment.dispose()
    renderer.dispose()
  }
}
