import { useState } from 'react'
import { InternationalizationProvider } from '@astryxdesign/core/i18n'
import { IconButton } from '@astryxdesign/core/IconButton'
import { LayerProvider } from '@astryxdesign/core/Layer'
import es from '@astryxdesign/core/locales/es-ES.generated.js'
import { Theme } from '@astryxdesign/core/theme'
import { Moon, Sun } from 'lucide-react'
import { tema } from './tema.js'

/** children recibe el botón de modo. No se guarda la elección: siempre se abre en oscuro. */
export default function Tema({ children }) {
  const [modo, setModo] = useState('dark')
  const oscuro = modo === 'dark'
  return (
    <InternationalizationProvider locale="es-ES" messages={{ 'es-ES': es }}>
      <Theme theme={tema} mode={modo}>
        <LayerProvider>
          {children(
            <IconButton
              variant="ghost"
              label={oscuro ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              icon={oscuro ? <Sun /> : <Moon />}
              onClick={() => setModo(oscuro ? 'light' : 'dark')}
            />,
          )}
        </LayerProvider>
      </Theme>
    </InternationalizationProvider>
  )
}
