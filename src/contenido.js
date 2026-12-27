import { Blocks, Code, Gauge, Lightbulb, Palette, Server } from 'lucide-react'

export const GALERIA_KIT = [
  'Música',
  'Bailes',
  'Donaciones',
  'Tienda',
  'Cámara libre',
  'Panel global',
  'Comandos /re',
  'Sync',
  'Paneles',
]

export const SERVICIOS = [
  {
    icono: Server,
    nombre: 'Servidor completo',
    texto: 'Creamos tu discoteca entera, lista para publicar.',
    puntos: ['Mapa personalizado o de catálogo', 'Sistemas de DJ, luces y economía', 'Interfaz con tu marca', 'Optimización y anti-exploit'],
  },
  {
    icono: Code,
    nombre: 'Programación de scripts',
    texto: 'Scripts a medida en Luau: bailes, luces, economía, Game Passes y más.',
    puntos: ['Código limpio y documentado', 'Anti-exploit incluido', 'Integración con tu mapa', 'Soporte post-entrega'],
  },
  {
    icono: Blocks,
    nombre: 'Integración de sistemas',
    texto: '¿Ya tienes el mapa y los sistemas? Los conectamos para que funcionen juntos.',
    puntos: ['Conexión mapa + scripts', 'Configuración de DataStore', 'Pruebas y corrección de bugs', 'Entrega funcional'],
  },
  {
    icono: Palette,
    nombre: 'Diseño de interfaz',
    texto: 'Menús, tienda, panel de DJ, HUD y pantallas de carga con estilo nocturno.',
    puntos: ['Diseño moderno', 'Animaciones fluidas', 'Adaptado a tu marca', 'Responsive en Roblox'],
  },
  {
    icono: Gauge,
    nombre: 'Optimización de servidor',
    texto: 'Menos lag y mejores FPS para tus jugadores.',
    puntos: ['Análisis de rendimiento', 'Reducción de lag', 'Optimización de partes', 'Informe detallado'],
  },
  {
    icono: Lightbulb,
    nombre: 'Consultoría de proyecto',
    texto: 'Te ayudamos a elegir mapa y sistemas, y a monetizar tu servidor.',
    puntos: ['Sesión por Discord', 'Plan de desarrollo', 'Recomendaciones de monetización', 'Estimación de costos'],
  },
]

export const PASOS = [
  ['Cuéntanos tu idea', 'Escríbenos por Discord con lo que necesitas.'],
  ['Recibe la cotización', 'Te enviamos precio, tiempo de entrega y detalles.'],
  ['Sigue el desarrollo', 'Trabajamos en tu servidor con avances y revisiones incluidas.'],
  ['Estrena tu servidor', 'Lo entregamos listo, con 30 días de soporte por Discord.'],
]
