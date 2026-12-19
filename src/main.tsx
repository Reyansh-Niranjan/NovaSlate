import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/geist'
import '@fontsource-variable/geist-mono'
import './index.css'
import App from './App.tsx'
import { FluteProjectPreview } from './flute/ProjectPreview'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <FluteProjectPreview enabled={import.meta.env.DEV}>
      <App />
    </FluteProjectPreview>
  </StrictMode>,
)
