import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import Admin from './Admin.jsx'
import Tema from './Tema.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Tema>{(botonModo) => <Admin botonModo={botonModo} />}</Tema>
  </StrictMode>,
)
